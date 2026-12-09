import React, { createContext, useEffect, useMemo } from "react";
import { computed, signal, type Signal } from "@preact/signals-core";
import { Container, type ContainerProperties } from "@react-three/uikit";
import type { ThreeElements } from "@react-three/fiber";
import { FONT_FAMILY } from "../Theme";
import { useSound } from "../hooks/useSound";
import { useTheme } from "../hooks/useTheme";
import { LAYERS } from "../layers";
import { fingertipMoved, pressLanded } from "../outsidePress";

/** The React Native dropdown dims the screen behind its list with `#00000055`. */
const DIM_OPACITY = 0x55 / 0xff;

/** What a panel offers the controls inside it. */
export interface PanelContextValue {
    /** How many open pop-ups (see `Popup`) want the panel dimmed. The panel dims while this is above zero. */
    dimRequests: Signal<number>;
    /** Whether the panel has a colour behind its content: a screen, rather than controls floating in the scene. */
    background: boolean;
}

export const PanelContext = createContext<PanelContextValue | undefined>(undefined);

/**
 * Panels are pressed, not picked up. In VR each hand carries a grab pointer on
 * the same fingertip as its touch pointer, and each controller one in its
 * grip; left alone it takes over within a few centimetres of a panel and
 * waits for a pinch or squeeze, so a finger poke never lands. Pass
 * `pointerEventsType="all"` to a panel that should be grabbable.
 */
const PRESS_ONLY = { deny: "grab" } as const;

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
    sound = true,
    onPointerDown,
    onPointerMove,
    children,
    ...props
}: ContainerProperties & {
    position?: ThreeElements["group"]["position"];
    rotation?: ThreeElements["group"]["rotation"];
    /** Draw the theme's page colour behind the content. Off leaves the scene visible through the panel. */
    background?: boolean;
    /** Make the panel sound when the panel appears. Panels that appear together share one. */
    sound?: boolean;
}) => {
    const theme = useTheme();
    const play = useSound();
    // Once, when the panel is first put in the scene.
    useEffect(() => {
        if (sound) {
            play("panel");
        }
    }, []);

    const dimRequests = useMemo(() => signal(0), []);
    // A colour passed straight to the panel counts as a background too.
    const hasBackground = background || props.backgroundColor !== undefined;
    const context = useMemo<PanelContextValue>(() => ({ dimRequests, background: hasBackground }), [dimRequests, hasBackground]);
    const dimDisplay = useMemo(() => computed(() => (dimRequests.value > 0 ? "flex" : "none")), [dimRequests]);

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
                pointerEventsType={PRESS_ONLY}
                {...props}
                // Every press on anything in the panel passes through here; open pop-ups it was not in close.
                onPointerDown={event => {
                    pressLanded(event);
                    // The panel's own handler, which uikit also accepts wrapped in a signal.
                    const own = typeof onPointerDown === "object" ? onPointerDown.value : onPointerDown;
                    if (typeof own === "function") {
                        own(event);
                    }
                }}
                // A finger poke is a press when the fingertip gets to the panel, which shows in its moves.
                onPointerMove={event => {
                    fingertipMoved(event);
                    const own = typeof onPointerMove === "object" ? onPointerMove.value : onPointerMove;
                    if (typeof own === "function") {
                        own(event);
                    }
                }}>
                <PanelContext.Provider value={context}>{children}</PanelContext.Provider>
                <Container positionType="absolute" inset={0} zIndex={LAYERS.dim} display={dimDisplay} backgroundColor="#000000" opacity={DIM_OPACITY} pointerEvents="none" />
            </Container>
        </group>
    );
};
