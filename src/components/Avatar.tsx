import { memo } from "react";
import { Bot, User } from "lucide-react";

function Avatar({ sender }: { sender: "user" | "bot" }) {
    const isUser = sender === "user";
    return (
        <div
            className={`flex items-center justify-center w-8 h-8 rounded-full shrink-0 ${
                isUser
                    ? "bg-blue-500 text-white"
                    : "bg-gray-300 text-gray-700 dark:bg-gray-700 dark:text-gray-200"
            }`}
            aria-hidden="true"
        >
            {isUser ? <User size={16} /> : <Bot size={16} />}
        </div>
    );
}

export default memo(Avatar);
