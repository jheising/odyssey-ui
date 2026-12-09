import { useEffect, useMemo, useRef } from "react";
import { signal, type ReadonlySignal } from "@preact/signals-core";
import { countValueAt, createDisplayFormatter, isNumericDisplayValue, numberOf } from "odyssey-ui-core";
import type { DisplayValue } from "odyssey-ui-core";
import { usePanelFrame } from "./usePanelFrame";

/**
 * The text for a display value. Strings pass straight through. Numbers count
 * toward each new value in jumps that slow down as they arrive, starting from
 * zero the first time, exactly as the React Native `AnimatedString` does.
 *
 * The result is a signal: hand it to a `Text` as its child and the count runs
 * without re-rendering React.
 */
export function useAnimatedString(value: DisplayValue | undefined, options: { formatter?: (value: number) => string; animate?: boolean } = {}): ReadonlySignal<string> {
    const text = useMemo(() => signal(""), []);
    const run = useRef<{ from: number; to: number; elapsedMs: number; format: (current: number) => string } | null>(null);
    // The number on screen right now; the next count starts from it.
    const shown = useRef(0);
    const latest = useRef({ value, formatter: options.formatter });
    latest.current = { value, formatter: options.formatter };

    // A numeric value is often a fresh object on every render, so restart on what it contains.
    const numeric = value !== undefined && typeof value !== "string";
    const target = numeric ? numberOf(value) : value;
    const prefix = numeric && isNumericDisplayValue(value) ? value.prefix : undefined;
    const suffix = numeric && isNumericDisplayValue(value) ? value.suffix : undefined;

    useEffect(() => {
        const { value: current, formatter } = latest.current;
        if (current === undefined || typeof current === "string") {
            run.current = null;
            text.value = current ?? "";
            return;
        }

        const to = numberOf(current);
        const format = createDisplayFormatter(current, formatter);
        if (options.animate === false || shown.current === to) {
            run.current = null;
            shown.current = to;
            text.value = format(to);
            return;
        }

        run.current = { from: shown.current, to, elapsedMs: 0, format };
        text.value = format(shown.current);
    }, [target, prefix, suffix, options.animate]);

    // Waits while the panel around it is switching on.
    usePanelFrame((_, delta) => {
        const current = run.current;
        if (!current) {
            return;
        }
        current.elapsedMs += delta * 1000;
        const sample = countValueAt(current.elapsedMs, current.from, current.to);
        shown.current = sample.value;
        text.value = current.format(sample.value);
        if (sample.done) {
            run.current = null;
        }
    });

    return text;
}
