import React, { useMemo, useRef } from "react";
import { signal } from "@preact/signals-core";
import { useFrame } from "@react-three/fiber";
import { withOpacity } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { Text } from "../primitives/Text";
import { Chip } from "../primitives/Chip";
import { useTheme } from "../hooks/useTheme";

export interface ButtonProps {
    title?: string;
    colorVariant?: ColorVariant;
    outlined?: boolean;
    disabled?: boolean;
    onPress?: () => void;
}

/** Pixels the button floats toward the viewer while pointed at. */
const HOVER_LIFT = 10;
const PRESSED_ALPHA = 0.45;

export const Button = (props: ButtonProps) => {
    const theme = useTheme({ colorVariant: props.colorVariant });
    const interaction = useRef({ hovered: false, active: false, pressed: false });
    const lift = useMemo(() => signal(0), []);
    const alpha = useMemo(() => signal(1), []);

    // The press dim goes into the label's colour rather than uikit's `opacity`.
    // `opacity` is inherited by replacement, so setting it here would cut the
    // button off from a blink or fade applied by an ancestor.
    const labelColor = props.outlined ? theme.color : theme.backgroundColor;
    const dimmedLabelColor = useMemo(() => withOpacity(labelColor, alpha), [labelColor, alpha]);

    // Ease toward the hover/press targets by writing signals, so pointing at a
    // button never re-renders React.
    useFrame((_, delta) => {
        const { hovered, active } = interaction.current;
        const enabled = !props.disabled;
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

    return (
        <Chip
            colorVariant={props.colorVariant}
            outlined={props.outlined}
            disabled={props.disabled}
            alpha={alpha}
            transformTranslateZ={lift}
            minHeight={theme.controlMinHeight}
            justifyContent="center"
            cursor={props.disabled ? undefined : "pointer"}
            onHoverChange={hovered => (interaction.current.hovered = hovered)}
            onActiveChange={active => (interaction.current.active = active)}
            // A press is down then up on the button, however long it is held. The
            // pointer library's own `onClick` drops anything held past 300 ms, which
            // is too strict for a deliberate trigger pull or finger poke in VR.
            onPointerDown={() => (interaction.current.pressed = true)}
            onPointerLeave={() => (interaction.current.pressed = false)}
            onPointerUp={() => {
                const wasPressed = interaction.current.pressed;
                interaction.current.pressed = false;
                if (wasPressed && !props.disabled) {
                    props.onPress?.();
                }
            }}>
            {props.title && (
                <Text color={dimmedLabelColor} fontSize={theme.valueFontSize}>
                    {props.title}
                </Text>
            )}
        </Chip>
    );
};
