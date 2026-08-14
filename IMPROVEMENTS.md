# 🚀 Potential Improvements

A curated list of enhancements for the React + Gemini Chatbot, organized by category and prioritized (P1 = high priority, P3 = nice-to-have).

> **Status legend:** ✅ = implemented & verified · ⬜ = not started

---

## 🔐 Security

| Priority | Status | Improvement | Details |
| -------- | ------ | ----------- | ------- |
| P1 | ✅ | 🔴 Move the API key to a backend proxy | Added `server/index.mjs` — a Node proxy exposing `POST /api/chat` (SSE). The key lives server-side (loaded via `node --env-file`), the client calls `/api/chat` (Vite dev proxy in dev), and the `@google/genai` SDK was removed from the client bundle. **Verified: no key in `dist/`.** |
| P1 | ✅ | Validate API key presence at startup | The proxy fails fast at startup with a clear message if `GEMINI_API_KEY` is missing. |
| P2 | ✅ | Add rate limiting / usage caps | In-memory per-IP limiter (30 req/min) returning HTTP 429 on overflow. Tune via `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS`. |
| P2 | ✅ | Optional per-user API-key auth + per-key rate limits | `server/auth.mjs` — set `CLIENT_API_KEYS` (comma-separated) to require an `x-api-key` header (401 otherwise); the rate limit then tracks **per key** instead of per IP. Client sends the key from `VITE_CLIENT_API_KEY`. |
| P2 | ✅ | Set Gemini safety settings explicitly | The proxy sends `safetySettings` (harassment/hate/sexual/dangerous at `BLOCK_MEDIUM_AND_ABOVE`). |
| P2 | ✅ | Sanitize rendered links | `MarkdownMessage` renders links with `target="_blank" rel="noopener noreferrer"` (no tab-nabbing). |

> **Why is it bundled?** Vite exposes every `.env` var prefixed with `VITE_` to browser code via `import.meta.env`. At build time (`vite build`), `import.meta.env.VITE_GEMINI_API_KEY` is **statically replaced with the literal key string** inside the minified JS in `dist/assets/*.js`. Since that file is served publicly, anyone can extract the key via DevTools → Sources, or `curl <site>/assets/*.js | grep AIza`. A `VITE_` key therefore can *never* be secret. The fix is to call Gemini through a server-side endpoint so the key lives only in server env vars (not prefixed with `VITE_`).

## ✨ UX & UI

| Priority | Status | Improvement | Details |
| -------- | ------ | ----------- | ------- |
| P1 | ✅ | Show a "typing…" / loading indicator | Animated three-dot bubble while the AI is responding. |
| P1 | ✅ | Support pressing **Enter** to send | `onKeyDown` submits on Enter; send button disabled while the input is empty. |
| P1 | ✅ | Prevent overlapping sends while awaiting | Send button disabled while loading; `useChatbot` also guards against in-flight sends. |
| P1 | ✅ | Surface API errors in the UI | A red error bubble is rendered in the chat instead of only `console.error`. |
| P2 | ✅ | Stream the response (token-by-token) | Uses `generateContentStream` for a live ChatGPT-style response. |
| P2 | ✅ | Add a "New chat" / "Clear conversation" button | Trash icon in the header resets the conversation. |
| P2 | ✅ | Add message timestamps | Localized time shown under each message. |
| P2 | ✅ | Add a "copy" button on bot messages | One-click copy with a ✓ feedback state. |
| P2 | ✅ | Auto-scroll only when near the bottom | `useChatScroll` only scrolls when within 120px of the bottom. |
| P3 | ✅ | Dark mode support | Class-based Tailwind dark mode via `useTheme` + a sun/moon toggle; persists to `localStorage` and respects `prefers-color-scheme`. |
| P3 | ✅ | Better Markdown styling | Dedicated `MarkdownMessage` component styling headings, lists, inline/block code, links (`target=_blank`), blockquotes, and tables. |
| P3 | ✅ | Suggested quick-reply chips | Clickable prompt chips shown in the empty state. |
| P3 | ✅ | Message avatars | Bot/user avatar circles (`Avatar` component) next to each bubble. |
| P3 | ✅ | Nicer page background | Soft gradient page background + glassy rounded chat card (replaces plain white). |

## ⚙️ Functionality & AI

| Priority | Status | Improvement | Details |
| -------- | ------ | ----------- | ------- |
| P1 | ✅ | Send conversation history to Gemini | The full history is mapped to `contents` (`user`/`model` turns) so the model has multi-turn context. Verified: the bot recalled a number across turns. |
| P1 | ✅ | Handle empty/undefined AI responses | Empty responses throw and surface an error bubble; partial chunks guarded with `?? ""`. |
| P2 | ✅ | Add a system prompt / personality | `systemInstruction` sent from `src/services/gemini.ts`; overridable via `VITE_GEMINI_SYSTEM_PROMPT`. |
| P2 | ✅ | Make the model configurable | Model read from `VITE_GEMINI_MODEL` (default `gemini-3.5-flash`) in `src/services/gemini.ts`. |
| P2 | ✅ | Persist chat history | Conversations saved to `localStorage` (`chat-sessions-v1` = `{ sessions, activeId }`, with migration from the legacy single-chat `chat-messages-v1`) and restored on load. Verified across reload. |
| P2 | ✅ | Multi-session / new-chat support | New “New chat” + a sidebar (`ChatSidebar`) of saved conversations: create, switch, delete, auto-title from the first message. `useChatbot` manages a `sessions[]` + `activeId`. |
| P2 | ✅ | Stop/cancel generation | A red stop button replaces Send while loading; aborts streaming and restores the input. |
| P2 | ✅ | Edit sent messages | Pencil button on user messages opens inline editing; saving updates the text and truncates later messages so the conversation re-flows. |
| P3 | ✅ | Image / file attachments | Attach button → preview → sent as a multimodal `inlineData` part; 4 MB cap + mime-type fallback for edge cases. |
| P3 | ✅ | Chat export | Header download button exports the conversation as `chat-export.md`. |
| P3 | ✅ | Shareable conversations | Share button stores the conversation (`server/share.mjs`, id = 12-hex) and copies a public link `…/#/c/<id>`; the shared view renders read-only via `SharedChat`. Store uses **Upstash Redis** (`REDIS_URL` or `UPSTASH_REDIS_REST_URL`/`TOKEN`) for durable serverless persistence with a 30-day TTL, falling back to `data/shared/` disk + memory on the Node/Docker host. |
| P3 | ✅ | i18n / multi-language UI | `src/i18n.tsx` — en/es/fr/de via an `I18nProvider` + `useI18n()` with `{var}` interpolation, a globe dropdown in the header, browser-language detection, persisted in `localStorage`. |
| P3 | ✅ | Voice input / text-to-speech | Mic button (Web Speech API) fills the input; "Read aloud" button speaks bot replies (`speechSynthesis`). |

## 🧱 Code Quality

| Priority | Status | Improvement | Details |
| -------- | ------ | ----------- | ------- |
| P1 | ✅ | Use stable message IDs | Messages now get a unique `id` via `nextId()` in `useChatbot` (no more array `index` keys). |
| P1 | ✅ | Remove unused dependencies | `axios` and `react-chatbotify` removed from `package.json` (never imported). |
| P2 | ✅ | Add typed env variables | `src/vite-env.d.ts` now declares `ImportMetaEnv` (`VITE_GEMINI_API_KEY`, `VITE_GEMINI_MODEL`, `VITE_GEMINI_SYSTEM_PROMPT`). |
| P2 | ✅ | Clean up redundant layout markup | `App.tsx` no longer nests two `max-w-lg` containers — collapsed to one glassy card. |
| P2 | ✅ | Extract UI into reusable components | Extracted `MessageBubble`, `ChatInput`, `ChatHeader` (plus earlier `Avatar`, `MarkdownMessage`). |
| P2 | ✅ | Extract the Gemini client into a service module | API calls moved to `src/services/gemini.ts` (`streamChat`, model/system prompt config). |
| P2 | ✅ | Add loading/error state to `useChatbot` | Implemented as an `isLoading` boolean + in-chat error bubbles (instead of a `status` enum). |
| P3 | ✅ | Add Prettier for consistent formatting | `prettier` dev dep + `.prettierrc` + `pnpm format` script (runs across `src/**`). |
| P3 | ✅ | Swap `react-icons` for `lucide-react` | All icons now come from `lucide-react`; `react-icons` removed. |
| P3 | ✅ | Unified dev command | `pnpm dev:all` runs the proxy + Vite dev server together via `concurrently` (no two-terminal dance). |

## 📊 Performance

| Priority | Status | Improvement | Details |
| -------- | ------ | ----------- | ------- |
| P2 | ✅ | Virtualize long message lists | `@tanstack/react-virtual` renders only visible messages + the typing indicator. |
| P3 | ✅ | Lazy-load heavy libraries | `MarkdownMessage` is `React.lazy`-loaded (react-markdown split into its own ~37 kB-gzip chunk); vendor chunks split via `manualChunks` (react, @google/genai). No more >500 kB chunk warning. |

## ♿ Accessibility

| Priority | Status | Improvement | Details |
| -------- | ------ | ----------- | ------- |
| P1 | ✅ | Add `aria-live="polite"` to the chat region | Announce new messages to screen readers. |
| P1 | ✅ | Label the message input | Added `aria-label="Message"` to the text field. |
| P2 | ✅ | Add `aria-label` to the send button | Added `aria-label="Send message"` to the icon-only button. |
| P2 | ✅ | Add `type="button"` to the send button | Set on the send, clear, and copy buttons to avoid form-submit behavior. |
| P2 | ✅ | Ensure sufficient color contrast | Bot bubbles bumped from `gray-300/gray-800` to `gray-200/gray-900` (+ dark variants) for better WCAG contrast. |
| P3 | ✅ | Focus management | Input is refocused after a response finishes loading. |

## 🧪 Testing & DX

| Priority | Status | Improvement | Details |
| -------- | ------ | ----------- | ------- |
| P2 | ✅ | Add unit tests | Vitest tests for `useChatbot` (append/stream, history, blank guard, error bubbles, edit/truncate, clear, persistence, create/switch/delete sessions) — 10 tests. |
| P2 | ✅ | Add component tests | React Testing Library tests for `ChatComponent` (render, send flow, chips, sidebar toggle) — 4 tests. |
| P2 | ✅ | Add Playwright e2e smoke tests | 5 specs (load/chips, send-flow, dark-mode persistence, multi-session create/switch, language switch) with `/api/chat` mocked via route interception. |
| P3 | ✅ | Add CI pipeline | GitHub Actions (`.github/workflows/ci.yml`): `build-and-check` job builds the Docker image (runs lint + test + build inside the container + smoke-tests the runtime) on every push/PR. |

## 🚀 Deployment

| Priority | Status | Improvement | Details |
| -------- | ------ | ----------- | ------- |
| P2 | ✅ | Add deploy config | `vercel.json` + `api/chat.mjs` serverless function for Vercel (frontend + proxy deployed together). |
| P2 | ✅ | Add Dockerfile | Multi-stage `Dockerfile` (builds frontend, serves static + `/api/chat` in one container) + `docker-compose.yml`. |
| P3 | ✅ | Add CI/CD with Vercel deploy | `deploy-vercel` job deploys to production on `main` push (needs `VERCEL_TOKEN`/`VERCEL_ORG_ID`/`VERCEL_PROJECT_ID` secrets). |
| P3 | ✅ | Health/status endpoint | `GET /health` on the server returns `{"status":"ok"}` (used by the Docker smoke test / orchestrators). |

---

## 🏁 Progress & Next Steps

**Implemented so far — UX & UI pass (complete ✅):** typing indicator · Enter-to-send · disabled send while loading · error bubbles · streaming responses · clear-conversation button · timestamps · copy button · smart auto-scroll · stable message IDs · a11y (aria-live, labels, focus, contrast) · dark mode (page + chat, persisted) · styled Markdown · quick-reply chips · message avatars · gradient background + glassy card.

**Functionality & AI pass (complete ✅):** full conversation history (multi-turn memory) · empty-response handling · system prompt (`GEMINI_SYSTEM_PROMPT`) · configurable model (`GEMINI_MODEL`) · localStorage persistence · Stop button · chat export · edit sent messages · **image attachments** (multimodal) · **voice input (STT) + text-to-speech**.

**Code Quality pass (complete ✅):** removed unused deps (`axios`, `react-chatbotify`, `react-icons`) · typed env vars · extracted `MessageBubble`/`ChatInput`/`ChatHeader` · Gemini client extracted to `src/services/gemini.ts` · Prettier (`pnpm format`) · **icons via `lucide-react`**.

**Security pass (complete ✅):** API key moved to a backend proxy (`server/index.mjs`) — **no key in the client bundle** · startup key validation · per-IP rate limiting (429) · explicit Gemini `safetySettings` · sanitized links.

**Performance pass (complete ✅):** virtualized message list (`@tanstack/react-virtual`) · lazy-loaded `react-markdown` (own ~37 kB-gzip chunk) · `React.memo` on components · vendor chunk splitting (no >500 kB warning).

**Testing & Deployment pass (complete ✅):** Vitest unit + component tests (14 passing) · Playwright e2e (5 passing) · GitHub Actions CI (lint/test/build) · Vercel deploy config + `api/chat.mjs` function · Dockerfile + docker-compose · **proxy retries 503s with exponential backoff** (`server/gemini.mjs`).

**Final feature pass (complete ✅):** **multi-session chats** (sidebar create/switch/delete, auto-title, `chat-sessions-v1` persistence) · **shareable conversations** (`/api/share` + `#/c/<id>` read-only view) · **optional per-user auth + per-key rate limits** (`CLIENT_API_KEYS`) · **i18n UI** (en/es/fr/de with a globe switcher) · **durable shared links** (`@upstash/redis` store wired with `REDIS_URL`/`UPSTASH_REDIS_REST_*` support + disk fallback).

Suggested next steps (nice-to-haves):

1. **Cross-device sync via a database** — back conversations with Postgres/Upstash so history follows the user (replaces localStorage-only sessions).
2. **Real user accounts** — sign-in (e.g. Auth.js / Clerk) instead of shared `CLIENT_API_KEYS`, with per-user storage & quotas.
3. **More languages + a translation pipeline** — add locales (it/ja/ar/…), RTL support, and a glossary for consistent terminology.
4. **Search across conversations** — index titles/messages for quick recall in the sidebar.
