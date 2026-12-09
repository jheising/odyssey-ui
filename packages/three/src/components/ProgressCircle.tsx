import React, { useEffect } from "react";
import { Container } from "@react-three/uikit";
import { progressCircleTween } from "odyssey-ui-core";
import type { DisplayValue } from "odyssey-ui-core";
import { ColorVariant } from "../Theme";
import { Group } from "../primitives/Group";
import { ArcPanel } from "../primitives/ArcPanel";
import { AnimatedString } from "../primitives/AnimatedString";
import { useTheme } from "../hooks/useTheme";
import { useTween } from "../hooks/useTween";

/** Opacity of the faint track behind the arc: the `22` alpha the React Native version appends to the colour. */
const TRACK_OPACITY = 0x22 / 0xff;

/**
 * A ring gauge. `offset` leaves the top-right quarter open and puts the value
 * there; `center` is a full ring with the value in the middle.
 */
export const ProgressCircle = (props: { colorVariant?: ColorVariant; style?: "offset" | "center"; fill?: number; title?: string; displayValue: DisplayValue; animate?: boolean }) => {
    const theme = useTheme({ colorVariant: props.colorVariant });
    const scale = theme.settings.scale;
    const centered = props.style === "center";
    const size = theme.controlMinHeight * 2;
    const fillWidth = scale * 5;
    const trackWidth = scale * 3;
    const [fill, startTween] = useTween(0);

    useEffect(() => {
        startTween(progressCircleTween(props.fill, props.animate !== false));
    }, [props.fill]);

    const hasValue = props.displayValue !== undefined && props.displayValue !== "";
    const ring = (
        <ArcPanel
            width={size}
            height={size}
            flexShrink={0}
            color={theme.color}
            // The widest stroke just touches the edge of the square.
            radius={size / 2 - Math.max(fillWidth, trackWidth) / 2}
            fillWidth={fillWidth}
            trackWidth={trackWidth}
            trackOpacity={TRACK_OPACITY}
            rotation={centered ? 0 : 90}
            sweepAngle={centered ? 360 : 270}
            fill={fill}
        />
    );

    return (
        <Group title={props.title} direction="vertical" titleTextAlign="center" justifyContent="center" alignItems="center">
            {centered ? (
                <Container positionType="relative" flexDirection="column" flexGrow={1} justifyContent="center">
                    {ring}
                    {hasValue && (
                        <Container positionType="absolute" inset={0} flexDirection="column" justifyContent="center" alignItems="center">
                            <AnimatedString value={props.displayValue} animate={props.animate} colorVariant={props.colorVariant} fontSize={scale * 8} />
                        </Container>
                    )}
                </Container>
            ) : (
                <Container positionType="relative">
                    {ring}
                    {hasValue && (
                        // Sits in the open quarter: right-aligned, resting on the ring's horizontal centre line.
                        <Container positionType="absolute" positionRight={0} positionBottom="50%" flexDirection="row" gap={scale}>
                            <AnimatedString value={props.displayValue} animate={props.animate} colorVariant={props.colorVariant} fontSize={theme.valueFontSize} />
                        </Container>
                    )}
                </Container>
            )}
        </Group>
    );
};
