import React, { useEffect, useMemo, useRef } from "react";
import { computed } from "@preact/signals-core";
import { Container } from "@react-three/uikit";
import { progressBarTween } from "odyssey-ui-core";
import type { DisplayValue } from "odyssey-ui-core";
import { ColorVariant } from "../Theme";
import { Box } from "../primitives/Box";
import { Text } from "../primitives/Text";
import { AnimatedString } from "../primitives/AnimatedString";
import { useTheme } from "../hooks/useTheme";
import { useTween } from "../hooks/useTween";

/** A vertical level gauge. On first showing it sweeps to full and back before settling on its value. */
export const ProgressBar = (props: { title?: string; fill?: number; displayValue?: DisplayValue; colorVariant?: ColorVariant }) => {
    const theme = useTheme({ colorVariant: props.colorVariant });
    const [level, startTween] = useTween(0);
    const firstRun = useRef(true);

    useEffect(() => {
        startTween(progressBarTween(props.fill, firstRun.current));
        firstRun.current = false;
    }, [props.fill]);

    // Re-arms the opening sweep if React re-runs effects on the same instance (strict mode).
    useEffect(
        () => () => {
            firstRun.current = true;
        },
        []
    );

    const height = useMemo(() => computed(() => `${level.value}%` as const), [level]);
    const hasValue = props.displayValue !== undefined && props.displayValue !== "";

    return (
        <Container flexDirection="column" alignItems="center" gap={theme.innerPadding}>
            <Text uppercase>{props.title}</Text>
            <Box width={35} height={theme.controlMinHeight * 3} padding={0} colorVariant={props.colorVariant}>
                <Container positionType="absolute" positionBottom={0} positionLeft={0} positionRight={0} height={height} backgroundColor={theme.color} />
            </Box>
            {hasValue && <AnimatedString uppercase value={props.displayValue!} colorVariant={props.colorVariant} />}
        </Container>
    );
};
