# 🤖 React + Gemini Chatbot

A modern, single-page chatbot built with **React 19**, **TypeScript**, and **Vite**, powered by **Google's Gemini API** (`gemini-3.5-flash`). Responses are rendered with Markdown, and the UI is styled with **Tailwind CSS v4**.

![Tech Stack](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/TailwindCSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-3.5_Flash-8E75B2?logo=googlegemini&logoColor=white)

## ✨ Features

- 💬 Interactive chat interface with a clean, responsive design
- 🤖 Real-time **streaming** AI responses from **Google Gemini 3.5 Flash**
- 🧠 **Multi-turn memory** — the full conversation history is sent to the model
- � **Multiple chat sessions** — create, switch, delete, and auto-title conversations from a sidebar (`chat-sessions-v1` persistence)
- 🔗 **Shareable conversations** — generate a public `#/c/<id>` link to a read-only view of any chat
- 🌐 **i18n / multi-language UI** — English, Spanish, French, German with a globe switcher (browser-language detection)
- 🔐 **Optional per-user auth + per-key rate limits** — `CLIENT_API_KEYS` enables `x-api-key` auth (401 otherwise)
- �📜 Smart auto-scroll to the latest message (only when near the bottom)
- ✍️ Styled Markdown rendering (code blocks, lists, tables, links)
- 🖼️ **Image attachments** — send images for multimodal analysis
- 🎤 **Voice input** (speech-to-text) and **read-aloud** (text-to-speech)
- 🌙 **Dark mode** toggle (affects page + chat, persisted)
- 💾 **Conversation persistence** across page reloads (`localStorage`)
- ✏️ **Edit sent messages** (pencil icon → inline edit, later messages re-flow)
- ⏹ **Stop generation** button, **copy** button, **clear** & **export** chat
- 💬 Quick-reply suggestion chips and message avatars
- ⚡ **Virtualized** message list + **lazy-loaded** markdown (fast even with long chats)
- 🎨 Styled entirely with **Tailwind CSS v4**
- ⚡ Fast development with **Vite** + SWC hot module replacement

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [pnpm](https://pnpm.io/) (v10+)
- A [Google AI Studio](https://aistudio.google.com/) API key

### Installation

```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment variables (server-side — never exposed to the browser)
#    The proxy reads them from .env.local.
cp .env.example .env.local
# Then open .env.local and paste your key:
# GEMINI_API_KEY="your gemini api key"
# (Optional) REDIS_URL — or UPSTASH_REDIS_REST_URL/TOKEN — enables durable shared links.

# …or, if you've linked the project with the Vercel CLI, pull the real values
# (includes the Upstash credentials once a store is connected):
# vercel link
# vercel env pull .env.local
```

### Run the app

**One command** (runs the proxy + Vite dev server together):

```bash
pnpm dev:all
```

…or in **two terminals**:

```bash
# Terminal 1 — the backend proxy (holds the API key, port 5174)
pnpm server

# Terminal 2 — the Vite dev server (port 3001)
pnpm dev
```

Open [http://localhost:3001](http://localhost:3001) in your browser.

## 📦 Available Scripts

| Script            | Description                                            |
| ----------------- | ------------------------------------------------------ |
| `pnpm dev:all`    | Run the proxy **and** Vite dev server together         |
| `pnpm dev`        | Start the Vite dev server on port `3001`               |
| `pnpm server`     | Start the Gemini proxy (API key stays server-side)     |
| `pnpm build`      | Type-check (`tsc -b`) and build for production         |
| `pnpm preview`    | Preview the production build locally                   |
| `pnpm lint`       | Run ESLint over the project                            |
| `pnpm test`       | Run the Vitest suite (unit + component tests)          |
| `pnpm test:watch` | Run Vitest in watch mode                               |
| `pnpm test:e2e`   | Run the Playwright e2e tests (mock the API)            |
| `pnpm format`     | Format all source files with Prettier                  |

## 🗂️ Project Structure

```
chatbot/
├── index.html                 # HTML entry point
├── vite.config.ts             # Vite config (Tailwind, @ alias, port 3001, /api proxy)
├── vitest.config.ts           # Test config (jsdom, @ alias)
├── playwright.config.ts       # e2e config (webServer, chromium)
├── Dockerfile                 # Multi-stage image (builds frontend + serves it with the proxy)
├── docker-compose.yml         # Local self-hosted run
├── .github/workflows/ci.yml   # CI/CD: Docker build + checks · e2e → deploy to Vercel
├── vercel.json                # Vercel build settings
├── .env.example               # Example environment variables
├── public/
├── e2e/
│   └── chat.spec.ts           # Playwright e2e specs (API mocked)
├── api/
│   ├── chat.mjs               # Vercel serverless function: /api/chat (SSE)
│   └── share.mjs              # Vercel serverless function: /api/share (create/fetch)
├── server/
│   ├── index.mjs              # Local Node server: /api/chat, /api/share, /health + static
│   ├── gemini.mjs             # Shared Gemini streaming (retry on 503, safety settings)
│   ├── auth.mjs               # Optional per-user auth + per-key rate limiting
│   └── share.mjs              # Shared-conversation store (Upstash Redis or disk/memory fallback)
├── data/
│   └── shared/                # Persisted shared conversations (created at runtime)
└── src/
    ├── main.tsx               # React app entry
    ├── App.tsx                # Root component / layout
    ├── index.css              # Tailwind CSS + dark-mode variant
    ├── i18n.tsx               # I18nProvider + useI18n (en/es/fr/de)
    ├── components/
    │   ├── ChatComponent.tsx  # Chat shell (state wiring, virtualization, share/hash routing)
    │   ├── ChatComponent.test.tsx
    │   ├── ChatHeader.tsx     # Title + new-chat/sidebar/share/export/theme/language buttons
    │   ├── ChatSidebar.tsx    # Conversation list (create/switch/delete)
    │   ├── ChatInput.tsx      # Input bar + attach/mic/send/stop buttons
    │   ├── MessageBubble.tsx  # A single chat message (copy, edit, read-aloud)
    │   ├── SharedChat.tsx     # Read-only view for shared links (#/c/<id>)
    │   ├── Avatar.tsx         # User/bot avatar
    │   └── MarkdownMessage.tsx# Styled Markdown renderer (lazy-loaded)
    ├── hooks/
    │   ├── useChatbot.ts      # Multi-session state, persistence, streaming
    │   ├── useChatbot.test.ts
    │   ├── useChatScroll.ts   # Smart auto-scroll
    │   └── useTheme.ts        # Dark/light theme state + persistence
    ├── services/
    │   └── gemini.ts          # Client: calls /api/chat (sends x-api-key) + parses SSE
    ├── test/setup.ts          # Test setup (jest-dom, jsdom polyfills)
    └── types/
        └── speech.d.ts        # Web Speech API type declarations
```

## ⚙️ How It Works

```mermaid
flowchart LR
    A[Browser] -->|POST /api/chat| B[Vite dev proxy]
    B -->|proxy| C[server/index.mjs<br/>holds the API key]
    C -->|Gemini API| D[Google Gemini]
    D -->|SSE stream| C
    C -->|SSE| A
```

1. **`src/services/gemini.ts`** streams a chat by `fetch`-ing `POST /api/chat` with the conversation history and parsing the SSE response. If `VITE_CLIENT_API_KEY` is set, it is sent as the `x-api-key` header (auth + per-key rate limiting):

```ts
export async function* streamChat(history: ChatTurn[]): AsyncGenerator<string> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(apiKey ? { "x-api-key": apiKey } : {}) },
    body: JSON.stringify({ history }),
  });
  // ...parse `data: {text}` SSE frames and yield each chunk
}
```

2. **`server/index.mjs`** (the proxy) holds the `GEMINI_API_KEY`, calls the Gemini SDK with a system prompt + `safetySettings`, enforces **per-IP or per-key** rate limiting (`server/auth.mjs`), and streams responses back as SSE. In dev, Vite proxies `/api` to it.
3. **`useChatbot`** manages a **list of conversations** (`sessions[]` + `activeId`, persisted to `localStorage` under `chat-sessions-v1`) and streams chunks into the bot bubble via `MessageBubble` → `MarkdownMessage`. `ChatSidebar` lists the sessions.
4. **`useChatScroll`** auto-scrolls only when the user is near the bottom.
5. **Sharing** — the header Share button `POST /api/share` with the conversation (`server/share.mjs` stores it and returns a 12-hex id, persisted to `data/shared/`), then copies `…/#/c/<id>`. Opening that hash renders the read-only `SharedChat` view.

## 🔑 Environment Variables

| Variable                | Side     | Description                                            |
| ----------------------- | -------- | ------------------------------------------------------ |
| `GEMINI_API_KEY`        | Server   | Your Google Gemini API key (required)                  |
| `GEMINI_MODEL`          | Server   | Model override (default `gemini-3.5-flash`)            |
| `GEMINI_SYSTEM_PROMPT`  | Server   | Custom system prompt / personality                     |
| `CLIENT_API_KEYS`       | Server   | Optional, comma-separated keys → require `x-api-key`   |
| `RATE_LIMIT_MAX`        | Server   | Optional requests/window per user/IP (default `30`)    |
| `RATE_LIMIT_WINDOW_MS`  | Server   | Optional rate-limit window (default `60000`)           |
| `KV_REST_API_URL`       | Server   | Upstash REST URL (from the Upstash dashboard)          |
| `KV_REST_API_TOKEN`     | Server   | Upstash REST token (from the Upstash dashboard)        |
| `REDIS_URL` / `KV_URL`  | Server   | Upstash unified connection string (alt to the REST vars) |
| `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` | Server | Legacy Vercel KV names, also accepted |
| `SHARE_DATA_DIR`        | Server   | Optional directory for shared chats (default `data/shared`) |
| `VITE_GEMINI_MODEL`     | Client   | Display-only model name shown in the UI                |
| `VITE_CLIENT_API_KEY`   | Client   | Optional key sent as `x-api-key` (must match `CLIENT_API_KEYS`) |

> ⚠️ **Never commit your `.env` / `.env.local`** — they are ignored via `.gitignore`.
> ✅ The API key is **server-side only** — it is never bundled into the client (any `VITE_` var would be public).
> 📌 Any ONE of the Upstash credential groups (`KV_REST_API_URL`/`TOKEN`, `UPSTASH_REDIS_REST_*`, or `REDIS_URL`/`KV_URL`) enables durable shared links — `server/share.mjs` auto-detects them.

## 🧰 Tech Stack

- [React 19](https://react.dev/) + [TypeScript 6](https://www.typescriptlang.org/)
- [Vite 7](https://vite.dev/) with `@vitejs/plugin-react-swc`
- [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/vite`)
- [@google/genai](https://github.com/googleapis/js-genai) — Gemini SDK (server-side only)
- [react-markdown](https://github.com/remarkjs/react-markdown) — Markdown rendering (lazy-loaded)
- [lucide-react](https://lucide.dev/) — UI icons
- [@tanstack/react-virtual](https://tanstack.com/virtual) — message-list virtualization
- [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) — tests
- [ESLint](https://eslint.org/) + `typescript-eslint` + Prettier

## 🧪 Testing

```bash
pnpm test        # unit + component (Vitest) — run once
pnpm test:watch  # Vitest watch mode
pnpm test:e2e    # end-to-end (Playwright)
```

- **`useChatbot`** unit tests — message append/stream, history sent to the service, blank-message guard, error bubbles, edit/truncate, clear, persistence.
- **`ChatComponent`** component tests — header/input render, sending a message shows user + bot bubbles, quick-reply chips.
- **Playwright e2e** (`e2e/chat.spec.ts`) — loads the app, sends a message, and toggles dark mode against a **mocked `/api/chat`** (route interception), so no real Gemini call or key is needed.
- The Gemini service, markdown renderer, and virtualization are mocked for deterministic, fast tests.

## 🐳 Docker (optional self-hosting)

The `Dockerfile` builds the frontend and runs a single container that **serves the static site + the `/api/chat` proxy** together (port `3000`).

```bash
# Build & run with docker compose (key passed from your shell / .env)
GEMINI_API_KEY=your_key docker compose up --build

# …or plain docker
GEMINI_API_KEY=your_key docker build -t chatbot .
GEMINI_API_KEY=your_key docker run -p 3000:3000 chatbot
```

## ▲ Deploy to Vercel

The repo includes **serverless functions** (`api/chat.mjs` for chat, `api/share.mjs` for sharing) so the deployed site's `/api/chat` works without a separate server.

1. Push the repo and import it in [Vercel](https://vercel.com) (framework: **Vite**, build `pnpm build`, output `dist`). `vercel.json` is already configured.
2. Add the **server-side** environment variables in the Vercel dashboard:
   - `GEMINI_API_KEY` (required)
   - `GEMINI_MODEL` / `GEMINI_SYSTEM_PROMPT` (optional)
   - `CLIENT_API_KEYS` + `VITE_CLIENT_API_KEY` (optional — enables per-user auth)
3. Deploy — the frontend and the functions are deployed together.

> 📌 **Shared links on Vercel:** serverless filesystems are ephemeral, so `server/share.mjs` uses **Upstash Redis** when `REDIS_URL` (or `UPSTASH_REDIS_REST_URL`/`TOKEN`) is present — connect a Vercel KV/Upstash store to the project (or paste `REDIS_URL` from the Upstash dashboard) and shared links become durable. Without it, the store falls back to in-memory + `data/shared/` (the Node/Docker server persists to disk).

## 🤖 CI/CD (GitHub Actions)

`.github/workflows/ci.yml` runs on every push/PR:

1. **`build-and-check`** — builds the Docker image's `build` stage, which runs `pnpm lint && pnpm test && pnpm build` **inside the container** (so CI verifies the exact reproducible artifact that ships), then boots the runtime image and smoke-tests that it serves the frontend.
2. **`e2e`** — installs Playwright Chromium and runs `pnpm test:e2e`.
3. **`deploy-vercel`** — after `build-and-check` + `e2e` pass, deploys to **Vercel production** on pushes to `main`.

To enable the Vercel deploy, add these **repository secrets** (GitHub → Settings → Secrets):

| Secret              | How to get it                                          |
| ------------------- | ------------------------------------------------------ |
| `VERCEL_TOKEN`      | Vercel → Account Settings → Tokens → Create            |
| `VERCEL_ORG_ID`     | `vercel whoami` / your Vercel org ID                   |
| `VERCEL_PROJECT_ID` | Project Settings → the project ID                      |

## 🗺️ Roadmap / Ideas

See [IMPROVEMENTS.md](./IMPROVEMENTS.md) for a detailed list of proposed enhancements.

---

Built with ❤️ using React + Vite + Gemini.
