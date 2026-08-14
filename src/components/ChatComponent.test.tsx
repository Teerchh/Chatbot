import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ChatComponent from "./ChatComponent";
import { I18nProvider } from "@/i18n";

const streamChatMock = vi.fn();

vi.mock("@/services/gemini", () => ({
    streamChat: (...args: unknown[]) => streamChatMock(...args),
    GEMINI_MODEL: "gemini-test",
}));

// Render markdown as plain text to keep the component test simple.
vi.mock("@/components/MarkdownMessage", () => ({
    default: ({ text }: { text: string }) => <span>{text}</span>,
}));

// Deterministic virtualization for jsdom (no real layout).
vi.mock("@tanstack/react-virtual", () => ({
    useVirtualizer: (opts: { count: number }) => ({
        getTotalSize: () => (opts.count || 0) * 50,
        getVirtualItems: () =>
            Array.from({ length: opts.count || 0 }, (_, i) => ({
                key: i,
                index: i,
                start: i * 50,
                size: 50,
            })),
        measureElement: () => {},
    }),
}));

beforeEach(() => {
    streamChatMock.mockReset();
    localStorage.clear();
});

function renderApp() {
    return render(
        <I18nProvider>
            <ChatComponent />
        </I18nProvider>
    );
}

describe("ChatComponent", () => {
    it("renders the header, message input, and send button", () => {
        renderApp();
        // Header shows the active conversation title (default "New chat").
        expect(screen.getByText("New chat")).toBeInTheDocument();
        expect(screen.getByRole("textbox", { name: "Message" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Send message" })).toBeInTheDocument();
    });

    it("shows quick-reply chips in the empty state", () => {
        renderApp();
        expect(screen.getByRole("button", { name: "What can you do?" })).toBeInTheDocument();
    });

    it("sends a message and renders the user and bot bubbles", async () => {
        streamChatMock.mockImplementation(async function* () {
            yield "Hi there!";
        });

        renderApp();

        // fireEvent.change is synchronous + deterministic for controlled inputs
        // (userEvent.type can be flaky on slow CI containers).
        fireEvent.change(screen.getByRole("textbox", { name: "Message" }), {
            target: { value: "Hello" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Send message" }));

        // Generous timeouts — the async send flow can be slow in CI containers.
        // The conversation title also becomes "Hello", so expect at least one match.
        expect((await screen.findAllByText("Hello", {}, { timeout: 5000 })).length).toBeGreaterThan(
            0
        );
        expect(await screen.findByText("Hi there!", {}, { timeout: 5000 })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Edit message" })).toBeInTheDocument();
    });

    it("toggles the sidebar open and closed", () => {
        renderApp();
        // Header always has a "New chat" button; the sidebar is hidden by default.
        expect(screen.getAllByRole("button", { name: "New chat" })).toHaveLength(1);
        expect(screen.queryByText("React + Gemini Chatbot")).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Toggle sidebar" }));
        // Sidebar visible → header shows the app title and adds "New chat" controls.
        expect(screen.getByText("React + Gemini Chatbot")).toBeInTheDocument();
        expect(screen.getAllByRole("button", { name: "New chat" }).length).toBeGreaterThan(1);

        fireEvent.click(screen.getByRole("button", { name: "Toggle sidebar" }));
        // Sidebar collapses back to just the header button.
        expect(screen.getAllByRole("button", { name: "New chat" })).toHaveLength(1);
    });
});
