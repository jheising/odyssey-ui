import React, { useMemo } from "react";
import { computed, type ReadonlySignal } from "@preact/signals-core";
import { Container, withOpacity, type ContainerProperties } from "@react-three/uikit";
import { METER } from "odyssey-ui-core";
import { ColorVariant } from "../Theme";
import { useTheme } from "../hooks/useTheme";
import { HatchPattern } from "./HatchPattern";

const UNLIT_OPACITY = 0.2;
const UNKNOWN_HATCH_OPACITY = 0.6;

/**
 * A row of segments lit from the left, as wide as it is given. With `lit`
 * left out the reading is not known: every segment is unlit under stripes.
 */
export const Segments = ({
    colorVariant,
    count = METER.segments,
    lit,
    ...props
}: ContainerProperties & {
    colorVariant?: ColorVariant;
    count?: number;
    /** How many segments are lit. A signal animates without re-rendering React. */
    lit?: number | ReadonlySignal<number>;
}) => {
    const theme = useTheme({ colorVariant });
    const scale = theme.settings.scale;

    const colors = useMemo(() => {
        const unlit = withOpacity(theme.color, UNLIT_OPACITY);
        return Array.from({ length: count }, (_, index) => computed(() => (index < (typeof lit === "object" ? lit.value : (lit ?? 0)) ? theme.color : unlit.value)));
    }, [theme.color, count, lit]);

    return (
        <Container positionType="relative" flexDirection="row" alignItems="stretch" gap={scale} height={scale * 6} {...props}>
            {colors.map((color, index) => (
                <Container key={index} flexGrow={1} flexBasis={0} minWidth={scale * 2} backgroundColor={color} />
            ))}
            {lit === undefined && <HatchPattern colorVariant={colorVariant} alpha={UNKNOWN_HATCH_OPACITY} />}
        </Container>
    );
};
