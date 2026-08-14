import { useRef, useEffect } from "react";

function useChatScroll<T>(dep: T, isLoading: boolean): React.RefObject<HTMLDivElement | null> {
    const ref = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        // Only auto-scroll when the user is already near the bottom, so they
        // aren't yanked down while reading earlier messages.
        const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
        if (isNearBottom) {
            el.scrollTop = el.scrollHeight;
        }
    }, [dep, isLoading]);

    return ref;
}

export default useChatScroll;
