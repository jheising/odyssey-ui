import React from "react";
import type { TextProperties } from "@react-three/uikit";
import type { DisplayValue, NumericDisplayValue } from "odyssey-ui-core";
import { ColorVariant } from "../Theme";
import { useAnimatedString } from "../hooks/useAnimatedString";
import { Text } from "./Text";

export type { NumericDisplayValue };

/**
 * Text that counts toward its value whenever the value changes.
 *
 * In the React Native package `AnimatedString` goes inside a `Text`. uikit text
 * cannot contain components, so here it is the `Text` itself and takes the
 * text's props; `useAnimatedString` gives the bare string for other uses.
 */
export const AnimatedString = ({
    value,
    formatter,
    animate,
    ...props
}: Omit<TextProperties, "children"> & {
    value: DisplayValue;
    formatter?: (value: number) => string;
    animate?: boolean;
    colorVariant?: ColorVariant;
    uppercase?: boolean;
}) => {
    const text = useAnimatedString(value, { formatter, animate });
    return <Text {...props}>{text}</Text>;
};
