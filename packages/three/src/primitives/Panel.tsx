import React from "react";
import { Container, type ContainerProperties } from "@react-three/uikit";
import type { ThreeElements } from "@react-three/fiber";
import { FONT_FAMILY } from "../Theme";
import { useTheme } from "../hooks/useTheme";

/**
 * The root of an Odyssey interface in a scene: the 3D counterpart of the page.
 * It sets the pixel size, font and text colour once, and everything below
 * inherits them.
 *
 * uikit ignores `position` and `rotation` on its own components, so the panel
 * is placed through a wrapping group.
 */
export const Panel = ({
    position,
    rotation,
    background = true,
    ...props
}: ContainerProperties & {
    position?: ThreeElements["group"]["position"];
    rotation?: ThreeElements["group"]["rotation"];
    /** Draw the theme's page colour behind the content. Off leaves the scene visible through the panel. */
    background?: boolean;
}) => {
    const theme = useTheme();

    return (
        <group position={position} rotation={rotation}>
            <Container
                pixelSize={theme.pixelSize}
                fontFamilies={theme.fontFamilies}
                fontFamily={FONT_FAMILY}
                fontSize={theme.fontSize}
                color={theme.color}
                flexDirection="column"
                padding={theme.innerPadding}
                backgroundColor={background ? theme.backgroundColor : undefined}
                {...props}
            />
        </group>
    );
};
