/**
 * The model the server is configured with (used for display only).
 * The real model + API key live server-side — never in the client bundle.
 */
export const GEMINI_MODEL = import.meta.env.VITE_GEMINI_MODEL?.trim() || "gemini-3.5-flash";

export interface ChatTurn {
    role: "user" | "model";
    text: string;
    image?: { mimeType: string; data: string };
}

/**
 * Streams a chat completion for the given conversation history via the
 * backend proxy (`/api/chat`), which holds the API key server-side.
 * Yields text chunks as they arrive over SSE.
 *
 * If `VITE_CLIENT_API_KEY` is set, it is sent as `x-api-key` so the server
 * can authenticate individual users (combined with per-user rate limits).
 */
const CLIENT_API_KEY = import.meta.env.VITE_CLIENT_API_KEY?.trim() || "";

export async function* streamChat(history: ChatTurn[]): AsyncGenerator<string> {
    const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...(CLIENT_API_KEY ? { "x-api-key": CLIENT_API_KEY } : {}),
        },
        body: JSON.stringify({ history }),
    });

    if (!response.ok || !response.body) {
        throw new Error(`Chat API error (${response.status})`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newline: number;
        while ((newline = buffer.indexOf("\n")) !== -1) {
            const line = buffer.slice(0, newline).trim();
            buffer = buffer.slice(newline + 1);
            if (!line.startsWith("data:")) continue;

            const payload = line.slice(5).trim();
            if (!payload || payload === "[DONE]") continue;

            try {
                const json = JSON.parse(payload);
                if (typeof json.text === "string" && json.text) {
                    yield json.text;
                }
            } catch {
                // Ignore malformed frames.
            }
        }
    }
}
