import { lazy, memo, Suspense, useState } from "react";
import { Copy, Check, Pencil, X, Volume2, VolumeX } from "lucide-react";
import { type Message } from "@/hooks/useChatbot";
import Avatar from "@/components/Avatar";
import { useI18n } from "@/i18n";

// Code-split react-markdown into its own chunk, loaded on first message.
const MarkdownMessage = lazy(() => import("@/components/MarkdownMessage"));

interface MessageBubbleProps {
    msg: Message;
    onEdit: (id: string, text: string) => void;
}

function MessageBubble({ msg, onEdit }: MessageBubbleProps) {
    const { t } = useI18n();
    const [copied, setCopied] = useState(false);
    const [editing, setEditing] = useState(false);
    const [speaking, setSpeaking] = useState(false);
    const [draft, setDraft] = useState(msg.text);
    const isUser = msg.sender === "user";

    async function handleCopy() {
        try {
            await navigator.clipboard.writeText(msg.text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (error) {
            console.error("Failed to copy message", error);
        }
    }

    function startEdit() {
        setDraft(msg.text);
        setEditing(true);
    }

    function saveEdit() {
        if (draft.trim()) onEdit(msg.id, draft);
        setEditing(false);
    }

    function toggleSpeak() {
        if (!("speechSynthesis" in window)) return;
        if (speaking) {
            window.speechSynthesis.cancel();
            setSpeaking(false);
            return;
        }
        const utterance = new SpeechSynthesisUtterance(msg.text);
        utterance.onend = () => setSpeaking(false);
        utterance.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utterance);
        setSpeaking(true);
    }

    return (
        <div className={`flex items-start gap-2 ${isUser ? "justify-end" : "justify-start"}`}>
            {!isUser && <Avatar sender="bot" />}
            <div
                className={`max-w-[75%] rounded-lg p-3 shadow-sm ${
                    isUser
                        ? "bg-blue-500 text-white"
                        : msg.isError
                          ? "bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800"
                          : "bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                }`}
            >
                {msg.image && (
                    <img
                        src={`data:${msg.image.mimeType};base64,${msg.image.data}`}
                        alt={t("attachedImage")}
                        className="rounded mb-2 max-h-48 w-auto"
                    />
                )}
                {editing ? (
                    <textarea
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                saveEdit();
                            }
                            if (e.key === "Escape") setEditing(false);
                        }}
                        className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded p-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
                        rows={3}
                        autoFocus
                        aria-label={t("editMessageLabel")}
                    />
                ) : (
                    <Suspense fallback={<p className="whitespace-pre-wrap">{msg.text}</p>}>
                        <MarkdownMessage text={msg.text} />
                    </Suspense>
                )}
                <div className="mt-1 flex items-center justify-between gap-3 text-xs opacity-70">
                    <span>
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                        })}
                    </span>
                    <div className="flex items-center gap-2">
                        {editing ? (
                            <>
                                <button
                                    onClick={saveEdit}
                                    title={t("saveEdit")}
                                    aria-label={t("saveEdit")}
                                    type="button"
                                    className="hover:opacity-100 transition-opacity"
                                >
                                    <Check size={12} />
                                </button>
                                <button
                                    onClick={() => setEditing(false)}
                                    title={t("cancelEdit")}
                                    aria-label={t("cancelEdit")}
                                    type="button"
                                    className="hover:opacity-100 transition-opacity"
                                >
                                    <X size={12} />
                                </button>
                            </>
                        ) : (
                            <>
                                {isUser && (
                                    <button
                                        onClick={startEdit}
                                        title={t("editMessage")}
                                        aria-label={t("editMessage")}
                                        type="button"
                                        className="hover:opacity-100 transition-opacity"
                                    >
                                        <Pencil size={12} />
                                    </button>
                                )}
                                {!isUser && !msg.isError && (
                                    <>
                                        <button
                                            onClick={toggleSpeak}
                                            title={speaking ? t("stopReading") : t("readAloud")}
                                            aria-label={
                                                speaking ? t("stopReading") : t("readAloud")
                                            }
                                            type="button"
                                            className="flex items-center gap-1 hover:opacity-100 transition-opacity"
                                        >
                                            {speaking ? (
                                                <VolumeX size={12} />
                                            ) : (
                                                <Volume2 size={12} />
                                            )}
                                        </button>
                                        <button
                                            onClick={handleCopy}
                                            className="flex items-center gap-1 hover:opacity-100 transition-opacity"
                                            title={t("copyResponse")}
                                            aria-label={t("copyResponse")}
                                            type="button"
                                        >
                                            {copied ? <Check size={12} /> : <Copy size={12} />}
                                        </button>
                                    </>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
            {isUser && <Avatar sender="user" />}
        </div>
    );
}

export default memo(MessageBubble);
