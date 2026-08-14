import useChatbot, { type Message } from "@/hooks/useChatbot.ts";
import useChatScroll from "@/hooks/useChatScroll.ts";
import useTheme from "@/hooks/useTheme";
import Avatar from "@/components/Avatar";
import ChatHeader from "@/components/ChatHeader";
import ChatInput, { type AttachedImage } from "@/components/ChatInput";
import ChatSidebar from "@/components/ChatSidebar";
import MessageBubble from "@/components/MessageBubble";
import SharedChat from "@/components/SharedChat";
import { useI18n } from "@/i18n";
import { useEffect, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Bot } from "lucide-react";

export default function ChatComponent() {
    const [input, setInput] = useState("");
    const [draftImage, setDraftImage] = useState<AttachedImage | null>(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const [shared, setShared] = useState<{ id: string; messages: Message[] } | null>(null);
    const [sharedLoading, setSharedLoading] = useState(false);

    const {
        messages,
        sessions,
        activeId,
        activeTitle,
        isLoading,
        sendMessage,
        clearMessages,
        editMessage,
        stopGeneration,
        createChat,
        switchChat,
        deleteChat,
        model,
    } = useChatbot();
    const { theme, toggleTheme } = useTheme();
    const { t } = useI18n();
    const ref = useChatScroll(messages, isLoading);
    const inputRef = useRef<HTMLInputElement | null>(null);

    const suggestions = t("suggestions");

    // Virtualize the list so only visible messages are rendered (helps long chats).
    const virtualizer = useVirtualizer({
        count: messages.length + (isLoading ? 1 : 0),
        getScrollElement: () => ref.current,
        estimateSize: () => 72,
        overscan: 5,
        getItemKey: (index) => (index < messages.length ? messages[index].id : "typing"),
    });

    useEffect(() => {
        if (!isLoading) inputRef.current?.focus();
    }, [isLoading]);

    // Handle shareable links: /#/c/<id>
    useEffect(() => {
        const match = window.location.hash.match(/^#\/c\/(.+)$/);
        if (!match) {
            setShared(null);
            return;
        }
        const id = match[1];
        setSharedLoading(true);
        fetch(`/api/share?id=${encodeURIComponent(id)}`)
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error("not found"))))
            .then((data) => setShared({ id, messages: data.conversation ?? [] }))
            .catch((err) => {
                console.error("Failed to load shared chat", err);
                setShared(null);
            })
            .finally(() => setSharedLoading(false));
    }, []);

    function handleSend(text?: string) {
        const value = text ?? input;
        if ((!value.trim() && !draftImage) || isLoading) return;
        sendMessage(value, draftImage ?? undefined);
        setInput("");
        setDraftImage(null);
    }

    async function handleShare() {
        if (messages.length === 0) return;
        try {
            const res = await fetch("/api/share", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ conversation: messages }),
            });
            if (!res.ok) throw new Error("share failed");
            const data = (await res.json()) as { id: string };
            await navigator.clipboard.writeText(`${window.location.origin}/#/c/${data.id}`);
        } catch (error) {
            console.error("Failed to share conversation", error);
        }
    }

    function handleExport() {
        const text = messages
            .map(
                (m) =>
                    `### ${m.sender === "user" ? "You" : "Gemini"} · ${new Date(m.timestamp).toLocaleString()}\n\n${m.text}\n`
            )
            .join("\n---\n\n");

        const blob = new Blob([text], { type: "text/markdown" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "chat-export.md";
        a.click();
        URL.revokeObjectURL(url);
    }

    function flashCopied() {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    if (sharedLoading) {
        return (
            <div className="flex h-[calc(100dvh-5rem)] items-center justify-center bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400">
                {t("sharedChat")}…
            </div>
        );
    }

    if (shared) {
        return <SharedChat messages={shared.messages} />;
    }

    return (
        <div className="flex h-[calc(100dvh-5rem)] bg-white dark:bg-gray-900 transition-colors">
            {sidebarOpen && (
                <ChatSidebar
                    conversations={sessions}
                    activeId={activeId}
                    onSelect={switchChat}
                    onCreate={createChat}
                    onDelete={deleteChat}
                />
            )}

            <div className="flex flex-col flex-1 min-w-0">
                <ChatHeader
                    theme={theme}
                    sidebarOpen={sidebarOpen}
                    title={activeTitle}
                    onToggleSidebar={() => setSidebarOpen((v) => !v)}
                    onNewChat={createChat}
                    onToggleTheme={toggleTheme}
                    onClear={clearMessages}
                    onExport={handleExport}
                    onShare={handleShare}
                    onCopied={flashCopied}
                    copied={copied}
                    canClear={messages.length > 0}
                    canExport={messages.length > 0}
                    canShare={messages.length > 0}
                />

                <div ref={ref} className="flex-1 overflow-y-auto p-4" aria-live="polite">
                    {messages.length === 0 && !isLoading && (
                        <div className="flex flex-col items-center justify-center h-full text-center gap-2 text-gray-400 dark:text-gray-500">
                            <Bot size={48} className="opacity-40" />
                            <p className="font-medium text-gray-500 dark:text-gray-400">
                                {t("askAnything")}
                            </p>
                            <p className="text-sm">{t("poweredBy", { model })}</p>
                            <div className="flex flex-wrap justify-center gap-2 mt-3 max-w-md">
                                {suggestions.map((s) => (
                                    <button
                                        key={s}
                                        onClick={() => handleSend(s)}
                                        type="button"
                                        className="px-3 py-1.5 rounded-full border border-blue-300 dark:border-blue-700 text-blue-600 dark:text-blue-300 text-sm hover:bg-blue-50 dark:hover:bg-gray-800 transition-colors"
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {(messages.length > 0 || isLoading) && (
                        <div
                            className="relative w-full"
                            style={{ height: virtualizer.getTotalSize() }}
                        >
                            {virtualizer.getVirtualItems().map((vi) => {
                                const isTyping = vi.index >= messages.length;
                                const msg = messages[vi.index];
                                return (
                                    <div
                                        key={isTyping ? "typing" : msg.id}
                                        data-index={vi.index}
                                        ref={virtualizer.measureElement}
                                        className="absolute left-0 top-0 w-full"
                                        style={{ transform: `translateY(${vi.start}px)` }}
                                    >
                                        <div className="py-1.5">
                                            {isTyping ? (
                                                <div className="flex justify-start items-center gap-2">
                                                    <Avatar sender="bot" />
                                                    <div className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded-lg p-3 flex items-center gap-1.5">
                                                        <span className="w-2 h-2 bg-gray-500 dark:bg-gray-300 rounded-full animate-bounce" />
                                                        <span className="w-2 h-2 bg-gray-500 dark:bg-gray-300 rounded-full animate-bounce [animation-delay:100ms]" />
                                                        <span className="w-2 h-2 bg-gray-500 dark:bg-gray-300 rounded-full animate-bounce [animation-delay:200ms]" />
                                                    </div>
                                                </div>
                                            ) : (
                                                <MessageBubble msg={msg} onEdit={editMessage} />
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                <ChatInput
                    value={input}
                    onChange={setInput}
                    onSend={() => handleSend()}
                    onStop={stopGeneration}
                    isLoading={isLoading}
                    inputRef={inputRef}
                    image={draftImage}
                    onAttachImage={setDraftImage}
                    onClearImage={() => setDraftImage(null)}
                />
            </div>
        </div>
    );
}
