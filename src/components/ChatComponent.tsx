import useChatbot, { type Message } from "@/hooks/useChatbot.ts";
import useChatScroll from "@/hooks/useChatScroll";
import { useState } from "react";
import { LuBot, LuSendHorizontal } from "react-icons/lu";
import Markdown from "react-markdown"


export default function ChatComponent() {
    const [input, setInput] = useState("");

    const { messages, sendMessage } = useChatbot();
    const ref = useChatScroll(messages);

    function handleSend() {
        if (input.trim()) {
            sendMessage(input)
            setInput("");
        }
    }

    return (
        <div className="flex flex-col h-[80dvh] bg-white">
            <h2 className="p-4 font-semibold text-lg text-center bg-blue-100 flex text-blue-800 justify-center items-center gap-2">
                React + Gemini Chatbot <LuBot size={25} />
            </h2>
            <div ref={ref} className="flex-1 overflow-y-auto p-4 space-y-2">
                {messages.map((msg: Message, index: number) => (
                    <div key={index} className={`p-3 rounded-lg max-w-xs ${msg.sender === "user" ? "bg-blue-500 text-white ml-auto" : "bg-gray-300 text-gray-800"}`}>
                        <Markdown>
                            {msg.text}
                        </Markdown>
                    </div>
                ))}
            </div>
            <div className="flex items-center p-4 bg-gray-50">
                <input
                    type="text"
                    className="flex-1 p-2 border rounded-lg focus:outline-none"
                    placeholder="Type your message here..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                />
                <button onClick={handleSend} className="p-2">
                    <LuSendHorizontal size={25} />
                </button>
            </div>
        </div>
    )
}