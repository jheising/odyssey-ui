import React, { useMemo } from "react";
import { computed, Signal } from "@preact/signals-core";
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

    // The content may be a signal (an animated value), which is upper-cased as it changes.
    const content = useMemo(() => {
        if (!uppercase) {
            return children;
        }
        if (children instanceof Signal) {
            return computed(() => String(children.value ?? "").toUpperCase());
        }
        return typeof children === "string" ? children.toUpperCase() : children;
    }, [uppercase, children]);

    return (
        <UikitText color={theme.color} fontSize={theme.fontSize} {...props}>
            {content}
        </UikitText>
    );
};
