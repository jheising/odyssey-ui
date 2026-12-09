import React from "react";
import { ColorVariant } from "../Theme";
import { useTheme } from "../hooks/useTheme";
import { ChipPanel, type ChipPanelProps } from "./ChipPanel";

/** Diagonal stripes filling the parent, used for "off" and "disabled" areas. */
export const HatchPattern = ({
    colorVariant,
    ...props
}: Omit<ChipPanelProps, "color" | "variant"> & {
    colorVariant?: ColorVariant;
}) => {
    const theme = useTheme({ colorVariant });

    return <ChipPanel positionType="absolute" inset={0} color={theme.color} variant="hatch" hatchPeriod={theme.hatchPeriod} hatchWidth={theme.hatchStripeWidth} {...props} />;
};
