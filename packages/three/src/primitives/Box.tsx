import React from "react";
import { Container, type ContainerProperties } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { useTheme } from "../hooks/useTheme";

export const Box = ({
    colorVariant,
    ...props
}: ContainerProperties & {
    colorVariant?: ColorVariant;
}) => {
    const theme = useTheme({ colorVariant });

    // React Native stacks children in a column by default; uikit follows the web
    // and uses a row. Default to a column so layouts port unchanged.
    return <Container flexDirection="column" borderColor={theme.color} borderWidth={theme.borderWidth} padding={theme.innerPadding} {...props} />;
};
