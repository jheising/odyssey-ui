import React, { useMemo } from "react";
import { withOpacity } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { Text } from "../primitives/Text";
import { Chip } from "../primitives/Chip";
import { useTheme } from "../hooks/useTheme";
import { usePressable } from "../hooks/usePressable";

export interface ButtonProps {
    title?: string;
    colorVariant?: ColorVariant;
    outlined?: boolean;
    disabled?: boolean;
    onPress?: () => void;
}

export const Button = (props: ButtonProps) => {
    const theme = useTheme({ colorVariant: props.colorVariant });
    const pressable = usePressable({ disabled: props.disabled, onPress: props.onPress });

    // Dims with the chip while held; see `usePressable`.
    const labelColor = props.outlined ? theme.color : theme.backgroundColor;
    const dimmedLabelColor = useMemo(() => withOpacity(labelColor, pressable.alpha), [labelColor, pressable.alpha]);

    return (
        <Chip colorVariant={props.colorVariant} outlined={props.outlined} disabled={props.disabled} alpha={pressable.alpha} minHeight={theme.controlMinHeight} justifyContent="center" {...pressable.props}>
            {props.title && (
                <Text color={dimmedLabelColor} fontSize={theme.valueFontSize}>
                    {props.title}
                </Text>
            )}
        </Chip>
    );
};
