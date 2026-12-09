import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { computed, signal, type ReadonlySignal } from "@preact/signals-core";
import { Container, type ContainerProperties, type VanillaContainer } from "@react-three/uikit";
import { blinkDurationMs, blinkOpacityAt, blinkOutDurationMs, blinkOutOpacityAt, randomBlinkDelay } from "odyssey-ui-core";
import { usePanelFrame } from "../hooks/usePanelFrame";
import { useSound } from "../hooks/useSound";
import type { SoundName } from "../sound";
import { PanelContext } from "./Panel";

type Phase = "idle" | "entering" | "exiting";

/** What a blink tells the blinks nested inside it. */
interface EnclosingBlink {
    /** Its opacity, so nested blinks multiply instead of replacing each other. */
    opacity: ReadonlySignal<number>;
    /** Whether it, or a blink around it, is still blinking on. */
    arriving: () => boolean;
}

const BlinkContext = createContext<EnclosingBlink | undefined>(undefined);

/**
 * Blinks its children on: a wait, then a few fast flickers. With no
 * `animationDelay` the wait is random, so a panel full of these powers up out
 * of step. Same props and timings as the React Native `BlinkAnimation`.
 *
 * `visible` is new here: setting it to false plays the blink backwards and
 * only then removes the children, so content can leave the way it arrived.
 *
 * A control appearing makes a sound, so the blink does, as its first flicker
 * shows. There are three exceptions. What a panel opens with is silent; the
 * panel's own sound covers it. So is anything out of view, such as a row
 * scrolled out of its list. And a blink inside one that is still blinking on
 * leaves the sound to the outer one, since the two arrive as one thing.
 */
export const BlinkAnimation = ({
    disabled,
    animationDelay,
    visible = true,
    sound,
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
    /** The sound the children make as they appear. `false` for none. */
    sound?: SoundName | false;
    onAnimationFinished?: () => void;
    onExited?: () => void;
}) => {
    // uikit's `opacity` is inherited by everything below that does not set its own,
    // so one signal on the wrapper fades text, borders and chip shapes together.
    const opacity = useMemo(() => signal(0), []);
    // That inheritance replaces rather than multiplies: a blink nested in another
    // would ignore the outer one and stay lit while it blinks out. So each blink
    // folds its parent's opacity into its own.
    const enclosing = useContext(BlinkContext);
    const combinedOpacity = useMemo(() => (enclosing ? computed(() => enclosing.opacity.value * opacity.value) : opacity), [enclosing, opacity]);
    const [mounted, setMounted] = useState(visible);
    // `audible` is whether this run may make its sound: decided when it starts, by whether its panel has loaded.
    const run = useRef({ phase: "idle" as Phase, elapsedMs: 0, delayMs: 0, sounded: false, audible: false });
    const blink = useMemo<EnclosingBlink>(
        () => ({ opacity: combinedOpacity, arriving: () => run.current.phase === "entering" || (enclosing?.arriving() ?? false) }),
        [combinedOpacity, enclosing]
    );
    const panel = useContext(PanelContext);
    const element = useRef<VanillaContainer>(null);
    const play = useSound();
    const callbacks = useRef({ sound, onAnimationFinished, onExited });
    callbacks.current = { sound, onAnimationFinished, onExited };

    useEffect(() => {
        if (visible) {
            setMounted(true);
            opacity.value = 0;
            run.current = disabled
                ? { phase: "idle", elapsedMs: 0, delayMs: 0, sounded: false, audible: false }
                : // Outside a panel there is no first load to be part of.
                  { phase: "entering", elapsedMs: 0, delayMs: animationDelay ?? randomBlinkDelay(), sounded: false, audible: panel ? panel.loaded.current : true };
        } else if (opacity.peek() > 0 || run.current.phase === "entering") {
            run.current = { phase: "exiting", elapsedMs: 0, delayMs: 0, sounded: false, audible: false };
        } else {
            run.current.phase = "idle";
            setMounted(false);
        }
        // Restarts on `visible` and `disabled` only, like the React Native version;
        // a changed delay applies to the next run.
    }, [visible, disabled]);

    // Waits while the panel around it is switching on.
    usePanelFrame((_, delta) => {
        const state = run.current;
        if (state.phase === "idle") {
            return;
        }
        state.elapsedMs += delta * 1000;

        if (state.phase === "entering") {
            // The wait is over and the first flicker is about to show. Whether the children
            // are in view is known once they are laid out, a frame or two after they are added.
            if (!state.sounded && state.elapsedMs >= state.delayMs && element.current?.size.peek()) {
                state.sounded = true;
                const { sound } = callbacks.current;
                // In view means shown, not scrolled out of a list, and not inside a blink that is dark.
                const inView = element.current.isVisible.peek() && (enclosing?.opacity.peek() ?? 1) > 0;
                if (state.audible && sound !== false && inView && !enclosing?.arriving()) {
                    play(sound ?? "blip");
                }
            }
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
        <Container ref={element} flexDirection="column" opacity={combinedOpacity} {...props}>
            <BlinkContext.Provider value={blink}>{children}</BlinkContext.Provider>
        </Container>
    );
};
