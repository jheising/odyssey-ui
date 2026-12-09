import React, { useMemo } from "react";
import type { Signal } from "@preact/signals-core";
import { Container, withOpacity, type ContainerProperties } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { Field } from "../primitives/Field";
import { Lamp, type LampState } from "../primitives/Lamp";
import { Text } from "../primitives/Text";
import { useTheme } from "../hooks/useTheme";
import { usePressable } from "../hooks/usePressable";

export interface StatusProps extends Omit<ContainerProperties, "direction"> {
    /** The name on the label block. */
    label?: string;
    /** How it stands, in a word or a short phrase. */
    value?: string;
    colorVariant?: ColorVariant;
    /** The lamp's state, or `false` for no lamp. */
    lamp?: LampState | false;
    /** `"left"` puts the lamp before the words; `"right"` puts it at the far end of the field. */
    lampAlign?: "left" | "right";
    /** The lamp's colour, when it should differ from the field's. */
    lampColorVariant?: ColorVariant;
    /** Smaller words and a shorter field, the size of a dropdown option, for lists. */
    compact?: boolean;
    disabled?: boolean;
    /** Makes the field pressable, as a row of a `Menu` is. */
    onPress?: () => void;
}

/**
 * How something stands: a `Field` holding a `Lamp` and a few words. With
 * `onPress` it is also a control, which is all a menu row is.
 */
export const Status = ({ label, value, colorVariant, lamp = "on", lampAlign = "left", lampColorVariant, compact, disabled, onPress, ...props }: StatusProps) => {
    const theme = useTheme({ colorVariant });
    const scale = theme.settings.scale;
    const pressable = usePressable({ disabled: disabled || !onPress, onPress });
    const pressed = onPress ? pressable.alpha : undefined;
    // Dims with the frame while held; see `usePressable`.
    const textColor = useMemo(() => (pressed ? withOpacity(theme.color, pressed as Signal<number>) : theme.color), [theme.color, pressed]);

    const light = lamp !== false && <Lamp colorVariant={lampColorVariant ?? colorVariant} state={lamp} size={compact ? theme.fontSize : scale * 6} alpha={pressed} />;

    return (
        <Field label={label} colorVariant={colorVariant} alpha={pressed} minHeight={compact ? scale * 20 : theme.controlMinHeight} {...(onPress ? pressable.props : undefined)} {...props}>
            <Container flexDirection="row" flexGrow={1} alignItems="center" gap={scale * 3}>
                {lampAlign === "left" && light}
                <Text uppercase flexGrow={lampAlign === "right" ? 1 : 0} flexShrink={1} color={textColor} fontSize={compact ? theme.fontSize : theme.valueFontSize}>
                    {value}
                </Text>
                {lampAlign === "right" && light}
            </Container>
        </Field>
    );
};
