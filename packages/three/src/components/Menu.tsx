import React, { Children, useState, type ReactNode } from "react";
import { Container } from "@react-three/uikit";
import { DROPDOWN } from "odyssey-ui-core";
import { ColorVariant } from "../Theme";
import { Button } from "./Button";
import { Status } from "./Status";
import { BlinkAnimation } from "../primitives/BlinkAnimation";
import { Popup } from "../primitives/Popup";
import { ScrollArea } from "../primitives/ScrollArea";
import { useTheme } from "../hooks/useTheme";

export interface MenuProps {
    /** The words on the button that opens the menu. */
    label: string;
    colorVariant?: ColorVariant;
    /** Which edge of the button the list hangs from. */
    align?: "start" | "end";
    /** Pixels wide the list is; it is never narrower than the button. Defaults to a width that fits a code and about fifteen letters. */
    width?: number;
    /** `MenuItem`s. */
    children?: ReactNode;
}

/**
 * A button that drops a list of things to do or switch. The list closes on a
 * press anywhere else; choosing an item leaves it open, so several can be
 * switched one after another.
 *
 * It is made of the same parts as `Dropdown`: a `Button`, a `Popup` and a
 * `ScrollArea`, with rows that blink on one after another.
 *
 *     <Menu label="MENU">
 *         <MenuItem code="GRD" on={grid} onSelect={toggleGrid}>Screen grid</MenuItem>
 *         <MenuItem code="RBT" onSelect={reboot}>Reboot console</MenuItem>
 *     </Menu>
 */
export const Menu = ({ label, colorVariant, align = "start", width, children }: MenuProps) => {
    const theme = useTheme({ colorVariant });
    const [isOpen, setIsOpen] = useState(false);
    const scale = theme.settings.scale;
    const gap = scale * 2;
    const rowHeight = scale * 20;
    const visibleHeight = DROPDOWN.maxVisibleOptions * (rowHeight + gap) - gap;

    return (
        <Container positionType="relative" flexDirection="column">
            <Button title={label} colorVariant={colorVariant} outlined={!isOpen} onPress={() => setIsOpen(open => !open)} />
            {isOpen && (
                <Popup align={align} minWidth={width ?? scale * 100} onDismiss={() => setIsOpen(false)}>
                    {/* Rows are outlined, not solid, so the list needs the page colour behind it. */}
                    <ScrollArea colorVariant={colorVariant} maxHeight={visibleHeight} padding={gap} backgroundColor={theme.backgroundColor}>
                        {Children.toArray(children).map((item, index) => (
                            // Only the rows visible on opening blink on, each a beat after the one above.
                            <BlinkAnimation key={index} flexShrink={0} animationDelay={index < DROPDOWN.maxVisibleOptions ? index * DROPDOWN.optionStaggerMs : 0}>
                                {item}
                            </BlinkAnimation>
                        ))}
                    </ScrollArea>
                </Popup>
            )}
        </Container>
    );
};

/**
 * One row of a `Menu`: a `Status` with its lamp at the far end. Given `on`, it
 * is something switched on and off and its lamp shows which; without it, it is
 * something that is simply done, and has no lamp.
 */
export const MenuItem = ({
    code,
    on,
    onSelect,
    colorVariant,
    children
}: {
    /** A short code for the label block. */
    code?: string;
    on?: boolean;
    onSelect?: () => void;
    colorVariant?: ColorVariant;
    children?: string;
}) => (
    <Status
        compact
        label={code}
        value={children}
        colorVariant={colorVariant}
        lamp={on === undefined ? false : on ? "on" : "off"}
        lampColorVariant={on ? "success" : colorVariant}
        lampAlign="right"
        onPress={onSelect}
    />
);
