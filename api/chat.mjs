// Vercel serverless function — proxies chat to Gemini (key stays server-side).
// Deployed as https://<project>.vercel.app/api/chat
import { streamChat } from "../server/gemini.mjs";
import { authorize, rateLimited } from "../server/auth.mjs";

export default async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-api-key");

    if (req.method === "OPTIONS") {
        res.status(204).end();
        return;
    }
    if (req.method !== "POST") {
        res.status(405).json({ error: "Method not allowed" });
        return;
    }

    // Optional per-user auth (see server/auth.mjs). In serverless, the
    // in-memory rate limit is best-effort per warm instance.
    const auth = authorize(req.headers);
    if (!auth.ok) {
        res.status(auth.status).json({ error: auth.error });
        return;
    }
    const user = auth.user === "anonymous" ? (req.headers["x-forwarded-for"] || "unknown") : auth.user;
    if (rateLimited(user)) {
        res.status(429).json({ error: "Rate limit exceeded. Try again shortly." });
        return;
    }

    const body = typeof req.body === "object" && req.body !== null ? req.body : JSON.parse(req.body || "{}");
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
