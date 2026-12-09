import React, { useMemo, useState } from "react";
import type { Signal } from "@preact/signals-core";
import { Container, withOpacity } from "@react-three/uikit";
import { DROPDOWN } from "odyssey-ui-core";
import { ColorVariant } from "../Theme";
import { Button } from "./Button";
import { Box } from "../primitives/Box";
import { BlinkAnimation } from "../primitives/BlinkAnimation";
import { Popup } from "../primitives/Popup";
import { ScrollArea } from "../primitives/ScrollArea";
import { Text } from "../primitives/Text";
import { useTheme } from "../hooks/useTheme";
import { usePressable } from "../hooks/usePressable";

export interface Option {
    name: string;
    value?: any;
}

export interface DropdownProps {
    colorVariant?: ColorVariant;
    placeholderText?: string;
    options?: Option[];
    value?: Option;
    onChange?: (option: Option | undefined, index: number) => void;
}

const OPTION_HEIGHT_MULTIPLIER = 20;

/** One option: a solid block with its name. With `onPress` it can be chosen. */
const OptionBox = ({ name, colorVariant, height, onPress }: { name: string; colorVariant?: ColorVariant; height: number; onPress?: () => void }) => {
    const theme = useTheme({ colorVariant });
    const pressable = usePressable({ disabled: !onPress, onPress });
    // Dims while held; see `usePressable`.
    const fill = useMemo(() => withOpacity(theme.color, pressable.alpha as Signal<number>), [theme.color, pressable.alpha]);

    return (
        <Box height={height} flexShrink={0} justifyContent="center" backgroundColor={fill} borderColor={fill} {...pressable.props}>
            <Text color={theme.backgroundColor}>{name}</Text>
        </Box>
    );
};

/**
 * A button that opens a list of options under itself. The options blink on one
 * after another; the chosen one blinks again before the list closes.
 *
 * It is a `Button` with a `Popup` holding a `ScrollArea`, the same parts a
 * `Menu` is made of. Inside a `Panel` the rest of the panel dims while the
 * list is open, and pressing anywhere off the list closes it without choosing.
 */
export const Dropdown = (props: DropdownProps) => {
    const theme = useTheme({ colorVariant: props.colorVariant });
    const [isOpen, setIsOpen] = useState(false);
    const [preSelectedIndex, setPreSelectedIndex] = useState(-1);

    const options = props.options ?? [];
    const scale = theme.settings.scale;
    const optionHeight = scale * OPTION_HEIGHT_MULTIPLIER;
    const gap = scale * 2;
    const listHeight = Math.min(options.length, DROPDOWN.maxVisibleOptions) * (optionHeight + gap) - gap;
    const hasPreselection = preSelectedIndex !== -1;

    const toggleOpen = () => {
        setPreSelectedIndex(-1);
        setIsOpen(open => !open);
    };

    const finishPreselection = () => {
        props.onChange?.(options[preSelectedIndex], preSelectedIndex);
        setPreSelectedIndex(-1);
        setIsOpen(false);
    };

    const renderOption = (option: Option, index: number) => {
        const key = option.name + index;

        if (index === preSelectedIndex) {
            // A fresh blink for the chosen option; the list closes when it ends. Silent: nothing new appeared.
            return (
                <BlinkAnimation key={`${key}:chosen`} flexShrink={0} animationDelay={0} sound={false} onAnimationFinished={finishPreselection}>
                    <OptionBox name={option.name} colorVariant={props.colorVariant} height={optionHeight} />
                </BlinkAnimation>
            );
        }

        const optionBox = <OptionBox key={key} name={option.name} colorVariant={props.colorVariant} height={optionHeight} onPress={() => setPreSelectedIndex(index)} />;

        // Only the options visible on opening blink on, each a beat after the one above.
        if (index < DROPDOWN.maxVisibleOptions) {
            return (
                <BlinkAnimation key={key} flexShrink={0} animationDelay={hasPreselection ? 0 : index * DROPDOWN.optionStaggerMs}>
                    {optionBox}
                </BlinkAnimation>
            );
        }

        return optionBox;
    };

    return (
        <Container positionType="relative" flexDirection="column">
            <Button title={props.value ? props.value.name : props.placeholderText} colorVariant={props.colorVariant} onPress={toggleOpen} />
            {isOpen && (
                <Popup onDismiss={() => setIsOpen(false)}>
                    <ScrollArea colorVariant={props.colorVariant} height={listHeight} bar="always">
                        {options.map(renderOption)}
                    </ScrollArea>
                </Popup>
            )}
        </Container>
    );
};
