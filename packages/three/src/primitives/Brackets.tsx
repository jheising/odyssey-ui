import React from "react";
import { Container, type ContainerProperties } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { useTheme } from "../hooks/useTheme";
import { LAYERS } from "../layers";

/** Four corner marks over whatever it holds, like a viewfinder. */
export const Brackets = ({
    colorVariant,
    markSize,
    markInset,
    children,
    ...props
}: ContainerProperties & {
    colorVariant?: ColorVariant;
    /** Leg length of each mark, in pixels. */
    markSize?: number;
    /** Distance of the marks from the edges, in pixels. */
    markInset?: number;
}) => {
    const theme = useTheme({ colorVariant });
    const scale = theme.settings.scale;
    const size = markSize ?? scale * 8;
    const inset = markInset ?? scale * 4;
    const line = theme.borderWidth;
    const mark = { positionType: "absolute", width: size, height: size, borderColor: theme.color, zIndex: LAYERS.overlay, pointerEvents: "none" } as const;

    return (
        <Container positionType="relative" flexDirection="column" {...props}>
            {children}
            <Container {...mark} positionTop={inset} positionLeft={inset} borderTopWidth={line} borderLeftWidth={line} />
            <Container {...mark} positionTop={inset} positionRight={inset} borderTopWidth={line} borderRightWidth={line} />
            <Container {...mark} positionBottom={inset} positionLeft={inset} borderBottomWidth={line} borderLeftWidth={line} />
            <Container {...mark} positionBottom={inset} positionRight={inset} borderBottomWidth={line} borderRightWidth={line} />
        </Container>
    );
};
