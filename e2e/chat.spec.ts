import { test, expect, type Page } from "@playwright/test";

/**
 * Intercept /api/chat and respond with a fake SSE stream so the e2e test
 * never hits the real Gemini API (deterministic + no key needed).
 */
async function mockChatApi(page: Page, reply: string) {
    await page.route("**/api/chat", (route) => {
        route.fulfill({
            status: 200,
            contentType: "text/event-stream",
            body: `data: ${JSON.stringify({ text: reply })}\n\ndata: [DONE]\n\n`,
        });
    });
}

test.beforeEach(async ({ page }) => {
    // Open the app and start each test from a clean slate.
    // (A fresh navigation is used instead of addInitScript, which would also
    // clear storage on reload — breaking the persistence test below.)
    await openFresh(page);
});

/** Navigate to "/", clear localStorage, then reload so the app boots fresh. */
async function openFresh(page: Page) {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
}

test("loads with the empty state and quick-reply chips", async ({ page }) => {
    await mockChatApi(page, "pong");

    await expect(page.getByText("Ask me anything!")).toBeVisible();
    await expect(page.getByRole("button", { name: "What can you do?" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Tell me a fun fact" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Message" })).toBeVisible();
});

test("sends a message and streams the mocked bot reply", async ({ page }) => {
    await mockChatApi(page, "Hello from the e2e bot!");

    const input = page.getByRole("textbox", { name: "Message" });
    await input.fill("Hello e2e");
    await input.press("Enter");

    // The conversation title also becomes "Hello e2e" — scope to the first match.
    await expect(page.getByText("Hello e2e").first()).toBeVisible();
    await expect(page.getByText("Hello from the e2e bot!")).toBeVisible();
});

test("toggles dark mode and persists the choice", async ({ page }) => {
    await mockChatApi(page, "pong");

    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await page.getByRole("button", { name: "Toggle dark mode" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    // Reload — the theme should persist (localStorage).
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
});

test("creates and switches between chat sessions", async ({ page }) => {
    await mockChatApi(page, "pong");

    const input = page.getByRole("textbox", { name: "Message" });
    await input.fill("First chat");
    await input.press("Enter");
    // The message bubble and the conversation title both say "First chat".
    await expect(page.getByText("First chat").first()).toBeVisible();

    // Start a new chat → back to the empty state.
    await page.getByRole("button", { name: "New chat" }).click();
    await expect(page.getByText("Ask me anything!")).toBeVisible();

    // Open the sidebar — it lists both conversations.
    await page.getByRole("button", { name: "Toggle sidebar" }).click();
    await expect(page.getByText("First chat")).toBeVisible();

    // Switch back to the first conversation and confirm its messages show.
    await page.getByRole("button", { name: "First chat" }).click();
    await expect(page.getByText("First chat").first()).toBeVisible();
});

test("switches the UI language", async ({ page }) => {
    await mockChatApi(page, "pong");

    await page.getByRole("button", { name: "Language" }).click();
    await page.getByRole("option", { name: "ES" }).click();

    // The empty-state heading should now be in Spanish.
    await expect(page.getByText("¡Pregúntame lo que quieras!")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Mensaje" })).toBeVisible();
});
