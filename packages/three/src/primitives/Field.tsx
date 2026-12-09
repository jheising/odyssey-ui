import React, { PropsWithChildren } from "react";
import { Container } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { useTheme } from "../hooks/useTheme";
import { Box } from "./Box";
import { Group } from "./Group";
import { Text } from "./Text";

/** A labelled frame around a value or control: label tab on the left, or a title above. */
export const Field = (
    props: PropsWithChildren<{
        label?: string;
        direction?: "horizontal" | "vertical";
        colorVariant?: ColorVariant;
    }>
) => {
    const theme = useTheme({ colorVariant: props.colorVariant });
    const direction = props.direction ?? "horizontal";

    if (direction === "vertical") {
        return (
            <Group title={props.label} titleTextAlign="center">
                <Box>{props.children}</Box>
            </Group>
        );
    }

    return (
        <Box flexDirection="row" padding={0} minHeight={theme.controlMinHeight} colorVariant={props.colorVariant}>
            {props.label && (
                <Container flexDirection="column" flexShrink={0} width={theme.settings.scale * 30} padding={theme.settings.scale} backgroundColor={theme.color}>
                    <Text uppercase color={theme.backgroundColor}>
                        {props.label}
                    </Text>
                </Container>
            )}
            <Container flexDirection="column" flexGrow={1} flexShrink={1} flexBasis={0} padding={theme.innerPadding}>
                {props.children}
            </Container>
        </Box>
    );
};
