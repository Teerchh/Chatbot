import ChatComponent from "./components/ChatComponent";
import { I18nProvider } from "@/i18n";

function App() {
    return (
        <I18nProvider>
            {/* The card is centered by body's flex layout (see index.css); its
                height (calc(100dvh - 5rem)) keeps the page scroll-free. */}
            <div className="max-w-6xl mx-auto rounded-2xl shadow-xl ring-1 ring-black/5 dark:ring-white/10 bg-white/95 backdrop-blur dark:bg-gray-900/95 overflow-hidden">
                <ChatComponent />
            </div>
        </I18nProvider>
    );
}

export default App;
