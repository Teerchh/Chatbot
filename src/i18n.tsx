import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "es" | "fr" | "de";

const LANG_KEY = "chat-lang";
const LANGS: Lang[] = ["en", "es", "fr", "de"];

interface Dict {
    appTitle: string;
    placeholder: string;
    generating: string;
    messageLabel: string;
    stop: string;
    attachmentPreview: string;
    removeAttachment: string;
    attachedImage: string;
    editMessageLabel: string;
    askAnything: string;
    poweredBy: string;
    send: string;
    sendMessage: string;
    stopGenerating: string;
    attachImage: string;
    voiceInput: string;
    stopVoiceInput: string;
    editMessage: string;
    saveEdit: string;
    cancelEdit: string;
    copyResponse: string;
    readAloud: string;
    stopReading: string;
    clearConversation: string;
    newChat: string;
    deleteChat: string;
    exportConversation: string;
    shareConversation: string;
    toggleDarkMode: string;
    toggleSidebar: string;
    errorMessage: string;
    imageTooLarge: string;
    speechUnsupported: string;
    copied: string;
    sharedChat: string;
    startYourOwnChat: string;
    emptyChat: string;
    language: string;
    suggestions: string[];
}

const en: Dict = {
    appTitle: "React + Gemini Chatbot",
    placeholder: "Type your message here...",
    generating: "Generating response... (click stop to cancel)",
    messageLabel: "Message",
    stop: "Stop",
    attachmentPreview: "Attachment preview",
    removeAttachment: "Remove attachment",
    attachedImage: "Attached image",
    editMessageLabel: "Edit message",
    askAnything: "Ask me anything!",
    poweredBy: "Powered by Google {model}",
    send: "Send",
    sendMessage: "Send message",
    stopGenerating: "Stop generating",
    attachImage: "Attach image",
    voiceInput: "Voice input",
    stopVoiceInput: "Stop voice input",
    editMessage: "Edit message",
    saveEdit: "Save edit",
    cancelEdit: "Cancel edit",
    copyResponse: "Copy response",
    readAloud: "Read aloud",
    stopReading: "Stop reading",
    clearConversation: "Clear conversation",
    newChat: "New chat",
    deleteChat: "Delete chat",
    exportConversation: "Export conversation",
    shareConversation: "Share conversation",
    toggleDarkMode: "Toggle dark mode",
    toggleSidebar: "Toggle sidebar",
    errorMessage: "Sorry, something went wrong while generating a response. Please try again.",
    imageTooLarge: "Image is too large. Please use an image under 4 MB.",
    speechUnsupported: "Speech recognition is not supported in this browser.",
    copied: "Copied!",
    sharedChat: "Shared chat",
    startYourOwnChat: "Start your own chat",
    emptyChat: "No conversations yet. Start a new chat!",
    language: "Language",
    suggestions: [
        "What can you do?",
        "Tell me a fun fact",
        "Explain how AI works",
        "Write a haiku about the ocean",
    ],
};

const es: Dict = {
    appTitle: "React + Gemini Chatbot",
    placeholder: "Escribe tu mensaje aquí...",
    generating: "Generando respuesta... (clic en detener para cancelar)",
    messageLabel: "Mensaje",
    stop: "Detener",
    attachmentPreview: "Vista previa del adjunto",
    removeAttachment: "Quitar adjunto",
    attachedImage: "Imagen adjunta",
    editMessageLabel: "Editar mensaje",
    askAnything: "¡Pregúntame lo que quieras!",
    poweredBy: "Con la tecnología de Google {model}",
    send: "Enviar",
    sendMessage: "Enviar mensaje",
    stopGenerating: "Detener generación",
    attachImage: "Adjuntar imagen",
    voiceInput: "Entrada de voz",
    stopVoiceInput: "Detener entrada de voz",
    editMessage: "Editar mensaje",
    saveEdit: "Guardar edición",
    cancelEdit: "Cancelar edición",
    copyResponse: "Copiar respuesta",
    readAloud: "Leer en voz alta",
    stopReading: "Dejar de leer",
    clearConversation: "Borrar conversación",
    newChat: "Nuevo chat",
    deleteChat: "Eliminar chat",
    exportConversation: "Exportar conversación",
    shareConversation: "Compartir conversación",
    toggleDarkMode: "Cambiar modo oscuro",
    toggleSidebar: "Mostrar/ocultar panel",
    errorMessage: "Lo sentimos, ocurrió un error al generar la respuesta. Inténtalo de nuevo.",
    imageTooLarge: "La imagen es demasiado grande. Usa una imagen de menos de 4 MB.",
    speechUnsupported: "El reconocimiento de voz no es compatible con este navegador.",
    copied: "¡Copiado!",
    sharedChat: "Chat compartido",
    startYourOwnChat: "Iniciar tu propio chat",
    emptyChat: "Aún no hay conversaciones. ¡Inicia un nuevo chat!",
    language: "Idioma",
    suggestions: [
        "¿Qué puedes hacer?",
        "Cuéntame un dato curioso",
        "Explica cómo funciona la IA",
        "Escribe un haiku sobre el océano",
    ],
};

const fr: Dict = {
    appTitle: "React + Gemini Chatbot",
    placeholder: "Écrivez votre message ici...",
    generating: "Génération de la réponse... (cliquez sur arrêter pour annuler)",
    messageLabel: "Message",
    stop: "Arrêter",
    attachmentPreview: "Aperçu de la pièce jointe",
    removeAttachment: "Supprimer la pièce jointe",
    attachedImage: "Image jointe",
    editMessageLabel: "Modifier le message",
    askAnything: "Demandez-moi n'importe quoi !",
    poweredBy: "Propulsé par Google {model}",
    send: "Envoyer",
    sendMessage: "Envoyer le message",
    stopGenerating: "Arrêter la génération",
    attachImage: "Joindre une image",
    voiceInput: "Entrée vocale",
    stopVoiceInput: "Arrêter l'entrée vocale",
    editMessage: "Modifier le message",
    saveEdit: "Enregistrer",
    cancelEdit: "Annuler",
    copyResponse: "Copier la réponse",
    readAloud: "Lire à voix haute",
    stopReading: "Arrêter la lecture",
    clearConversation: "Effacer la conversation",
    newChat: "Nouveau chat",
    deleteChat: "Supprimer le chat",
    exportConversation: "Exporter la conversation",
    shareConversation: "Partager la conversation",
    toggleDarkMode: "Activer le mode sombre",
    toggleSidebar: "Afficher/masquer le panneau",
    errorMessage:
        "Désolé, une erreur s'est produite lors de la génération de la réponse. Réessayez.",
    imageTooLarge: "Image trop volumineuse. Utilisez une image de moins de 4 Mo.",
    speechUnsupported: "La reconnaissance vocale n'est pas prise en charge par ce navigateur.",
    copied: "Copié !",
    sharedChat: "Chat partagé",
    startYourOwnChat: "Démarrer votre propre chat",
    emptyChat: "Aucune conversation. Démarrez un nouveau chat !",
    language: "Langue",
    suggestions: [
        "Que pouvez-vous faire ?",
        "Raconte-moi un fait amusant",
        "Explique comment fonctionne l'IA",
        "Écris un haïku sur l'océan",
    ],
};

const de: Dict = {
    appTitle: "React + Gemini Chatbot",
    placeholder: "Schreib deine Nachricht hier...",
    generating: "Antwort wird generiert... (zum Abbrechen auf Stopp klicken)",
    messageLabel: "Nachricht",
    stop: "Stopp",
    attachmentPreview: "Anhänge-Vorschau",
    removeAttachment: "Anhang entfernen",
    attachedImage: "Angehängtes Bild",
    editMessageLabel: "Nachricht bearbeiten",
    askAnything: "Frag mich irgendetwas!",
    poweredBy: "Bereitgestellt von Google {model}",
    send: "Senden",
    sendMessage: "Nachricht senden",
    stopGenerating: "Generierung stoppen",
    attachImage: "Bild anhängen",
    voiceInput: "Spracheingabe",
    stopVoiceInput: "Spracheingabe stoppen",
    editMessage: "Nachricht bearbeiten",
    saveEdit: "Bearbeitung speichern",
    cancelEdit: "Abbrechen",
    copyResponse: "Antwort kopieren",
    readAloud: "Vorlesen",
    stopReading: "Vorlesen stoppen",
    clearConversation: "Unterhaltung löschen",
    newChat: "Neuer Chat",
    deleteChat: "Chat löschen",
    exportConversation: "Unterhaltung exportieren",
    shareConversation: "Unterhaltung teilen",
    toggleDarkMode: "Dunkelmodus umschalten",
    toggleSidebar: "Seitenleiste ein-/ausblenden",
    errorMessage:
        "Entschuldigung, beim Generieren der Antwort ist ein Fehler aufgetreten. Bitte versuche es erneut.",
    imageTooLarge: "Das Bild ist zu groß. Verwende ein Bild unter 4 MB.",
    speechUnsupported: "Spracherkennung wird von diesem Browser nicht unterstützt.",
    copied: "Kopiert!",
    sharedChat: "Geteilter Chat",
    startYourOwnChat: "Eigenen Chat starten",
    emptyChat: "Noch keine Unterhaltungen. Starte einen neuen Chat!",
    language: "Sprache",
    suggestions: [
        "Was kannst du tun?",
        "Erzähl mir einen Fun Fact",
        "Erkläre, wie KI funktioniert",
        "Schreib ein Haiku über den Ozean",
    ],
};

const translations: Record<Lang, Dict> = { en, es, fr, de };

type I18nValue = {
    lang: Lang;
    setLang: (l: Lang) => void;
    /** Translate a key, with optional `{var}` interpolation. */
    t: <K extends keyof Dict>(key: K, params?: Record<string, string | number>) => Dict[K];
};

const I18nContext = createContext<I18nValue | null>(null);

function getInitialLang(): Lang {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored === "en" || stored === "es" || stored === "fr" || stored === "de") {
        return stored;
    }
    const nav = navigator.language?.slice(0, 2).toLowerCase();
    return (LANGS as string[]).includes(nav ?? "") ? (nav as Lang) : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
    const [lang, setLangState] = useState<Lang>(getInitialLang);

    useEffect(() => {
        localStorage.setItem(LANG_KEY, lang);
    }, [lang]);

    const setLang = (l: Lang) => setLangState(l);

    const t = <K extends keyof Dict>(key: K, params?: Record<string, string | number>): Dict[K] => {
        const value = translations[lang][key] ?? translations.en[key];
        if (params) {
            if (typeof value !== "string") {
                throw new Error(`Cannot interpolate params into non-string key "${key}"`);
            }
            let out: string = value;
            for (const [k, v] of Object.entries(params)) {
                out = out.replaceAll(`{${k}}`, String(v));
            }
            return out as Dict[K];
        }
        return value;
    };

    return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

// Context modules intentionally export both a component and a hook.
// eslint-disable-next-line react-refresh/only-export-components
export function useI18n(): I18nValue {
    const ctx = useContext(I18nContext);
    if (!ctx) throw new Error("useI18n must be used within <I18nProvider>");
    return ctx;
}
