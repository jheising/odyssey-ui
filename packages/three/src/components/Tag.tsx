import React from "react";
import { ColorVariant } from "../Theme";
import { Text } from "../primitives/Text";
import { Chip } from "../primitives/Chip";
import { useTheme } from "../hooks/useTheme";

/** A short code or word on a solid block. It only shows something, so its corners are whole (see `Chip`). */
export const Tag = (props: { label: string; colorVariant?: ColorVariant }) => {
    const theme = useTheme({ colorVariant: props.colorVariant });

    return (
        <Chip colorVariant={props.colorVariant}>
            <Text color={theme.backgroundColor}>{props.label}</Text>
        </Chip>
    );
};
