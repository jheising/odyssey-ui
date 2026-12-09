import React from "react";
import { ColorVariant } from "../Theme";
import { Text } from "../primitives/Text";
import { Chip } from "../primitives/Chip";
import { TouchableOpacity } from "react-native";
import { useTheme } from "../hooks/useTheme";
import { FONT_METRICS } from "odyssey-ui-core";

export interface ButtonProps {
    title?: string;
    colorVariant?: ColorVariant;
    outlined?: boolean;
    disabled?: boolean;
    onPress?: () => void;
}

/**
 * A pressable chip: solid, outlined for an action of less weight, striped
 * when disabled. Its corner is cut, as every control's is (see `Chip`).
 *
 * The label has the same room on every side. Its capitals are centred in the
 * control's height, and the room that leaves above and below them is what the
 * button puts to their left and right. The last letter brings a letter's gap
 * of space with it, so the right side is padded that much less.
 */
export const Button = (props: ButtonProps) => {
    const theme = useTheme({
        colorVariant: props.colorVariant
    });

    const labelSize = theme.valueFontSize;
    const capHeight = labelSize * FONT_METRICS.capHeight;
    // Set, not left to the platform, so the label's line is the height the padding is worked out from.
    const lineHeight = labelSize * FONT_METRICS.lineHeight;
    const room = (theme.controlMinHeight - capHeight) / 2;
    // Layout pads the text's line, which stands taller than its capitals by this much above and below.
    const lineSlack = (lineHeight - capHeight) / 2;

    return <TouchableOpacity disabled={props.disabled} onPress={props.onPress}>
        <Chip colorVariant={props.colorVariant} outlined={props.outlined} disabled={props.disabled} notched style={{minHeight: theme.controlMinHeight, justifyContent: "center", paddingLeft: room, paddingRight: room - labelSize * FONT_METRICS.letterGap, paddingVertical: Math.max(0, room - lineSlack)}}>
            {props.title && <Text style={{ color: props.outlined ? theme.color : theme.backgroundColor, fontSize: labelSize, lineHeight }}>{props.title}</Text>}
        </Chip>
    </TouchableOpacity>;
};