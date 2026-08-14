import { memo } from "react";
import { Plus, MessageSquare, Trash2 } from "lucide-react";
import { type Conversation } from "@/hooks/useChatbot";
import { useI18n } from "@/i18n";

interface ChatSidebarProps {
    conversations: Conversation[];
    activeId: string;
    onSelect: (id: string) => void;
    onCreate: () => void;
    onDelete: (id: string) => void;
}

function ChatSidebar({ conversations, activeId, onSelect, onCreate, onDelete }: ChatSidebarProps) {
    const { t } = useI18n();

    return (
        <div className="w-56 border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex flex-col shrink-0">
            <div className="p-3">
                <button
                    onClick={onCreate}
                    type="button"
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-blue-600 dark:text-blue-300 border border-blue-300 dark:border-blue-700 hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors"
                >
                    <Plus size={16} />
                    {t("newChat")}
                </button>
            </div>
            <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1">
                {conversations.map((c) => (
                    <div
                        key={c.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelect(c.id)}
                        onKeyDown={(e) => e.key === "Enter" && onSelect(c.id)}
                        className={`group flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer text-sm ${
                            c.id === activeId
                                ? "bg-blue-100 dark:bg-gray-700 text-blue-800 dark:text-blue-100"
                                : "text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700"
                        }`}
                    >
                        <MessageSquare size={14} className="shrink-0 opacity-60" />
                        <span className="flex-1 truncate">{c.title}</span>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(c.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-red-100 dark:hover:bg-red-900/50 text-red-500"
                            aria-label={t("deleteChat")}
                            title={t("deleteChat")}
                            type="button"
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default memo(ChatSidebar);
