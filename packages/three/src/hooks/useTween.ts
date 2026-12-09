import { useCallback, useMemo, useRef } from "react";
import { signal, type ReadonlySignal } from "@preact/signals-core";
import { sampleTween, type TweenStep } from "odyssey-ui-core";
import { usePanelFrame } from "./usePanelFrame";

/**
 * A number that moves through timed steps. It is a signal, so whatever it
 * drives (a bar's height, an arc's sweep) updates every frame without
 * re-rendering React.
 *
 * Calling `start` while a tween is running replaces it and carries on from the
 * value on screen, the way React Native's `Animated` does.
 */
export function useTween(initial: number): [ReadonlySignal<number>, (steps: TweenStep[]) => void] {
    const value = useMemo(() => signal(initial), []);
    const run = useRef<{ from: number; steps: TweenStep[]; elapsedMs: number } | null>(null);

    // Waits while the panel around it is switching on.
    usePanelFrame((_, delta) => {
        const current = run.current;
        if (!current) {
            return;
        }
        current.elapsedMs += delta * 1000;
        const sample = sampleTween(current.from, current.steps, current.elapsedMs);
        value.value = sample.value;
        if (sample.done) {
            run.current = null;
        }
    });

    const start = useCallback(
        (steps: TweenStep[]) => {
            const from = value.peek();
            // A tween with no duration lands at once rather than a frame later.
            const first = sampleTween(from, steps, 0);
            value.value = first.value;
            run.current = first.done ? null : { from, steps, elapsedMs: 0 };
        },
        [value]
    );

    return [value, start];
}
