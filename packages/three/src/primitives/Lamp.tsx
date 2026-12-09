import React, { useMemo } from "react";
import { computed, type ReadonlySignal, type Signal } from "@preact/signals-core";
import { Container, withOpacity, type ContainerProperties } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { useTheme } from "../hooks/useTheme";
import { useBeat } from "../hooks/useBeat";

export type LampState = "on" | "off" | "beat";

const OFF_OPACITY = 0.5;

/**
 * A small square status light. `on` is lit, `off` is an empty outline, and
 * `beat` is lit and beating, for something waiting or needing attention.
 */
export const Lamp = ({
    colorVariant,
    state = "on",
    size,
    alpha,
    ...props
}: ContainerProperties & {
    colorVariant?: ColorVariant;
    state?: LampState;
    /** Side length in pixels. Defaults to the text size, so it sits level with a line of labels. */
    size?: number;
    /** Dims the lamp with the control it belongs to. A signal animates without re-rendering React. */
    alpha?: number | ReadonlySignal<number>;
}) => {
    const theme = useTheme({ colorVariant });
    const beat = useBeat(state === "beat");
    const side = size ?? theme.fontSize;

    const color = useMemo(() => {
        const base = state === "off" ? OFF_OPACITY : 1;
        const opacity = computed(() => base * (state === "beat" ? beat.value : 1) * (typeof alpha === "object" ? alpha.value : (alpha ?? 1)));
        return withOpacity(theme.color, opacity as Signal<number>);
    }, [theme.color, state, alpha, beat]);

    return <Container flexShrink={0} width={side} height={side} borderWidth={theme.borderWidth} borderColor={color} backgroundColor={state === "off" ? undefined : color} {...props} />;
};
