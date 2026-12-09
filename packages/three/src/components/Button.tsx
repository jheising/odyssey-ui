import React, { useMemo } from "react";
import { withOpacity } from "@react-three/uikit";
import { FONT_METRICS } from "odyssey-ui-core";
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

/** uikit's line height, as a share of the font size. */
const LINE_HEIGHT = 1.2;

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
    const theme = useTheme({ colorVariant: props.colorVariant });
    const pressable = usePressable({ disabled: props.disabled, onPress: props.onPress });

    const labelSize = theme.valueFontSize;
    const capHeight = labelSize * FONT_METRICS.capHeight;
    const room = (theme.controlMinHeight - capHeight) / 2;
    // Layout pads the text's line, which stands taller than its capitals by this much above and below.
    const lineSlack = (labelSize * LINE_HEIGHT - capHeight) / 2;

    // Dims with the chip while held; see `usePressable`.
    const labelColor = props.outlined ? theme.color : theme.backgroundColor;
    const dimmedLabelColor = useMemo(() => withOpacity(labelColor, pressable.alpha), [labelColor, pressable.alpha]);

    return (
        <Chip
            colorVariant={props.colorVariant}
            outlined={props.outlined}
            disabled={props.disabled}
            notched
            alpha={pressable.alpha}
            minHeight={theme.controlMinHeight}
            justifyContent="center"
            paddingLeft={room}
            paddingRight={room - labelSize * FONT_METRICS.letterGap}
            paddingY={Math.max(0, room - lineSlack)}
            {...pressable.props}>
            {props.title && (
                <Text color={dimmedLabelColor} fontSize={labelSize}>
                    {props.title}
                </Text>
            )}
        </Chip>
    );
};
