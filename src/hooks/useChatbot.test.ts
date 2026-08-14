import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import useChatbot from "./useChatbot";

const streamChatMock = vi.fn();

vi.mock("@/services/gemini", () => ({
    streamChat: (...args: unknown[]) => streamChatMock(...args),
    GEMINI_MODEL: "gemini-test",
}));

beforeEach(() => {
    streamChatMock.mockReset();
    localStorage.clear();
});

describe("useChatbot", () => {
    it("appends the user message and streams the bot reply", async () => {
        streamChatMock.mockImplementation(async function* () {
            yield "Hello";
            yield " world";
        });

        const { result } = renderHook(() => useChatbot());
        await act(async () => {
            await result.current.sendMessage("Hi");
        });

        expect(result.current.isLoading).toBe(false);
        expect(result.current.messages).toHaveLength(2);
        expect(result.current.messages[0]).toMatchObject({ sender: "user", text: "Hi" });
        expect(result.current.messages[1]).toMatchObject({ sender: "bot", text: "Hello world" });
    });

    it("sends the conversation history to the service", async () => {
        streamChatMock.mockImplementation(async function* () {
            yield "ok";
        });

        const { result } = renderHook(() => useChatbot());
        await act(async () => {
            await result.current.sendMessage("Hi");
        });
        await act(async () => {
            await result.current.sendMessage("Again");
        });

        // Second call should receive both turns + the new user turn.
        const turns = streamChatMock.mock.calls[1][0] as Array<{ role: string; text: string }>;
        expect(turns.map((t) => t.text)).toEqual(["Hi", "ok", "Again"]);
    });

    it("ignores blank messages", async () => {
        const { result } = renderHook(() => useChatbot());
        await act(async () => {
            await result.current.sendMessage("   ");
        });
        expect(streamChatMock).not.toHaveBeenCalled();
        expect(result.current.messages).toHaveLength(0);
    });

    it("shows an error bubble when the stream throws", async () => {
        // A non-generator async iterator that throws on first next() — avoids
        // the `require-yield` lint rule while still simulating a stream failure.
        streamChatMock.mockReturnValue({
            [Symbol.asyncIterator]() {
                return {
                    next: async () => {
                        throw new Error("boom");
                    },
                };
            },
        });
        const { result } = renderHook(() => useChatbot());
        await act(async () => {
            await result.current.sendMessage("Hi");
        });
        expect(result.current.messages).toHaveLength(2);
        expect(result.current.messages[1].isError).toBe(true);
    });

    it("editMessage rewrites the text and truncates later messages", async () => {
        streamChatMock.mockImplementation(async function* () {
            yield "reply";
        });
        const { result } = renderHook(() => useChatbot());
        await act(async () => {
            await result.current.sendMessage("first");
        });
        const firstId = result.current.messages[0].id;
        await act(async () => {
            await result.current.sendMessage("second");
        });
        expect(result.current.messages).toHaveLength(4);

        await act(async () => {
            result.current.editMessage(firstId, "edited first");
        });

        expect(result.current.messages[0].text).toBe("edited first");
        // Edited message + freshly regenerated reply.
        expect(result.current.messages).toHaveLength(2);
    });

    it("clearMessages empties the list", async () => {
        streamChatMock.mockImplementation(async function* () {
            yield "reply";
        });
        const { result } = renderHook(() => useChatbot());
        await act(async () => {
            await result.current.sendMessage("Hi");
        });
        act(() => result.current.clearMessages());
        expect(result.current.messages).toHaveLength(0);
    });

    it("persists conversations to localStorage as sessions + activeId", async () => {
        streamChatMock.mockImplementation(async function* () {
            yield "reply";
        });
        const { result } = renderHook(() => useChatbot());
        await act(async () => {
            await result.current.sendMessage("Hi");
        });
        const stored = JSON.parse(localStorage.getItem("chat-sessions-v1") ?? "null");
        expect(stored).not.toBeNull();
        expect(Array.isArray(stored.sessions)).toBe(true);
        expect(stored.sessions).toHaveLength(1);
        expect(stored.sessions[0].messages).toHaveLength(2);
        expect(stored.activeId).toBe(result.current.activeId);
    });

    it("createChat prepends a new empty conversation and makes it active", () => {
        const { result } = renderHook(() => useChatbot());
        const firstId = result.current.activeId;
        act(() => result.current.createChat());
        expect(result.current.sessions).toHaveLength(2);
        expect(result.current.sessions[0].messages).toHaveLength(0);
        expect(result.current.activeId).not.toBe(firstId);
        expect(result.current.messages).toHaveLength(0);
    });

    it("switchChat swaps the active conversation's messages", async () => {
        streamChatMock.mockImplementation(async function* () {
            yield "reply";
        });
        const { result } = renderHook(() => useChatbot());
        await act(async () => {
            await result.current.sendMessage("Hello");
        });
        const firstId = result.current.activeId;
        act(() => result.current.createChat());
        const secondId = result.current.activeId;

        expect(result.current.messages).toHaveLength(0);
        act(() => result.current.switchChat(firstId));
        expect(result.current.activeId).toBe(firstId);
        expect(result.current.messages).toHaveLength(2);

        act(() => result.current.switchChat(secondId));
        expect(result.current.messages).toHaveLength(0);
    });

    it("deleteChat removes the conversation and keeps at least one", () => {
        const { result } = renderHook(() => useChatbot());
        const onlyId = result.current.activeId;
        act(() => result.current.deleteChat(onlyId));
        // Never leaves the app with zero conversations.
        expect(result.current.sessions).toHaveLength(1);
        expect(result.current.sessions[0].id).not.toBe(onlyId);
        expect(result.current.activeId).toBe(result.current.sessions[0].id);
    });
});
