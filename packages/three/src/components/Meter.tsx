import React, { useEffect, useMemo } from "react";
import { computed } from "@preact/signals-core";
import { Container, withOpacity, type ContainerProperties } from "@react-three/uikit";
import { easeInOut, METER, meterSegments } from "odyssey-ui-core";
import type { DisplayValue } from "odyssey-ui-core";
import { ColorVariant } from "../Theme";
import { AnimatedString } from "../primitives/AnimatedString";
import { Field } from "../primitives/Field";
import { Segments } from "../primitives/Segments";
import { Text } from "../primitives/Text";
import { useTheme } from "../hooks/useTheme";
import { useTween } from "../hooks/useTween";

const UNKNOWN_OPACITY = 0.5;

export interface MeterProps extends Omit<ContainerProperties, "direction"> {
    label?: string;
    /** From 0 (empty) to 1 (full). Leave out, or pass null, when it is not known. */
    level?: number | null;
    /** The figure beside the segments. Defaults to the level as a percentage. */
    value?: DisplayValue;
    colorVariant?: ColorVariant;
}

/**
 * How full something is: a `Field` holding a row of `Segments` lit that far
 * and the figure, which counts like a `Value`. With no level it shows stripes
 * and dashes.
 */
export const Meter = ({ label, level, value, colorVariant, ...props }: MeterProps) => {
    const theme = useTheme({ colorVariant });
    const scale = theme.settings.scale;
    const target = meterSegments(level);
    const known = target !== undefined;

    // The lit segments run to each new level rather than jumping.
    const [position, start] = useTween(0);
    useEffect(() => {
        start([{ to: target ?? 0, durationMs: METER.moveMs, easing: easeInOut }]);
    }, [target]);
    const lit = useMemo(() => computed(() => Math.round(position.value)), [position]);

    const unknownColor = useMemo(() => withOpacity(theme.color, UNKNOWN_OPACITY), [theme.color]);
    const figure = value ?? (known ? { number: Math.round((level as number) * 100), suffix: "%" } : undefined);

    return (
        <Field label={label} colorVariant={colorVariant} {...props}>
            <Container flexDirection="row" flexGrow={1} alignItems="center" gap={scale * 4}>
                <Segments colorVariant={colorVariant} lit={known ? lit : undefined} flexGrow={1} flexShrink={1} flexBasis={0} />
                {known ? (
                    figure !== undefined && <AnimatedString value={figure} fontSize={theme.valueFontSize} colorVariant={colorVariant} />
                ) : (
                    <Text color={unknownColor} fontSize={theme.valueFontSize}>
                        --
                    </Text>
                )}
            </Container>
        </Field>
    );
};
