import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { streamChat } from "./gemini.mjs";
import { authorize, rateLimited } from "./auth.mjs";
import { saveShared, getShared, isValidConversation } from "./share.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 5174);

// Serve the built frontend too (used by the Docker image / self-hosting).
const DIST_DIR = path.join(__dirname, "..", "dist");
const hasStatic = fs.existsSync(path.join(DIST_DIR, "index.html"));

const MIME = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".json": "application/json",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
};

// Simple in-memory rate limiter: N requests per window per IP.
// (Per-user rate limiting lives in ./auth.mjs — see `authorize`/`rateLimited`.)
function readBody(req, maxBytes = 1_000_000) {
    return new Promise((resolve, reject) => {
        let data = "";
        req.on("data", (chunk) => {
            data += chunk;
            if (data.length > maxBytes) {
                reject(new Error("Payload too large"));
                req.destroy();
            }
        });
        req.on("end", () => resolve(data));
        req.on("error", reject);
    });
}

function serveStatic(req, res) {
    if (!hasStatic || (req.method !== "GET" && req.method !== "HEAD")) return false;

    let urlPath;
    try {
        urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
        return false;
    }
    if (urlPath === "/") urlPath = "/index.html";

    const filePath = path.normalize(path.join(DIST_DIR, urlPath));
    if (!filePath.startsWith(DIST_DIR)) {
        res.writeHead(403, { "Content-Type": "text/plain" });
        res.end("Forbidden");
        return true;
    }

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        // SPA fallback — serve index.html for client-side routes.
        const indexFile = path.join(DIST_DIR, "index.html");
        if (fs.existsSync(indexFile)) {
            res.writeHead(200, { "Content-Type": "text/html" });
            res.end(fs.readFileSync(indexFile));
            return true;
        }
        return false;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(fs.readFileSync(filePath));
    return true;
}

async function handleChat(req, res) {
    const auth = authorize(req.headers);
    if (!auth.ok) {
        res.writeHead(auth.status, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: auth.error }));
        return;
    }
    // Per-key budget when auth is on; otherwise per-IP.
    const user = auth.user === "anonymous" ? req.socket.remoteAddress || "unknown" : auth.user;
    if (rateLimited(user)) {
        res.writeHead(429, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Rate limit exceeded. Try again shortly." }));
        return;
    }

    const body = JSON.parse(await readBody(req));
    const history = Array.isArray(body.history) ? body.history : [];

    res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
    });

    for await (const { text } of streamChat(history)) {
        if (text) res.write(`data: ${JSON.stringify({ text })}\n\n`);
    }
    res.write("data: [DONE]\n\n");
    res.end();
}

async function handleSharePost(req, res) {
    const body = JSON.parse(await readBody(req, 2_000_000));
    const conversation = body.conversation;
    if (!isValidConversation(conversation)) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Invalid conversation" }));
        return;
    }
    const id = await saveShared(conversation);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ id }));
}

async function handleShareGet(req, res) {
    const url = new URL(req.url, "http://localhost");
    const id = url.searchParams.get("id") ?? "";
    const conversation = await getShared(id);
    if (!conversation) {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Shared conversation not found" }));
        return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ conversation }));
}

const server = http.createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-api-key");

    if (req.method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
    }

    try {
        // Liveness/health probe (used by Docker + orchestrators).
        if (req.method === "GET" && req.url === "/health") {
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ status: "ok" }));
            return;
        }
        if (req.method === "POST" && req.url === "/api/chat") {
            await handleChat(req, res);
            return;
        }
        if (req.method === "POST" && req.url === "/api/share") {
            await handleSharePost(req, res);
            return;
        }
        if (req.method === "GET" && req.url.startsWith("/api/share")) {
            await handleShareGet(req, res);
            return;
        }
        if (serveStatic(req, res)) return;

        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Not found" }));
    } catch (error) {
        console.error("Error handling request", error);
        if (!res.headersSent) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Internal server error" }));
        } else {
            res.end();
        }
    }
});

server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
        console.error(`❌ Port ${PORT} is already in use. Is another server already running?`);
        process.exit(1);
    }
    throw error;
});

server.listen(PORT, () => {
    console.log(
        `🔐 Gemini proxy listening on http://localhost:${PORT}/api/chat` +
            (hasStatic ? ` (serving frontend at http://localhost:${PORT}/)` : "")
    );
});
