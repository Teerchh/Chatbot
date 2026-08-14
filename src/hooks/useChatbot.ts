import { useCallback, useEffect, useRef, useState } from "react";
import { streamChat, GEMINI_MODEL } from "@/services/gemini";

export interface Message {
    id: string;
    text: string;
    sender: "user" | "bot";
    timestamp: number;
    isError?: boolean;
    image?: { mimeType: string; data: string };
}

export interface Conversation {
    id: string;
    title: string;
    messages: Message[];
    createdAt: number;
    updatedAt: number;
}

const STORAGE_KEY = "chat-sessions-v1";
const LEGACY_KEY = "chat-messages-v1";

let idCounter = 0;
const nextId = () => `msg-${++idCounter}-${Date.now()}`;
const nextConvId = () => `conv-${++idCounter}-${Date.now()}`;

const emptyConversation = (): Conversation => ({
    id: nextConvId(),
    title: "New chat",
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
});

function loadSessions(): Conversation[] {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed: unknown = JSON.parse(raw);
            const sessions = (parsed as { sessions?: Conversation[] } | null)?.sessions;
            if (Array.isArray(sessions) && sessions.length) return sessions;
        }
        // Migrate the old single-chat format into one conversation.
        const legacy = localStorage.getItem(LEGACY_KEY);
        if (legacy) {
            const msgs: unknown = JSON.parse(legacy);
            if (Array.isArray(msgs) && msgs.length) {
                return [{ ...emptyConversation(), title: "Chat", messages: msgs as Message[] }];
            }
        }
    } catch (error) {
        console.error("Failed to load chat history", error);
    }
    return [emptyConversation()];
}

export default function useChatbot() {
    // Initialise sessions once so the active-id picks the same first session.
    const [initial] = useState<Conversation[]>(loadSessions);
    const [sessions, setSessions] = useState<Conversation[]>(initial);
    const [activeId, setActiveId] = useState<string>(initial[0]?.id ?? "");
    const [isLoading, setIsLoading] = useState(false);

    const activeIdRef = useRef(activeId);
    activeIdRef.current = activeId;

    const activeSession = sessions.find((s) => s.id === activeId) ?? sessions[0] ?? null;
    const messages = activeSession?.messages ?? [];

    const messagesRef = useRef<Message[]>([]);
    messagesRef.current = messages;
    const loadingRef = useRef(false);
    const stopRef = useRef(false);

    // Persist all conversations so they survive page refreshes.
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessions, activeId }));
        } catch (error) {
            console.error("Failed to save chat history (storage quota?)", error);
        }
    }, [sessions, activeId]);

    /** Replace the message list of whichever conversation is active. */
    const setActiveMessages = useCallback((msgs: Message[]) => {
        setSessions((prev) =>
            prev.map((s) =>
                s.id === activeIdRef.current ? { ...s, messages: msgs, updatedAt: Date.now() } : s
            )
        );
    }, []);

    /** Start a fresh conversation and make it active. */
    const createChat = useCallback(() => {
        const conv = emptyConversation();
        setSessions((prev) => [conv, ...prev]);
        setActiveId(conv.id);
    }, []);

    const switchChat = useCallback((id: string) => {
        setActiveId(id);
    }, []);

    /** Delete a conversation; if it was active, fall back to the next one. */
    const deleteChat = useCallback(
        (id: string) => {
            const next = sessions.filter((s) => s.id !== id);
            const fresh = next.length ? next : [emptyConversation()];
            setSessions(fresh);
            if (activeIdRef.current === id) {
                setActiveId(fresh[0].id);
            }
        },
        [sessions]
    );

    /** Abort an in-flight generation immediately. */
    const stopGeneration = useCallback(() => {
        stopRef.current = true;
        loadingRef.current = false;
        setIsLoading(false);
    }, []);

    /**
     * Stream a bot reply for the given conversation (which must end in a user turn).
     * Appends the bot message to `history` as chunks arrive.
     */
    const generate = useCallback(
        async (history: Message[]) => {
            loadingRef.current = true;
            stopRef.current = false;
            setIsLoading(true);

            try {
                const botId = nextId();
                let botText = "";
                let stopped = false;

                // Send the full conversation so the model has context (skip errors).
                const turns = history
                    .filter((m) => !m.isError)
                    .map((m) => ({
                        role: m.sender === "user" ? ("user" as const) : ("model" as const),
                        text: m.text,
                        ...(m.image ? { image: m.image } : {}),
                    }));

                // Stream the response token-by-token for a ChatGPT-style effect.
                for await (const chunk of streamChat(turns)) {
                    if (stopRef.current) {
                        stopped = true;
                        break;
                    }
                    botText += chunk;
                    setActiveMessages([
                        ...history,
                        {
                            id: botId,
                            text: botText,
                            sender: "bot",
                            timestamp: Date.now(),
                        },
                    ]);
                }

                if (!stopped && !botText.trim()) {
                    throw new Error("Empty response from Gemini");
                }
                if (botText.trim()) {
                    setActiveMessages([
                        ...history,
                        {
                            id: botId,
                            text: botText,
                            sender: "bot",
                            timestamp: Date.now(),
                        },
                    ]);
                }
            } catch (error) {
                console.error("Error fetching AI response", error);
                setActiveMessages([
                    ...history,
                    {
                        id: nextId(),
                        text: "Sorry, something went wrong while generating a response. Please try again.",
                        sender: "bot",
                        timestamp: Date.now(),
                        isError: true,
                    },
                ]);
            } finally {
                loadingRef.current = false;
                stopRef.current = false;
                setIsLoading(false);
            }
        },
        [setActiveMessages]
    );

    const sendMessage = useCallback(
        async (message: string, image?: { mimeType: string; data: string }) => {
            const trimmed = message.trim();
            if ((!trimmed && !image) || loadingRef.current) return;

            const userMessage: Message = {
                id: nextId(),
                text: trimmed,
                sender: "user",
                timestamp: Date.now(),
                ...(image ? { image } : {}),
            };
            const history: Message[] = [...messagesRef.current, userMessage];

            // Append + auto-title the conversation from its first user message.
            setSessions((prev) =>
                prev.map((s) =>
                    s.id === activeIdRef.current
                        ? {
                              ...s,
                              messages: history,
                              title:
                                  s.title && s.title !== "New chat"
                                      ? s.title
                                      : trimmed.slice(0, 40),
                              updatedAt: Date.now(),
                          }
                        : s
                )
            );

            await generate(history);
        },
        [generate]
    );

    const clearMessages = useCallback(() => {
        setActiveMessages([]);
    }, [setActiveMessages]);

    /**
     * Update a message's text, drop anything that came after it, and
     * regenerate a fresh reply from the edit point.
     */
    const editMessage = useCallback(
        (id: string, newText: string) => {
            const trimmed = newText.trim();
            if (!trimmed || loadingRef.current) return;

            const prev = messagesRef.current;
            const index = prev.findIndex((m) => m.id === id);
            if (index === -1) return;

            const updated = prev.map((m, i) =>
                i === index ? { ...m, text: trimmed, timestamp: Date.now() } : m
            );
            // Truncate later messages so the conversation re-flows from the edit.
            const truncated = updated.slice(0, index + 1);
            setActiveMessages(truncated);

            // Only regenerate if the edited message is a user turn.
            if (truncated[index].sender === "user") {
                void generate(truncated);
            }
        },
        [generate, setActiveMessages]
    );

    return {
        messages,
        sessions,
        activeId,
        activeTitle: activeSession?.title ?? "",
        isLoading,
        sendMessage,
        clearMessages,
        editMessage,
        stopGeneration,
        createChat,
        switchChat,
        deleteChat,
        model: GEMINI_MODEL,
    };
}
