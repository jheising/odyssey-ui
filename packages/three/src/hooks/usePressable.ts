import { useContext, useMemo, useRef } from "react";
import { signal, type ReadonlySignal } from "@preact/signals-core";
import { useFrame } from "@react-three/fiber";
import { ThemeContext } from "../Theme";
import { giveFeedback, type PressEvent } from "../feedback";
import { ScrollContext } from "../primitives/ScrollContext";

/** Pixels a control floats toward the viewer while pointed at. */
const HOVER_LIFT = 10;
const PRESSED_ALPHA = 0.45;
/** Inside a scroll area, a press that scrolled it further than this many pixels was a drag, not a press. */
const SCROLL_SLOP = 4;

const pointerOf = (event: PressEvent | undefined) => event?.pointerId ?? -1;

/**
 * Press handling and feedback shared by every control you can point at: it
 * lifts toward the viewer on hover and dims while held, standing in for React
 * Native's `TouchableOpacity`. Hover and press also go to the theme's
 * `feedback`: a controller vibration and a hook for sounds.
 *
 * Spread `props` on the control's outer uikit element. Apply `alpha` to the
 * control's own shapes and label colours rather than to uikit's `opacity`:
 * `opacity` is inherited by replacement, so setting it on a control would cut
 * it off from a blink or fade applied by an ancestor.
 */
export function usePressable(options: { disabled?: boolean; onPress?: () => void }): {
    alpha: ReadonlySignal<number>;
    props: {
        transformTranslateZ: ReadonlySignal<number>;
        cursor: string | undefined;
        onHoverChange: (hovered: boolean) => void;
        onActiveChange: (active: boolean) => void;
        onPointerEnter: (event?: PressEvent) => void;
        onPointerDown: (event?: PressEvent) => void;
        onPointerLeave: (event?: PressEvent) => void;
        onPointerUp: (event?: PressEvent) => void;
    };
} {
    const feedback = useContext(ThemeContext)?.feedback;
    const scroll = useContext(ScrollContext);
    // `pressedBy` is the pointer that went down on the control. In VR several
    // pointers are live at once (each hand has a ray and a fingertip), and one
    // of them wandering off must not cancel another's press.
    const interaction = useRef<{ hovered: boolean; active: boolean; pressedBy: number | undefined; scrollAtPress: number }>({ hovered: false, active: false, pressedBy: undefined, scrollAtPress: 0 });
    const lift = useMemo(() => signal(0), []);
    const alpha = useMemo(() => signal(1), []);
    const latest = useRef(options);
    latest.current = options;

    // Ease toward the hover/press targets by writing signals, so pointing at a
    // control never re-renders React.
    useFrame((_, delta) => {
        const { hovered, active } = interaction.current;
        const enabled = !latest.current.disabled;
        const targetLift = enabled && hovered && !active ? HOVER_LIFT : 0;
        const targetAlpha = enabled && active ? PRESSED_ALPHA : 1;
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

    const handlers = useMemo(
        () => ({
            onHoverChange: (hovered: boolean) => {
                interaction.current.hovered = hovered;
            },
            onActiveChange: (active: boolean) => {
                interaction.current.active = active;
            },
            onPointerEnter: (event?: PressEvent) => {
                if (!latest.current.disabled) {
                    giveFeedback(feedback?.current, "hover", event);
                }
            },
            // A press is down then up on the control, however long it is held. The
            // pointer library's own `onClick` drops anything held past 300 ms, which
            // is too strict for a deliberate trigger pull or finger poke in VR.
            onPointerDown: (event?: PressEvent) => {
                if (latest.current.disabled) {
                    return;
                }
                interaction.current.pressedBy = pointerOf(event);
                interaction.current.scrollAtPress = scroll?.getScrollY() ?? 0;
                giveFeedback(feedback?.current, "press", event);
            },
            onPointerLeave: (event?: PressEvent) => {
                if (interaction.current.pressedBy === pointerOf(event)) {
                    interaction.current.pressedBy = undefined;
                }
            },
            onPointerUp: (event?: PressEvent) => {
                if (interaction.current.pressedBy !== pointerOf(event)) {
                    return;
                }
                interaction.current.pressedBy = undefined;
                const dragged = scroll !== undefined && Math.abs(scroll.getScrollY() - interaction.current.scrollAtPress) > SCROLL_SLOP;
                if (!dragged && !latest.current.disabled) {
                    latest.current.onPress?.();
                }
            }
        }),
        [feedback, scroll]
    );

    return {
        alpha,
        props: { transformTranslateZ: lift, cursor: options.disabled ? undefined : "pointer", ...handlers }
    };
}
