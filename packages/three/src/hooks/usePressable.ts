import { useCallback, useContext, useMemo, useRef } from "react";
import { signal, type ReadonlySignal } from "@preact/signals-core";
import { useFrame } from "@react-three/fiber";
import type { Object3D } from "three";
import { ThemeContext } from "../Theme";
import { giveFeedback, type PressEvent } from "../feedback";
import { fingertipGap, fingertipIsFree, fingertipSince, isOverElement, sawFingertip, sightingMark, spendFingertip, TOUCH_REACH, TOUCH_RELEASE } from "../fingertip";
import { fingertipLanded } from "../outsidePress";
import { ScrollContext } from "../primitives/ScrollContext";
import type { SoundName } from "../sound";
import { useSound } from "./useSound";

/** Pixels a control floats toward the viewer while pointed at. */
const HOVER_LIFT = 10;
const PRESSED_ALPHA = 0.45;
/** Inside a scroll area, a press that scrolled it further than this many pixels was a drag, not a press. */
const SCROLL_SLOP = 4;

/** A fingertip that left a control it was touching and is seen nowhere for this long was pulled away. */
const TOUCH_GONE_MS = 150;

const pointerOf = (event: PressEvent | undefined) => event?.pointerId ?? -1;

/**
 * Press handling and feedback shared by every control you can point at: it
 * lifts toward the viewer on hover and dims while held, standing in for React
 * Native's `TouchableOpacity`. Hover and press also go to the theme's
 * `feedback`: a controller vibration and a hook for sounds. A completed press,
 * the click, makes the click sound.
 *
 * Spread `props` on the control's outer uikit element. Apply `alpha` to the
 * control's own shapes and label colours rather than to uikit's `opacity`:
 * `opacity` is inherited by replacement, so setting it on a control would cut
 * it off from a blink or fade applied by an ancestor.
 */
export function usePressable(options: {
    disabled?: boolean;
    onPress?: () => void;
    /** The sound of a click on the control. `false` for none. Defaults to the beep. */
    sound?: SoundName | false;
}): {
    alpha: ReadonlySignal<number>;
    props: {
        transformTranslateZ: ReadonlySignal<number>;
        cursor: string | undefined;
        onHoverChange: (hovered: boolean) => void;
        onActiveChange: (active: boolean) => void;
        onPointerEnter: (event?: PressEvent) => void;
        onPointerDown: (event?: PressEvent) => void;
        onPointerMove: (event?: PressEvent) => void;
        onPointerLeave: (event?: PressEvent) => void;
        onPointerUp: (event?: PressEvent) => void;
    };
} {
    const feedback = useContext(ThemeContext)?.feedback;
    const scroll = useContext(ScrollContext);
    const play = useSound();
    // `pressedBy` is the ray or mouse pointer that went down on the control. In
    // VR several pointers are live at once (each hand has a ray and a fingertip),
    // and one of them wandering off must not cancel another's press.
    //
    // `touchedBy` is the fingertip that has reached the control; pulling it back
    // is the press (see `fingertip.ts`). The control does not lift toward a
    // fingertip: a surface that moves under a finger closing on it would be
    // reached and left over and over.
    const interaction = useRef({
        hovered: false,
        active: false,
        pressedBy: undefined as number | undefined,
        touchedBy: undefined as number | undefined,
        /** The control's own element, as the fingertip's events gave it. */
        element: undefined as Object3D | undefined,
        /** Set when the touching fingertip left the control: a sighting mark and the time. */
        left: undefined as { mark: number; at: number } | undefined,
        scrollAtPress: 0,
        /** Fingertips over the control. */
        fingertips: new Set<number>()
    });
    const lift = useMemo(() => signal(0), []);
    const alpha = useMemo(() => signal(1), []);
    const latest = useRef(options);
    latest.current = options;

    // Ease toward the hover/press targets by writing signals, so pointing at a
    // control never re-renders React.
    useFrame((_, delta) => {
        settleDeparture();
        const { hovered, active, pressedBy, touchedBy, fingertips } = interaction.current;
        const enabled = !latest.current.disabled;
        const held = touchedBy !== undefined || (active && pressedBy !== undefined);
        const targetLift = enabled && hovered && !active && fingertips.size === 0 ? HOVER_LIFT : 0;
        const targetAlpha = enabled && held ? PRESSED_ALPHA : 1;
        const k = 1 - Math.exp(-delta * 18);

        if (Math.abs(targetLift - lift.value) > 0.01) {
            lift.value += (targetLift - lift.value) * k;
        } else if (lift.value !== targetLift) {
            lift.value = targetLift;
        }
        if (Math.abs(targetAlpha - alpha.value) > 0.005) {
            alpha.value += (targetAlpha - alpha.value) * k;
        } else if (alpha.value !== targetAlpha) {
            alpha.value = targetAlpha;
        }
    });

    const pressUnlessDragged = useCallback(() => {
        const dragged = scroll !== undefined && Math.abs(scroll.getScrollY() - interaction.current.scrollAtPress) > SCROLL_SLOP;
        if (!dragged && !latest.current.disabled) {
            // A click is heard whether or not anything listens for it.
            const { sound } = latest.current;
            if (sound !== false) {
                play(sound ?? "beep");
            }
            latest.current.onPress?.();
        }
    }, [scroll, play]);

    // The touching fingertip left the control. Where it turns up next says why:
    // off to the side, it slid away and the press is given up. Still in line
    // with the control, it went on through to whatever is behind (a floating
    // list has the panel a finger's push away), and seen nowhere at all, it was
    // pulled away faster than the frames could follow. Both of those are presses.
    const settleDeparture = useCallback(() => {
        const state = interaction.current;
        if (state.touchedBy === undefined || state.left === undefined) {
            return;
        }
        const seen = fingertipSince(state.touchedBy, state.left.mark);
        if (seen === undefined && performance.now() - state.left.at < TOUCH_GONE_MS) {
            return;
        }
        const slidAway = seen !== undefined && !(state.element && isOverElement(state.element, seen));
        state.touchedBy = undefined;
        state.left = undefined;
        if (!slidAway) {
            pressUnlessDragged();
        }
    }, [pressUnlessDragged]);

    const handlers = useMemo(
        () => ({
            onHoverChange: (hovered: boolean) => {
                interaction.current.hovered = hovered;
            },
            onActiveChange: (active: boolean) => {
                interaction.current.active = active;
            },
            onPointerEnter: (event?: PressEvent) => {
                const gap = fingertipGap(event);
                if (gap !== undefined) {
                    interaction.current.fingertips.add(pointerOf(event));
                    fingertipIsFree(pointerOf(event), gap > TOUCH_RELEASE);
                }
                if (!latest.current.disabled) {
                    giveFeedback(feedback?.current, "hover", event);
                }
            },
            // A press is down then up on the control, however long it is held. The
            // pointer library's own `onClick` drops anything held past 300 ms, which
            // is too strict for a deliberate trigger pull in VR.
            onPointerDown: (event?: PressEvent) => {
                if (latest.current.disabled || fingertipGap(event) !== undefined) {
                    return;
                }
                interaction.current.pressedBy = pointerOf(event);
                interaction.current.scrollAtPress = scroll?.getScrollY() ?? 0;
                giveFeedback(feedback?.current, "press", event);
            },
            // A fingertip: reaching the control, then pulling back, is the press.
            onPointerMove: (event?: PressEvent) => {
                const gap = fingertipGap(event);
                if (gap === undefined) {
                    return;
                }
                const state = interaction.current;
                const id = pointerOf(event);
                if (event?.pointerPosition) {
                    sawFingertip(id, event.pointerPosition);
                }
                const free = fingertipIsFree(id, gap > TOUCH_RELEASE);
                if (state.touchedBy === id) {
                    state.left = undefined;
                    if (gap > TOUCH_RELEASE) {
                        state.touchedBy = undefined;
                        pressUnlessDragged();
                    }
                } else if (free && gap <= TOUCH_REACH && state.touchedBy === undefined && !latest.current.disabled) {
                    spendFingertip(id);
                    state.touchedBy = id;
                    state.left = undefined;
                    state.element = event?.currentObject ?? undefined;
                    state.scrollAtPress = scroll?.getScrollY() ?? 0;
                    giveFeedback(feedback?.current, "press", event);
                    fingertipLanded(event?.currentObject, event?.pointerPosition);
                }
            },
            onPointerLeave: (event?: PressEvent) => {
                const state = interaction.current;
                const id = pointerOf(event);
                state.fingertips.delete(id);
                // A ray or the mouse sliding off the control gives the press up.
                if (state.pressedBy === id) {
                    state.pressedBy = undefined;
                }
                // A fingertip may have gone on through instead: see `settleDeparture`.
                if (state.touchedBy === id) {
                    state.left = { mark: sightingMark(), at: performance.now() };
                }
            },
            onPointerUp: (event?: PressEvent) => {
                if (interaction.current.pressedBy !== pointerOf(event)) {
                    return;
                }
                interaction.current.pressedBy = undefined;
                pressUnlessDragged();
            }
        }),
        [feedback, scroll, pressUnlessDragged]
    );

    return {
        alpha,
        props: { transformTranslateZ: lift, cursor: options.disabled ? undefined : "pointer", ...handlers }
    };
}
