/// <reference types="vite/client" />

interface ImportMetaEnv {
    /** Optional display override for the model name shown in the UI. */
    readonly VITE_GEMINI_MODEL?: string;
    /** Optional per-user API key sent as `x-api-key` for auth + rate limiting. */
    readonly VITE_CLIENT_API_KEY?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
