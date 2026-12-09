import { useMemo, useRef } from "react";
import { signal, type ReadonlySignal } from "@preact/signals-core";
import { useFrame } from "@react-three/fiber";

/** Pixels a control floats toward the viewer while pointed at. */
const HOVER_LIFT = 10;
const PRESSED_ALPHA = 0.45;

/**
 * Press handling and feedback shared by every control you can point at: it
 * lifts toward the viewer on hover and dims while held, standing in for React
 * Native's `TouchableOpacity`.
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
        onPointerDown: () => void;
        onPointerLeave: () => void;
        onPointerUp: () => void;
    };
} {
    const interaction = useRef({ hovered: false, active: false, pressed: false });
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
            // A press is down then up on the control, however long it is held. The
            // pointer library's own `onClick` drops anything held past 300 ms, which
            // is too strict for a deliberate trigger pull or finger poke in VR.
            onPointerDown: () => {
                interaction.current.pressed = true;
            },
            onPointerLeave: () => {
                interaction.current.pressed = false;
            },
            onPointerUp: () => {
                const wasPressed = interaction.current.pressed;
                interaction.current.pressed = false;
                if (wasPressed && !latest.current.disabled) {
                    latest.current.onPress?.();
                }
            }
        }),
        []
    );

    return {
        alpha,
        props: { transformTranslateZ: lift, cursor: options.disabled ? undefined : "pointer", ...handlers }
    };
}
