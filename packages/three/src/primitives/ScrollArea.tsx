import React, { useEffect, useMemo, useRef, type RefObject } from "react";
import { computed, effect, signal } from "@preact/signals-core";
import { useFrame } from "@react-three/fiber";
import { Container, type ContainerProperties, type VanillaContainer } from "@react-three/uikit";
import { MORE_BAR, moreBarAt } from "odyssey-ui-core";
import { ColorVariant } from "../Theme";
import type { PressEvent } from "../feedback";
import { useTheme } from "../hooks/useTheme";
import { pressLanded } from "../outsidePress";
import { ChipPanel } from "./ChipPanel";
import { ScrollContext, type ScrollContextValue } from "./ScrollContext";

/** How far a thumbstick has to be pushed, of its full travel, before it scrolls; sticks do not rest exactly at centre. */
const STICK_SLACK = 0.15;
/** Pixels a second a fully pushed thumbstick scrolls, per unit of theme scale: about six rows a second. */
const STICK_SPEED = 130;

/**
 * How hard the thumbstick of the controller behind a pointer is pushed, from
 * -1 (fully up) to 1 (fully down), or 0 for a pointer with no stick. The
 * response is squared, so a light push scrolls slowly.
 */
const stickPush = (pointerState: unknown): number => {
    const axes: ArrayLike<number> | undefined = (pointerState as any)?.inputSource?.gamepad?.axes;
    if (!axes) {
        return 0;
    }
    // WebXR's standard layout: thumbstick up/down is axis 3. A controller with only a touchpad has it on axis 1.
    const raw = (axes.length >= 4 ? axes[3] : axes[1]) ?? 0;
    const push = (Math.abs(raw) - STICK_SLACK) / (1 - STICK_SLACK);
    return push <= 0 ? 0 : Math.sign(raw) * Math.min(1, push) ** 2;
};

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
 *
 * It scrolls by mouse wheel, by dragging with a ray or fingertip, and in VR
 * by the thumbstick of a controller pointing at it.
 */
export const ScrollArea = ({
    colorVariant,
    bar = "auto",
    thumbstick = true,
    gap,
    height,
    maxHeight,
    children,
    ...props
}: ContainerProperties & {
    colorVariant?: ColorVariant;
    /** `"auto"` shows the bar only when the content does not fit; `"always"` keeps it as the list's bottom edge. */
    bar?: "auto" | "always";
    /** Let the thumbstick of a controller pointing at it scroll it. Turn off where the app uses the stick for something else. */
    thumbstick?: boolean;
}) => {
    const theme = useTheme({ colorVariant });
    const scale = theme.settings.scale;
    const listRef = useRef<VanillaContainer>(null);
    const rowGap = gap ?? scale * 2;
    const context = useMemo<ScrollContextValue>(() => ({ getScrollY: () => listRef.current?.scrollPosition.peek()?.[1] ?? 0 }), []);
    /** The pointers over the area now, each with what it knows about its controller. */
    const pointersOver = useRef(new Map<number, unknown>());

    useFrame((_, delta) => {
        const list = listRef.current;
        if (!thumbstick || !list || pointersOver.current.size === 0) {
            return;
        }
        const end = list.maxScrollPosition.peek()[1] ?? 0;
        let push = 0;
        for (const pointerState of pointersOver.current.values()) {
            const candidate = stickPush(pointerState);
            if (Math.abs(candidate) > Math.abs(push)) {
                push = candidate;
            }
        }
        if (push === 0 || end <= 0) {
            return;
        }
        const [x = 0, y = 0] = list.scrollPosition.peek() ?? [];
        const next = Math.min(end, Math.max(0, y + push * STICK_SPEED * scale * delta));
        if (next !== y) {
            list.scrollPosition.value = [x, next];
        }
    });

    return (
        <Container flexDirection="column" flexShrink={0} {...props}>
            {/* A scrolling container keeps presses from reaching the panel, so it reports them itself. */}
            <Container
                ref={listRef}
                flexDirection="column"
                gap={rowGap}
                height={height}
                maxHeight={maxHeight}
                overflow="scroll"
                scrollbarWidth={0}
                onPointerDown={pressLanded}
                onPointerEnter={(event: PressEvent) => {
                    pointersOver.current.set(event.pointerId ?? -1, event.pointerState);
                }}
                onPointerLeave={(event: PressEvent) => {
                    pointersOver.current.delete(event.pointerId ?? -1);
                }}>
                <ScrollContext.Provider value={context}>{children}</ScrollContext.Provider>
            </Container>
            <MoreBar listRef={listRef} color={theme.color} thickness={scale} marginTop={typeof rowGap === "number" ? rowGap : scale * 2} always={bar === "always"} />
        </Container>
    );
};
