import React, { useMemo } from "react";
import { Container, withOpacity } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { Text } from "../primitives/Text";
import { Chip } from "../primitives/Chip";
import { ChipPanel } from "../primitives/ChipPanel";
import { HatchPattern } from "../primitives/HatchPattern";
import { useTheme } from "../hooks/useTheme";
import { usePressable } from "../hooks/usePressable";

export interface SwitchProps {
    /** Accepted for parity with the React Native package, which does not draw it either. */
    title?: string;
    colorVariant?: ColorVariant;
    disabled?: boolean;
    onChange?: (value: boolean) => void;
    value?: boolean;
    onTitle?: string;
    offTitle?: string;
}

/**
 * A two-state control. Off: hatched left half, label on the right. On: label
 * on the left, solid right half.
 */
export const Switch = (props: SwitchProps) => {
    const theme = useTheme({ colorVariant: props.colorVariant });
    const pressable = usePressable({ disabled: props.disabled, onPress: () => props.onChange?.(!props.value) });
    // Dims with the rest of the control while held; see `usePressable`.
    const labelColor = useMemo(() => withOpacity(theme.color, pressable.alpha), [theme.color, pressable.alpha]);

    const label = (title?: string) => (
        <Container flexGrow={1} flexShrink={1} flexBasis={0} justifyContent="center" alignItems="center" padding={theme.innerPadding}>
            {title && <Text color={labelColor}>{title}</Text>}
        </Container>
    );

    return (
        <Chip
            colorVariant={props.colorVariant}
            outlined
            notched
            alpha={pressable.alpha}
            minHeight={theme.controlMinHeight}
            minWidth={theme.controlMinHeight * 5}
            justifyContent="center"
            padding={0}
            {...pressable.props}>
            {props.value ? (
                <Container flexDirection="row" flexGrow={1}>
                    {label(props.onTitle)}
                    <Container positionType="relative" flexGrow={1} flexShrink={1} flexBasis={0}>
                        {/* The solid half reaches the chip's cut corner, so it is cut the same way. */}
                        <ChipPanel positionType="absolute" inset={0} color={theme.color} variant="fill" notch={theme.notchSize} alpha={pressable.alpha} />
                    </Container>
                </Container>
            ) : (
                <Container flexDirection="row" flexGrow={1}>
                    <Container positionType="relative" flexGrow={1} flexShrink={1} flexBasis={0}>
                        <HatchPattern colorVariant={props.colorVariant} alpha={pressable.alpha} />
                    </Container>
                    {label(props.offTitle)}
                </Container>
            )}
        </Chip>
    );
};
