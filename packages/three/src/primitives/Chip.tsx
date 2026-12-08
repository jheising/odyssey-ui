import React from "react";
import type { ReadonlySignal } from "@preact/signals-core";
import { Container, type ContainerProperties } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { useTheme } from "../hooks/useTheme";
import { ChipPanel } from "./ChipPanel";

export const Chip = ({
    colorVariant,
    outlined,
    disabled,
    alpha,
    children,
    ...props
}: ContainerProperties & {
    colorVariant?: ColorVariant;
    outlined?: boolean;
    disabled?: boolean;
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
                notch={theme.notchSize}
                hatchPeriod={theme.hatchPeriod}
                hatchWidth={theme.hatchStripeWidth}
                alpha={alpha}
            />
            {children}
        </Container>
    );
};
