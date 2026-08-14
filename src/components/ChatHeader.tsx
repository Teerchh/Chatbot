import { memo, useRef, useState } from "react";
import {
    Bot,
    Trash2,
    Moon,
    Sun,
    Download,
    Plus,
    PanelLeft,
    Share2,
    Globe,
    Check,
} from "lucide-react";
import { useI18n, type Lang } from "@/i18n";

interface ChatHeaderProps {
    theme: "light" | "dark";
    sidebarOpen: boolean;
    title: string;
    onToggleSidebar: () => void;
    onNewChat: () => void;
    onToggleTheme: () => void;
    onClear: () => void;
    onExport: () => void;
    onShare: () => void;
    onCopied: () => void;
    copied: boolean;
    canClear: boolean;
    canExport: boolean;
    canShare: boolean;
}

const LANGS: Lang[] = ["en", "es", "fr", "de"];

function ChatHeader({
    theme,
    sidebarOpen,
    title,
    onToggleSidebar,
    onNewChat,
    onToggleTheme,
    onClear,
    onExport,
    onShare,
    onCopied,
    copied,
    canClear,
    canExport,
    canShare,
}: ChatHeaderProps) {
    const { t, lang, setLang } = useI18n();
    const [langOpen, setLangOpen] = useState(false);
    const langRef = useRef<HTMLDivElement | null>(null);

    const headerBtn =
        "p-2 rounded-lg hover:bg-blue-200/70 dark:hover:bg-gray-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

    return (
        <header className="p-3 sm:p-4 font-semibold text-lg bg-blue-100 dark:bg-gray-800 flex text-blue-800 dark:text-blue-200 justify-between items-center gap-2 border-b border-blue-200 dark:border-gray-700 relative">
            <div className="flex items-center gap-2 min-w-0">
                <button
                    onClick={onToggleSidebar}
                    title={t("toggleSidebar")}
                    aria-label={t("toggleSidebar")}
                    type="button"
                    className={headerBtn}
                >
                    <PanelLeft size={18} />
                </button>
                <Bot size={25} className="shrink-0" />
                <span className="truncate">
                    {sidebarOpen ? t("appTitle") : title || t("appTitle")}
                </span>
            </div>
            <div className="flex items-center gap-1">
                <button
                    onClick={onNewChat}
                    title={t("newChat")}
                    aria-label={t("newChat")}
                    type="button"
                    className={headerBtn}
                >
                    <Plus size={18} />
                </button>
                <button
                    onClick={() => {
                        onShare();
                        onCopied();
                    }}
                    disabled={!canShare}
                    title={t("shareConversation")}
                    aria-label={t("shareConversation")}
                    type="button"
                    className={headerBtn}
                >
                    {copied ? <Check size={18} /> : <Share2 size={18} />}
                </button>
                <button
                    onClick={onExport}
                    disabled={!canExport}
                    title={t("exportConversation")}
                    aria-label={t("exportConversation")}
                    type="button"
                    className={headerBtn}
                >
                    <Download size={18} />
                </button>
                <button
                    onClick={onToggleTheme}
                    title={t("toggleDarkMode")}
                    aria-label={t("toggleDarkMode")}
                    type="button"
                    className={headerBtn}
                >
                    {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                <button
                    onClick={onClear}
                    disabled={!canClear}
                    title={t("clearConversation")}
                    aria-label={t("clearConversation")}
                    type="button"
                    className={headerBtn}
                >
                    <Trash2 size={18} />
                </button>

                {/* Language selector */}
                <div className="relative" ref={langRef}>
                    <button
                        onClick={() => setLangOpen((v) => !v)}
                        title={t("language")}
                        aria-label={t("language")}
                        aria-haspopup="listbox"
                        aria-expanded={langOpen}
                        type="button"
                        className={headerBtn}
                    >
                        <Globe size={18} />
                    </button>
                    {langOpen && (
                        <>
                            <div
                                className="fixed inset-0 z-10"
                                onClick={() => setLangOpen(false)}
                            />
                            <div
                                role="listbox"
                                className="absolute right-0 z-20 mt-1 w-32 rounded-lg shadow-lg bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 py-1"
                            >
                                {LANGS.map((l) => (
                                    <button
                                        key={l}
                                        role="option"
                                        aria-selected={lang === l}
                                        onClick={() => {
                                            setLang(l);
                                            setLangOpen(false);
                                        }}
                                        className={`w-full text-left px-3 py-1.5 text-sm ${
                                            lang === l
                                                ? "bg-blue-50 dark:bg-gray-600 text-blue-700 dark:text-blue-200"
                                                : "text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600"
                                        }`}
                                        type="button"
                                    >
                                        {l.toUpperCase()}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}

export default memo(ChatHeader);
