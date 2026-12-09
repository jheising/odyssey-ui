import React, { createContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals-core";
import { Container, type ContainerProperties, type VanillaContainer } from "@react-three/uikit";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { CRT, crtAt } from "odyssey-ui-core";
import type { Group } from "three";
import { FONT_FAMILY } from "../Theme";
import { useSound } from "../hooks/useSound";
import { useTheme } from "../hooks/useTheme";
import { LAYERS } from "../layers";
import { fingertipMoved, pressLanded } from "../outsidePress";

/** The React Native dropdown dims the screen behind its list with `#00000055`. */
const DIM_OPACITY = 0x55 / 0xff;

/** The scale a screen starts from when it switches on. Not zero, which uikit cannot place a pointer on. */
const SMALLEST = 0.001;
/** The most one frame moves the switch-on along, so a slow first frame does not skip it. */
const MAX_STEP_MS = 50;

/** What a panel offers the controls inside it. */
export interface PanelContextValue {
    /** How many open pop-ups (see `Popup`) want the panel dimmed. The panel dims while this is above zero. */
    dimRequests: Signal<number>;
    /** Whether the panel has a colour behind its content: a screen, rather than controls floating in the scene. */
    background: boolean;
    /**
     * False while a screen is still switching on. The content is laid out but
     * hidden until then, and its entry animations wait (see `usePanelFrame`).
     */
    ready: ReadonlySignal<boolean>;
    /**
     * Whether the panel has first loaded: its screen is up or, with no screen,
     * it is in the scene. What appears before then is part of the panel
     * arriving and makes no sound of its own; what appears after does.
     */
    loaded: { readonly current: boolean };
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
 * A panel with a background is a screen, and switches on like a cathode-ray
 * tube when it first appears: a bright line opens across the middle, then the
 * screen opens up and down from it. Only then does its content load in. A
 * panel without one has nothing to switch on, and its content loads at once.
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
    const dimDisplay = useMemo(() => computed(() => (dimRequests.value > 0 ? "flex" : "none")), [dimRequests]);

    // Decided when the panel appears: a screen switches on, anything else is ready at once.
    const [switchesOn] = useState(hasBackground);
    const ready = useMemo(() => signal(!switchesOn), []);
    const glow = useMemo(() => signal(1), []);
    const visibility = useMemo(() => computed(() => (ready.value ? "visible" : "hidden")), [ready]);
    const screenDisplay = useMemo(() => computed(() => (ready.value ? "none" : "flex")), [ready]);
    const loaded = useRef(false);
    const context = useMemo<PanelContextValue>(() => ({ dimRequests, background: hasBackground, ready, loaded }), [dimRequests, hasBackground, ready]);

    // With no screen to switch on, the panel has loaded once it is in the scene. An effect
    // runs after those of the content it arrived with, so that content still sees it loading.
    useEffect(() => {
        if (!switchesOn) {
            loaded.current = true;
        }
    }, []);

    const group = useRef<Group>(null);
    const root = useRef<VanillaContainer>(null);
    const switchOn = useRef({ elapsedMs: 0 });

    // Before the first frame is drawn, so the screen is never seen at full size first.
    useLayoutEffect(() => {
        if (!ready.peek()) {
            group.current?.scale.set(SMALLEST, SMALLEST, 1);
        }
    }, []);

    useFrame((_, delta) => {
        if (ready.peek() || !group.current) {
            return;
        }
        // The line's thickness is a share of the panel's height, known once the content is laid out.
        const height = root.current?.size.peek()?.[1];
        if (!height) {
            return;
        }
        switchOn.current.elapsedMs += Math.min(delta * 1000, MAX_STEP_MS);
        const screen = crtAt(switchOn.current.elapsedMs);
        const line = Math.min(1, CRT.linePx / height);
        group.current.scale.set(Math.max(SMALLEST, screen.width), line + (1 - line) * screen.height, 1);
        glow.value = screen.glow;
        if (screen.done) {
            ready.value = true;
            loaded.current = true;
        }
    });

    return (
        <group ref={group} position={position} rotation={rotation}>
            <Container
                ref={root}
                // Hides the panel and, by inheritance, everything in it, while it stays laid out.
                visibility={visibility}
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
                {/* The screen while it switches on: its own colour under a glow that fades. Shown though the panel is hidden. */}
                {switchesOn && (
                    <Container positionType="absolute" inset={0} display={screenDisplay} visibility="visible" backgroundColor={props.backgroundColor ?? theme.backgroundColor} pointerEvents="none">
                        <Container positionType="absolute" inset={0} backgroundColor={theme.color} opacity={glow} />
                    </Container>
                )}
            </Container>
        </group>
    );
};
