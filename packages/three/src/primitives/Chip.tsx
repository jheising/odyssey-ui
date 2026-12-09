import React from "react";
import type { ReadonlySignal } from "@preact/signals-core";
import { Container, type ContainerProperties } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { useTheme } from "../hooks/useTheme";
import { ChipPanel } from "./ChipPanel";

/**
 * A solid, outlined or striped block. `notched` cuts its bottom-right corner
 * off, and that corner means one thing: this can be pressed. Give it only to
 * controls (`Button`, `Switch` and `Input` do); a block that only shows
 * something, such as a `Tag`, keeps all four corners.
 */
export const Chip = ({
    colorVariant,
    outlined,
    disabled,
    notched,
    alpha,
    children,
    ...props
}: ContainerProperties & {
    colorVariant?: ColorVariant;
    outlined?: boolean;
    disabled?: boolean;
    /** Cuts the bottom-right corner off, the mark of something that can be pressed. */
    notched?: boolean;
    /** Opacity of the chip's background shape. Text inside follows uikit's inherited `opacity`. */
    alpha?: number | ReadonlySignal<number>;
}) => {
    const theme = useTheme({ colorVariant });

    return (
        <Container positionType="relative" flexDirection="column" padding={theme.innerPadding} {...props}>
            <ChipPanel
                positionType="absolute"
                inset={0}
                color={theme.color}
                variant={disabled ? "hatch" : outlined ? "outline" : "fill"}
                borderWidth={theme.borderWidth}
                notch={notched ? theme.notchSize : 0}
                hatchPeriod={theme.hatchPeriod}
                hatchWidth={theme.hatchStripeWidth}
                alpha={alpha}
            />
            {children}
        </Container>
    );
};
