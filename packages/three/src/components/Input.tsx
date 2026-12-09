import React, { useRef } from "react";
import { Container, Input as UikitInput, type VanillaInput } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { Chip } from "../primitives/Chip";
import { useTheme } from "../hooks/useTheme";
import { pressLanded } from "../outsidePress";

export interface InputProps {
    /** Accepted for parity with the React Native package, which does not draw it either. */
    title?: string;
    colorVariant?: ColorVariant;
    disabled?: boolean;
    /** Called when the field is pressed. */
    onPress?: () => void;

    // The React Native `Input` has no way to set or read its text. These are new here.
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    placeholder?: string;
}

/**
 * A single-line text field: an outlined chip with an underlined typing area.
 * Pressing it gives it keyboard focus.
 */
export const Input = (props: InputProps) => {
    const theme = useTheme({ colorVariant: props.colorVariant });
    const inputRef = useRef<VanillaInput>(null);

    return (
        <Chip
            colorVariant={props.colorVariant}
            outlined
            disabled={props.disabled}
            minHeight={theme.controlMinHeight}
            justifyContent="center"
            padding={theme.innerPadding}
            // The React Native version runs the underline to the right edge, under the
            // square painted over the corner. Here the corner is really cut away, so
            // the underline stops where it meets the cut.
            paddingRight={theme.notchSize - theme.innerPadding}
            cursor={props.disabled ? undefined : "text"}
            onPointerDown={() => {
                if (!props.disabled) {
                    inputRef.current?.focus();
                    props.onPress?.();
                }
            }}>
            <Container flexGrow={1} flexDirection="column" justifyContent="center" borderBottomWidth={theme.borderWidth} borderColor={theme.color}>
                <UikitInput
                    ref={inputRef}
                    color={theme.color}
                    fontSize={theme.fontSize}
                    value={props.value}
                    defaultValue={props.defaultValue}
                    onValueChange={props.onValueChange}
                    placeholder={props.placeholder}
                    disabled={props.disabled}
                    // While it is being edited the text keeps presses to itself; report them so open pop-ups still close.
                    onPointerDown={pressLanded}
                />
            </Container>
        </Chip>
    );
};
