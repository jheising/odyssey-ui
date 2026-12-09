import React, { useEffect, useMemo, useRef, type RefObject } from "react";
import { computed, effect, signal } from "@preact/signals-core";
import { useFrame } from "@react-three/fiber";
import { Container, type ContainerProperties, type VanillaContainer } from "@react-three/uikit";
import { MORE_BAR, moreBarAt } from "odyssey-ui-core";
import { ColorVariant } from "../Theme";
import { useTheme } from "../hooks/useTheme";
import { ChipPanel } from "./ChipPanel";
import { ScrollContext, type ScrollContextValue } from "./ScrollContext";

/**
 * The bar under a scroll area. While there is more below it sinks and fades on
 * a loop; at the end it sits still.
 */
const MoreBar = ({ listRef, color, thickness, marginTop, always }: { listRef: RefObject<VanillaContainer | null>; color: string; thickness: number; marginTop: number; always: boolean }) => {
    const pulsing = useRef(false);
    const elapsedMs = useRef(0);
    const alpha = useMemo(() => signal(1), []);
    const offset = useMemo(() => signal(0), []);
    const overflowing = useMemo(() => signal(false), []);
    const display = useMemo(() => computed(() => (always || overflowing.value ? "flex" : "none")), [always, overflowing]);

    useEffect(() => {
        const list = listRef.current;
        if (!list) {
            return;
        }
        return effect(() => {
            const bottom = list.maxScrollPosition.value[1] ?? 0;
            const scrolled = list.scrollPosition.value?.[1] ?? 0;
            overflowing.value = bottom > 0.5;
            pulsing.current = bottom > 0.5 && scrolled < bottom - 0.5;
        });
    }, []);

    useFrame((_, delta) => {
        if (!pulsing.current) {
            elapsedMs.current = 0;
            alpha.value = 1;
            offset.value = 0;
            return;
        }
        elapsedMs.current += delta * 1000;
        const progress = moreBarAt(elapsedMs.current);
        alpha.value = 1 - progress;
        offset.value = progress * MORE_BAR.travel;
    });

    return (
        <Container display={display} positionType="relative" flexShrink={0} marginTop={marginTop} height={thickness} transformTranslateY={offset}>
            {/* Its right end is cut on the diagonal, like a chip's corner. */}
            <ChipPanel positionType="absolute" inset={0} color={color} variant="fill" notch={thickness} alpha={alpha} />
        </Container>
    );
};

/**
 * A column that scrolls when its content is taller than it. There is no scroll
 * bar; a bar underneath pulses for as long as there is more below. Dropdown
 * and Menu lists are made of this.
 *
 * Give it a `height` or `maxHeight`; without one it is as tall as its content
 * and never scrolls. Rows dragged to scroll are not pressed (see
 * `usePressable`).
 */
export const ScrollArea = ({
    colorVariant,
    bar = "auto",
    gap,
    height,
    maxHeight,
    children,
    ...props
}: ContainerProperties & {
    colorVariant?: ColorVariant;
    /** `"auto"` shows the bar only when the content does not fit; `"always"` keeps it as the list's bottom edge. */
    bar?: "auto" | "always";
}) => {
    const theme = useTheme({ colorVariant });
    const scale = theme.settings.scale;
    const listRef = useRef<VanillaContainer>(null);
    const rowGap = gap ?? scale * 2;
    const context = useMemo<ScrollContextValue>(() => ({ getScrollY: () => listRef.current?.scrollPosition.peek()?.[1] ?? 0 }), []);

    return (
        <Container flexDirection="column" flexShrink={0} {...props}>
            <Container ref={listRef} flexDirection="column" gap={rowGap} height={height} maxHeight={maxHeight} overflow="scroll" scrollbarWidth={0}>
                <ScrollContext.Provider value={context}>{children}</ScrollContext.Provider>
            </Container>
            <MoreBar listRef={listRef} color={theme.color} thickness={scale} marginTop={typeof rowGap === "number" ? rowGap : scale * 2} always={bar === "always"} />
        </Container>
    );
};
