import React from "react";
import { Container, type ContainerProperties } from "@react-three/uikit";
import { Text } from "./Text";
import { useTheme } from "../hooks/useTheme";

/** A titled stack (or wrapping row) of related controls. */
export const Group = ({
    title,
    direction,
    titleTextAlign,
    children,
    ...props
}: Omit<ContainerProperties, "direction"> & {
    title?: string;
    direction?: "horizontal" | "vertical";
    titleTextAlign?: "left" | "center" | "right";
}) => {
    const theme = useTheme();
    const horizontal = direction === "horizontal";

    return (
        <Container
            flexWrap="wrap"
            flexDirection={horizontal ? "row" : "column"}
            gapColumn={theme.settings.scale * 10}
            gapRow={theme.settings.scale * 3}
            justifyContent={horizontal ? "center" : undefined}
            {...props}>
            {title && (
                <Text uppercase textAlign={titleTextAlign}>
                    {title}
                </Text>
            )}
            {children}
        </Container>
    );
};
