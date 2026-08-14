import { memo, useRef, useState } from "react";
import { SendHorizontal, Square, Paperclip, Mic, MicOff, X } from "lucide-react";
import { useI18n } from "@/i18n";

export interface AttachedImage {
    mimeType: string;
    data: string;
}

interface ChatInputProps {
    value: string;
    onChange: (value: string) => void;
    onSend: () => void;
    onStop: () => void;
    isLoading: boolean;
    inputRef: React.RefObject<HTMLInputElement | null>;
    image: AttachedImage | null;
    onAttachImage: (image: AttachedImage) => void;
    onClearImage: () => void;
}

function mimeFromName(name: string): string {
    const ext = name.split(".").pop()?.toLowerCase();
    switch (ext) {
        case "png":
            return "image/png";
        case "jpg":
        case "jpeg":
            return "image/jpeg";
        case "gif":
            return "image/gif";
        case "webp":
            return "image/webp";
        case "svg":
            return "image/svg+xml";
        case "avif":
            return "image/avif";
        default:
            return "image/png";
    }
}

function ChatInput({
    value,
    onChange,
    onSend,
    onStop,
    isLoading,
    inputRef,
    image,
    onAttachImage,
    onClearImage,
}: ChatInputProps) {
    const fileRef = useRef<HTMLInputElement | null>(null);
    const recognitionRef = useRef<SpeechRecognition | null>(null);
    const [listening, setListening] = useState(false);
    const { t } = useI18n();

    function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Enter") {
            e.preventDefault();
            onSend();
        }
    }

    function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;

        // Keep under the ~5 MB localStorage quota (base64 adds ~33%).
        const MAX_SIZE = 4 * 1024 * 1024;
        if (file.size > MAX_SIZE) {
            alert(t("imageTooLarge"));
            e.target.value = "";
            return;
        }

        // Some files report an empty type — infer it from the extension.
        const mimeType = file.type || mimeFromName(file.name);
        const reader = new FileReader();
        reader.onload = () => {
            const dataUrl = String(reader.result ?? "");
            const [, base64] = dataUrl.split(",");
            if (base64) onAttachImage({ mimeType, data: base64 });
        };
        reader.readAsDataURL(file);
        e.target.value = "";
    }

    function toggleListening() {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) {
            alert(t("speechUnsupported"));
            return;
        }
        if (listening) {
            recognitionRef.current?.stop();
            setListening(false);
            return;
        }
        const recognition = new SR();
        recognition.lang = "en-US";
        recognition.interimResults = true;
        recognition.onresult = (event) => {
            let transcript = "";
            for (let i = 0; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
            }
            onChange(transcript);
        };
        recognition.onend = () => setListening(false);
        recognition.onerror = () => setListening(false);
        recognitionRef.current = recognition;
        recognition.start();
        setListening(true);
    }

    return (
        <div className="p-4 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
            {image && (
                <div className="relative inline-block mb-2">
                    <img
                        src={`data:${image.mimeType};base64,${image.data}`}
                        alt={t("attachmentPreview")}
                        className="h-20 w-20 object-cover rounded-lg border border-gray-300 dark:border-gray-600"
                    />
                    <button
                        onClick={onClearImage}
                        aria-label={t("removeAttachment")}
                        title={t("removeAttachment")}
                        type="button"
                        className="absolute -top-2 -right-2 p-1 rounded-full bg-red-500 text-white shadow hover:bg-red-600 transition-colors"
                    >
                        <X size={12} />
                    </button>
                </div>
            )}
            <div className="flex items-center">
                <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handleFile}
                    aria-label={t("attachImage")}
                />
                <button
                    onClick={() => fileRef.current?.click()}
                    className="p-2 rounded-lg text-gray-500 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    aria-label={t("attachImage")}
                    title={t("attachImage")}
                    type="button"
                    disabled={isLoading}
                >
                    <Paperclip size={20} />
                </button>
                <button
                    onClick={toggleListening}
                    className={`p-2 ml-1 rounded-lg transition-colors ${
                        listening
                            ? "text-red-500 bg-red-100 dark:bg-red-900/40 animate-pulse"
                            : "text-gray-500 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                    }`}
                    aria-label={listening ? t("stopVoiceInput") : t("voiceInput")}
                    title={listening ? t("stopVoiceInput") : t("voiceInput")}
                    type="button"
                    disabled={isLoading}
                >
                    {listening ? <MicOff size={20} /> : <Mic size={20} />}
                </button>
                <input
                    ref={inputRef}
                    type="text"
                    className="flex-1 p-2 mx-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white dark:bg-gray-900 dark:text-gray-100 dark:border-gray-600"
                    placeholder={isLoading ? t("generating") : t("placeholder")}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    aria-label={t("messageLabel")}
                />
                {isLoading ? (
                    <button
                        onClick={onStop}
                        className="p-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-gray-700 transition-colors"
                        aria-label={t("stopGenerating")}
                        title={t("stop")}
                        type="button"
                    >
                        <Square size={22} />
                    </button>
                ) : (
                    <button
                        onClick={onSend}
                        disabled={!value.trim() && !image}
                        className="p-2 rounded-lg text-blue-600 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label={t("sendMessage")}
                        title={t("send")}
                        type="button"
                    >
                        <SendHorizontal size={25} />
                    </button>
                )}
            </div>
        </div>
    );
}

export default memo(ChatInput);
