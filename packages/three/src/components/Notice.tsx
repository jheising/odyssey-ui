import React from "react";
import { Container, type ContainerProperties } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { Lamp } from "../primitives/Lamp";
import { Text } from "../primitives/Text";
import { useTheme } from "../hooks/useTheme";

/**
 * A line of plain words about how things stand, behind a `Lamp`. `beat` makes
 * the lamp beat, for something waiting or wrong. Long text runs on to more
 * lines, with the lamp beside the first. Like all the library's text it is
 * set in capitals.
 */
export const Notice = ({
    colorVariant,
    beat = false,
    children,
    ...props
}: Omit<ContainerProperties, "children"> & {
    colorVariant?: ColorVariant;
    beat?: boolean;
    children?: string;
}) => {
    const theme = useTheme({ colorVariant });

    return (
        <Container flexDirection="row" alignItems="flex-start" gap={theme.settings.scale * 3} {...props}>
            {/* Nudged down so it is level with the first line's letters, not the top of its line box. */}
            <Lamp colorVariant={colorVariant} state={beat ? "beat" : "on"} marginTop={theme.fontSize * 0.1} />
            <Text uppercase colorVariant={colorVariant} flexGrow={1} flexShrink={1} flexBasis={0}>
                {children}
            </Text>
        </Container>
    );
};
