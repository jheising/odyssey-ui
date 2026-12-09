import React, { useContext, useEffect, useMemo, useRef, type PropsWithChildren } from "react";
import { computed, effect, type ReadonlySignal, type Signal } from "@preact/signals-core";
import { Container, withOpacity, type ContainerProperties, type VanillaText } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { useTheme } from "../hooks/useTheme";
import { Box } from "./Box";
import { FieldsContext } from "./Fields";
import { Group } from "./Group";
import { Text } from "./Text";

/**
 * A labelled frame around a value or control: label block on the left, or a
 * title above. `Value`, `Status` and `Meter` are each this with something
 * inside.
 *
 * The label block is as wide as the theme's standard block, or wider if the
 * label needs it. Inside `Fields`, every block in the column takes the widest
 * one's width.
 */
export const Field = ({
    label,
    direction = "horizontal",
    colorVariant,
    alpha,
    children,
    ...props
}: PropsWithChildren<
    Omit<ContainerProperties, "direction"> & {
        label?: string;
        direction?: "horizontal" | "vertical";
        colorVariant?: ColorVariant;
        /** Dims the frame and label block, for a field that is pressed. A signal animates without re-rendering React. */
        alpha?: number | ReadonlySignal<number>;
    }
>) => {
    const theme = useTheme({ colorVariant });
    const fields = useContext(FieldsContext);
    const labelText = useRef<VanillaText>(null);
    const scale = theme.settings.scale;
    const labelPadding = scale;
    const standardLabelWidth = scale * 30;

    // Tell the column how wide this label needs its block to be. The text is
    // not stretched to the block, so its own width is what the label needs.
    useEffect(() => {
        const text = labelText.current;
        if (!fields || !text) {
            return;
        }
        const id = {};
        const stop = effect(() => {
            const width = text.size.value?.[0];
            fields.report(id, width === undefined ? undefined : width + labelPadding * 2);
        });
        return () => {
            stop();
            fields.report(id, undefined);
        };
    }, [fields, label, labelPadding]);

    const labelWidth = useMemo(() => (fields ? computed(() => Math.max(standardLabelWidth, fields.labelWidth.value)) : standardLabelWidth), [fields, standardLabelWidth]);
    const line = useMemo(() => (alpha === undefined ? theme.color : withOpacity(theme.color, alpha as number | Signal<number>)), [theme.color, alpha]);

    if (direction === "vertical") {
        return (
            <Group title={label} titleTextAlign="center">
                <Box colorVariant={colorVariant} borderColor={line} {...props}>
                    {children}
                </Box>
            </Group>
        );
    }

    return (
        <Box flexDirection="row" padding={0} minHeight={theme.controlMinHeight} colorVariant={colorVariant} borderColor={line} {...props}>
            {label && (
                <Container flexDirection="column" flexShrink={0} minWidth={labelWidth} padding={labelPadding} backgroundColor={line}>
                    <Text ref={labelText} uppercase alignSelf="flex-start" color={theme.backgroundColor}>
                        {label}
                    </Text>
                </Container>
            )}
            <Container flexDirection="column" flexGrow={1} flexShrink={1} padding={theme.innerPadding}>
                {children}
            </Container>
        </Box>
    );
};
