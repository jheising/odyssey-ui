import React from "react";
import { Container } from "@react-three/uikit";
import type { DisplayValue } from "odyssey-ui-core";
import { ColorVariant } from "../Theme";
import { Field } from "../primitives/Field";
import { AnimatedString } from "../primitives/AnimatedString";
import { useTheme } from "../hooks/useTheme";

/** A labelled read-out. Numbers count toward each new value. */
export const Value = (props: { label: string; value?: DisplayValue; direction?: "horizontal" | "vertical"; colorVariant?: ColorVariant }) => {
    const theme = useTheme({ colorVariant: props.colorVariant });
    const hasValue = props.value !== undefined && props.value !== "";

    return (
        <Field label={props.label} direction={props.direction} colorVariant={props.colorVariant}>
            <Container flexGrow={1} alignSelf="stretch" justifyContent="center" alignItems="center">
                {hasValue && <AnimatedString value={props.value!} fontSize={theme.valueFontSize} colorVariant={props.colorVariant} />}
            </Container>
        </Field>
    );
};
