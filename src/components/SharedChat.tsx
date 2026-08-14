import { memo } from "react";
import { Bot, ArrowLeft } from "lucide-react";
import { type Message } from "@/hooks/useChatbot";
import Avatar from "@/components/Avatar";
import MarkdownMessage from "@/components/MarkdownMessage";
import { useI18n } from "@/i18n";

function SharedChat({ messages }: { messages: Message[] }) {
    const { t } = useI18n();

    return (
        <div className="flex flex-col h-[calc(100dvh-5rem)] bg-white dark:bg-gray-900 transition-colors">
            <header className="p-4 bg-blue-100 dark:bg-gray-800 flex items-center gap-2 text-blue-800 dark:text-blue-200 font-semibold">
                <Bot size={22} />
                <span>{t("sharedChat")}</span>
                <button
                    onClick={() => {
                        window.location.hash = "";
                        window.location.reload();
                    }}
                    className="ml-auto flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                    type="button"
                >
                    <ArrowLeft size={14} />
                    {t("startYourOwnChat")}
                </button>
            </header>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((msg) => {
                    const isUser = msg.sender === "user";
                    return (
                        <div
                            key={msg.id}
                            className={`flex items-start gap-2 ${isUser ? "justify-end" : "justify-start"}`}
                        >
                            {!isUser && <Avatar sender="bot" />}
                            <div
                                className={`max-w-[75%] rounded-lg p-3 shadow-sm ${
                                    isUser
                                        ? "bg-blue-500 text-white"
                                        : "bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                                }`}
                            >
                                {msg.image && (
                                    <img
                                        src={`data:${msg.image.mimeType};base64,${msg.image.data}`}
                                        alt=""
                                        className="rounded mb-2 max-h-48 w-auto"
                                    />
                                )}
                                <MarkdownMessage text={msg.text} />
                            </div>
                            {isUser && <Avatar sender="user" />}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default memo(SharedChat);
