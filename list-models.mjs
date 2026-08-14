import fs from "node:fs";
import { GoogleGenAI } from "@google/genai";

const env = fs.readFileSync(".env", "utf8");
const key = env.match(/VITE_GEMINI_API_KEY="?([^"\n]+)"?/)?.[1]?.trim();

const ai = new GoogleGenAI({ apiKey: key });
const candidates = [
    "gemini-3.5-flash",
    "gemini-3.6-flash",
    "gemini-flash-latest",
    "gemini-2.5-flash-lite",
];

for (const model of candidates) {
    try {
        const r = await ai.models.generateContent({
            model,
            contents: "Reply with exactly: OK",
        });
        console.log(`✅ ${model}: ${JSON.stringify(r.text).slice(0, 60)}`);
    } catch (err) {
        console.log(`❌ ${model}: ${String(err.message ?? err).slice(0, 100)}`);
    }
}
