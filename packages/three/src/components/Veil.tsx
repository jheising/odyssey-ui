import React, { useMemo } from "react";
import type { Signal } from "@preact/signals-core";
import { Container, withOpacity, type ContainerProperties } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { Box } from "../primitives/Box";
import { Chip } from "../primitives/Chip";
import { HatchPattern } from "../primitives/HatchPattern";
import { Text } from "../primitives/Text";
import { useTheme } from "../hooks/useTheme";
import { useBeat } from "../hooks/useBeat";
import { LAYERS } from "../layers";

/** How much of what is underneath stays visible through the veil's page colour. */
const GROUND_OPACITY = 0.6;
const STRIPE_OPACITY = 0.4;

/**
 * Laid over something that cannot be relied on right now, such as a picture
 * that has stopped: stripes across all of it and, in the middle, one word on
 * a solid block with a line of plain words beneath. The block cannot be
 * pressed, so its corners are whole (see `Chip`).
 *
 * It covers its parent, which should be `positionType="relative"` (`Brackets`
 * is), and takes the presses that would have reached what it covers. To have
 * it blink on and off, wrap it in a `BlinkAnimation` that fills the same
 * parent: `<BlinkAnimation visible={lost} positionType="absolute" inset={0}>`.
 */
export const Veil = ({
    word,
    colorVariant = "danger",
    beat = true,
    children,
    ...props
}: Omit<ContainerProperties, "children"> & {
    word: string;
    colorVariant?: ColorVariant;
    /** The word block beats. */
    beat?: boolean;
    /** A line of explanation under the word. */
    children?: string;
}) => {
    const theme = useTheme({ colorVariant });
    const pulse = useBeat(beat);
    const ground = useMemo(() => withOpacity(theme.backgroundColor, GROUND_OPACITY), [theme.backgroundColor]);
    // The word is cut out of its block in the page colour, so it dims with the block.
    const wordColor = useMemo(() => (beat ? withOpacity(theme.backgroundColor, pulse as Signal<number>) : theme.backgroundColor), [theme.backgroundColor, beat, pulse]);

    return (
        <Container positionType="absolute" inset={0} zIndex={LAYERS.overlay} alignItems="center" justifyContent="center" padding={theme.innerPadding} backgroundColor={ground} pointerEvents="auto" {...props}>
            <HatchPattern colorVariant={colorVariant} alpha={STRIPE_OPACITY} />
            <Box colorVariant={colorVariant} zIndex={LAYERS.overlayContent} alignItems="center" gap={theme.settings.scale * 3} backgroundColor={theme.backgroundColor}>
                <Chip colorVariant={colorVariant} alpha={beat ? pulse : 1}>
                    <Text uppercase color={wordColor} fontSize={theme.valueFontSize}>
                        {word}
                    </Text>
                </Chip>
                {children && (
                    <Text uppercase colorVariant={colorVariant} textAlign="center">
                        {children}
                    </Text>
                )}
            </Box>
        </Container>
    );
};
