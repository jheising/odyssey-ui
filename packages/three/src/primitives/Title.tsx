import React from "react";
import { Container } from "@react-three/uikit";
import { Text } from "./Text";
import { useTheme } from "../hooks/useTheme";

/** Very large text squashed to 65% of its height, for a page's name. */
export const Title = (props: { label?: string }) => {
    const theme = useTheme();

    // Like a CSS transform, the squash is visual only: layout still reserves the full line.
    return (
        <Container transformScaleY={0.65}>
            <Text fontSize={theme.titleFontSize} lineHeight={0.8}>
                {props.label}
            </Text>
        </Container>
    );
};
