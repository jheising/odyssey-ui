import { useEffect, useRef } from "react";

export function useInterval(callback: () => void, ms: number, enabled: boolean = true) {
    const stored = useRef({ cb: callback });

    useEffect(() => {
        stored.current = {
            cb: callback
        };
    }, [
        callback
    ]);

    useEffect(() => {
        if (!enabled) {
            return;
        }

        const timer = setInterval(() => {
            stored.current.cb();
        }, ms);

        // Runs when the interval is disabled, its period changes, or the component unmounts.
        return () => clearInterval(timer);
    }, [enabled, ms]);
}
