// Vercel serverless function for shareable conversations.
// POST /api/share  -> { conversation } -> { id }
// GET  /api/share?id=<id> -> { conversation }
//
// NOTE: On Vercel serverless the filesystem is ephemeral, so shares are kept
// in memory per warm instance only. For durable production sharing, connect a
// KV store (e.g. Vercel KV / Upstash) and swap the store in server/share.mjs.
import { saveShared, getShared, isValidConversation } from "../server/share.mjs";

export default async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        res.status(204).end();
        return;
    }

    if (req.method === "POST") {
        const body = typeof req.body === "object" && req.body !== null ? req.body : JSON.parse(req.body || "{}");
        const conversation = body.conversation;
        if (!isValidConversation(conversation)) {
            res.status(400).json({ error: "Invalid conversation" });
            return;
        }
        const id = await saveShared(conversation);
        res.status(200).json({ id });
        return;
    }

    if (req.method === "GET") {
        const id = req.query?.id ?? "";
        const conversation = await getShared(id);
        if (!conversation) {
            res.status(404).json({ error: "Shared conversation not found" });
            return;
        }
        res.status(200).json({ conversation });
        return;
    }

    res.status(405).json({ error: "Method not allowed" });
}
