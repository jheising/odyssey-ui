import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { computed, signal, type ReadonlySignal } from "@preact/signals-core";
import { useFrame } from "@react-three/fiber";
import { Container, type ContainerProperties } from "@react-three/uikit";
import { blinkDurationMs, blinkOpacityAt, blinkOutDurationMs, blinkOutOpacityAt, randomBlinkDelay } from "odyssey-ui-core";

type Phase = "idle" | "entering" | "exiting";

/** The opacity of the nearest enclosing blink, so nested blinks multiply instead of replacing each other. */
const BlinkContext = createContext<ReadonlySignal<number> | undefined>(undefined);

/**
 * Blinks its children on: a wait, then a few fast flickers. With no
 * `animationDelay` the wait is random, so a panel full of these powers up out
 * of step. Same props and timings as the React Native `BlinkAnimation`.
 *
 * `visible` is new here: setting it to false plays the blink backwards and
 * only then removes the children, so content can leave the way it arrived.
 */
export const BlinkAnimation = ({
    disabled,
    animationDelay,
    visible = true,
    onAnimationFinished,
    onExited,
    children,
    ...props
}: ContainerProperties & {
    /** Keeps the children invisible and plays nothing, as in the React Native version. */
    disabled?: boolean;
    /** Milliseconds to wait before blinking on. Random between 0 and 1500 when omitted. */
    animationDelay?: number;
    visible?: boolean;
    onAnimationFinished?: () => void;
    onExited?: () => void;
}) => {
    // uikit's `opacity` is inherited by everything below that does not set its own,
    // so one signal on the wrapper fades text, borders and chip shapes together.
    const opacity = useMemo(() => signal(0), []);
    // That inheritance replaces rather than multiplies: a blink nested in another
    // would ignore the outer one and stay lit while it blinks out. So each blink
    // folds its parent's opacity into its own.
    const parentOpacity = useContext(BlinkContext);
    const combinedOpacity = useMemo(() => (parentOpacity ? computed(() => parentOpacity.value * opacity.value) : opacity), [parentOpacity, opacity]);
    const [mounted, setMounted] = useState(visible);
    const run = useRef({ phase: "idle" as Phase, elapsedMs: 0, delayMs: 0 });
    const callbacks = useRef({ onAnimationFinished, onExited });
    callbacks.current = { onAnimationFinished, onExited };

    useEffect(() => {
        if (visible) {
            setMounted(true);
            opacity.value = 0;
            run.current = disabled ? { phase: "idle", elapsedMs: 0, delayMs: 0 } : { phase: "entering", elapsedMs: 0, delayMs: animationDelay ?? randomBlinkDelay() };
        } else if (opacity.peek() > 0 || run.current.phase === "entering") {
            run.current = { phase: "exiting", elapsedMs: 0, delayMs: 0 };
        } else {
            run.current.phase = "idle";
            setMounted(false);
        }
        // Restarts on `visible` and `disabled` only, like the React Native version;
        // a changed delay applies to the next run.
    }, [visible, disabled]);

    useFrame((_, delta) => {
        const state = run.current;
        if (state.phase === "idle") {
            return;
        }
        state.elapsedMs += delta * 1000;

        if (state.phase === "entering") {
            const finished = state.elapsedMs >= blinkDurationMs(state.delayMs);
            opacity.value = finished ? 1 : blinkOpacityAt(state.elapsedMs, state.delayMs);
            if (finished) {
                state.phase = "idle";
                callbacks.current.onAnimationFinished?.();
            }
            return;
        }

        const finished = state.elapsedMs >= blinkOutDurationMs();
        opacity.value = finished ? 0 : blinkOutOpacityAt(state.elapsedMs);
        if (finished) {
            state.phase = "idle";
            setMounted(false);
            callbacks.current.onExited?.();
        }
    });

    if (!mounted) {
        return null;
    }

    // A column by default, as the React Native version is a View.
    return (
        <Container flexDirection="column" opacity={combinedOpacity} {...props}>
            <BlinkContext.Provider value={combinedOpacity}>{children}</BlinkContext.Provider>
        </Container>
    );
};
