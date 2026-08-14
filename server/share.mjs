// Store & retrieve shareable conversations.
//
// Primary store: Upstash Redis when connection credentials are present
// (Vercel KV / Upstash dashboard) — durable and shared across all serverless
// instances. Fallback: in-memory Map + `data/shared/` disk files (Node/Docker).

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Redis } from "@upstash/redis";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.SHARE_DATA_DIR || path.join(__dirname, "..", "data", "shared");

// Build the Upstash REST client from any of the supported credential formats:
//  1. REST vars: UPSTASH_REDIS_REST_URL/TOKEN or KV_REST_API_URL/TOKEN
//     (the Vercel-KV-style vars the Upstash dashboard provides), or
//  2. A unified connection string: REDIS_URL, KV_URL, or UPSTASH_REDIS_URL
//     (rediss://default:TOKEN@HOST:PORT).
// Returns null when none are present → falls back to in-memory + disk.
function buildKv() {
    const restUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
    const restToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
    if (restUrl && restToken) {
        return new Redis({ url: restUrl, token: restToken });
    }
    const redisUrl = process.env.REDIS_URL || process.env.UPSTASH_REDIS_URL || process.env.KV_URL;
    if (redisUrl) {
        try {
            const u = new URL(redisUrl);
            let token = u.password;
            try {
                token = decodeURIComponent(token);
            } catch {
                /* already decoded */
            }
            if (token) {
                return new Redis({ url: `https://${u.hostname}`, token });
            }
        } catch (error) {
            console.warn("Could not parse Redis connection URL:", error.message);
        }
    }
    return null;
}

const kv = buildKv();

if (kv) {
    console.log("💾 Shared chats: using Upstash Redis (durable)");
} else {
    console.log(
        "💾 Shared chats: using in-memory + disk store (connect an Upstash store or set REDIS_URL/KV_REST_API_URL for durable serverless sharing)"
    );
}

const inMemory = new Map();

const LIMITS = {
    maxMessages: 200,
    maxTextLength: 20_000,
    maxImageBytes: 200_000, // rough guard: ~150KB of base64
};

// Keep shared links alive for 30 days (Upstash TTL).
const TTL_SECONDS = 60 * 60 * 24 * 30;
const KEY_PREFIX = "chatbot:share:";

let diskWritable = false;
try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    diskWritable = true;
} catch (error) {
    console.warn("Share disk store unavailable — using in-memory only.", error.message);
}

function persist(id, payload) {
    if (!diskWritable) return;
    try {
        fs.writeFileSync(path.join(DATA_DIR, `${id}.json`), JSON.stringify(payload), "utf8");
    } catch (error) {
        console.error("Failed to persist shared chat", error);
    }
}

/**
 * Validate a conversation before storing it. Returns true when safe to store.
 */
export function isValidConversation(conversation) {
    if (!Array.isArray(conversation) || conversation.length === 0) return false;
    if (conversation.length > LIMITS.maxMessages) return false;
    for (const m of conversation) {
        if (typeof m !== "object" || m === null) return false;
        if (typeof m.text !== "string" || m.text.length > LIMITS.maxTextLength) return false;
        if (
            m.image &&
            typeof m.image.data === "string" &&
            m.image.data.length > LIMITS.maxImageBytes
        ) {
            return false;
        }
    }
    return true;
}

/** Store a conversation and return its short share id (12 hex chars). */
export async function saveShared(conversation) {
    const id = crypto.randomBytes(6).toString("hex");
    const payload = { id, createdAt: Date.now(), conversation };
    if (kv) {
        await kv.set(`${KEY_PREFIX}${id}`, payload, { ex: TTL_SECONDS });
    }
    inMemory.set(id, payload);
    persist(id, payload);
    return id;
}

/** Look up a previously shared conversation by id, or null when missing. */
export async function getShared(id) {
    if (typeof id !== "string" || !/^[a-f0-9]{12}$/.test(id)) return null;
    if (kv) {
        const data = await kv.get(`${KEY_PREFIX}${id}`);
        if (data) {
            inMemory.set(id, data);
            return data.conversation;
        }
    }
    const mem = inMemory.get(id);
    if (mem) return mem.conversation;
    if (!diskWritable) return null;
    try {
        const raw = fs.readFileSync(path.join(DATA_DIR, `${id}.json`), "utf8");
        const parsed = JSON.parse(raw);
        inMemory.set(id, parsed);
        return parsed.conversation;
    } catch {
        return null;
    }
}
