import { GoogleGenAI } from "@google/genai";
import { useState } from "react";

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY })

export interface Message {
    text: string;
    sender: "user" | "bot";
}

export default function useChatbot() {
    const [messages, setMessages] = useState<Message[]>([]);

    const sendMessage = async (message: string) => {
        const newMessages: Message[] = [...messages,
        { text: message, sender: "user" },
        ]
        setMessages(newMessages);

        try {
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: message,
            })
            const botMessage = response.text
            setMessages([...newMessages, {
                text: botMessage!, sender: "bot"
            }])

        } catch (error) {
            console.error("Error fetching AI response", error)
        }
    }

    return { messages, sendMessage }
}