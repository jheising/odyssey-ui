import React from "react";
import { Text as UikitText, type TextProperties } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { useTheme } from "../hooks/useTheme";

export const Text = ({
    colorVariant,
    uppercase,
    children,
    ...props
}: TextProperties & {
    colorVariant?: ColorVariant;
    /** uikit has no `textTransform`, so upper-casing happens here. */
    uppercase?: boolean;
}) => {
    const theme = useTheme({ colorVariant });
    const content = uppercase && typeof children === "string" ? children.toUpperCase() : children;

    return (
        <UikitText color={theme.color} fontSize={theme.fontSize} {...props}>
            {content}
        </UikitText>
    );
};
