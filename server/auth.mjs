// Optional per-user auth + rate limiting for the chat API.
//
// If `CLIENT_API_KEYS` is set (comma-separated), clients must send one of the
// keys in the `x-api-key` header; otherwise the request is rejected with 401.
// Rate limits are then tracked per key. Without `CLIENT_API_KEYS`, the app is
// public and rate limits fall back to per-IP (shared pool).

const configuredKeys = (process.env.CLIENT_API_KEYS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const AUTH_ENABLED = configuredKeys.length > 0;

const RATE_LIMIT = {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
    max: Number(process.env.RATE_LIMIT_MAX) || 30,
};

const hits = new Map();

/**
 * Validate the request's API key. Returns `{ ok: true, user }` on success or
 * `{ ok: false, status, error }` when auth is required and the key is invalid.
 */
export function authorize(headers = {}) {
    if (!AUTH_ENABLED) {
        return { ok: true, user: "anonymous" };
    }
    const key = (headers["x-api-key"] || "").trim();
    if (!configuredKeys.includes(key)) {
        return {
            ok: false,
            status: 401,
            error: "Unauthorized. Provide a valid x-api-key header.",
        };
    }
    return { ok: true, user: key };
}

/**
 * Per-user/IP sliding rate limit. Returns true when the request should be
 * rejected (429). Keys track their own budget when auth is enabled; otherwise
 * everyone shares the per-IP budget of their client address.
 */
export function rateLimited(user) {
    const now = Date.now();
    const entry = hits.get(user) || { count: 0, resetAt: now + RATE_LIMIT.windowMs };
    if (now > entry.resetAt) {
        entry.count = 0;
        entry.resetAt = now + RATE_LIMIT.windowMs;
    }
    entry.count += 1;
    hits.set(user, entry);
    return entry.count > RATE_LIMIT.max;
}
