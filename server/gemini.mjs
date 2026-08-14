import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
const systemInstruction =
    process.env.GEMINI_SYSTEM_PROMPT?.trim() ||
    "You are a friendly, concise and helpful AI assistant built with React. " +
        "Answer clearly and use Markdown (lists, bold, code blocks) when it helps readability.";

if (!apiKey) {
    throw new Error(
        "Missing Gemini API key. Add GEMINI_API_KEY (or VITE_GEMINI_API_KEY) to your .env."
    );
}

const ai = new GoogleGenAI({ apiKey });

export const SAFETY_SETTINGS = [
    { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
];

const RETRY = { maxAttempts: 3, baseDelayMs: 500 };

/**
 * Streams `{ text }` chunks for the given history.
 *
 * Retries transient 503s ("high demand") with exponential backoff, but only
 * when the failure happens before any text was yielded — so partial answers
 * are never duplicated.
 */
export async function* streamChat(history) {
    let attempt = 0;
    for (;;) {
        attempt += 1;
        let yielded = false;
        try {
            const stream = await ai.models.generateContentStream({
                model,
                config: { systemInstruction, safetySettings: SAFETY_SETTINGS },
                contents: history.map((turn) => {
                    const parts = [{ text: String(turn.text ?? "") }];
                    if (turn.image?.mimeType && turn.image?.data) {
                        parts.push({
                            inlineData: { mimeType: turn.image.mimeType, data: turn.image.data },
                        });
                    }
                    return { role: turn.role === "user" ? "user" : "model", parts };
                }),
            });

            for await (const chunk of stream) {
                const text = chunk.text ?? "";
                if (text) {
                    yielded = true;
                    yield { text };
                }
            }
            return;
        } catch (error) {
            const status = Number(error?.status ?? error?.code ?? 0);
            if (status === 503 && !yielded && attempt < RETRY.maxAttempts) {
                const delayMs = RETRY.baseDelayMs * 2 ** (attempt - 1);
                console.warn(
                    `Gemini 503 (attempt ${attempt}/${RETRY.maxAttempts}) — retrying in ${delayMs}ms`
                );
                await new Promise((resolve) => setTimeout(resolve, delayMs));
                continue;
            }
            throw error;
        }
    }
}
