import React, { useContext, useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Container, type ContainerProperties, type VanillaContainer } from "@react-three/uikit";
import { useTheme } from "../hooks/useTheme";
import { LAYERS } from "../layers";
import { isOverElement } from "../fingertip";
import { didLandOnPanel, registerPopup } from "../outsidePress";
import { PanelContext } from "./Panel";

/** Pixels an open pop-up floats toward the viewer. */
const POPUP_LIFT = 12;
/**
 * Frames to wait before deciding a press landed on no panel. The pointer
 * system hands a browser press to the scene on the next frame, so by the
 * second one a panel has reported it if it was going to.
 */
const SETTLE_FRAMES = 2;

/**
 * A layer that opens under a control: Dropdown's list and Menu's are both
 * this. Render it, while open, as the last child of a `positionType="relative"`
 * container that also holds the control.
 *
 * It floats a little toward the viewer and the rest of its `Panel` dims behind
 * it. A press anywhere but on it or its control calls `onDismiss`: on another
 * control (which is pressed as usual), another panel, empty space or the page
 * around the scene. Close it there.
 */
export const Popup = ({
    onDismiss,
    align = "stretch",
    dim = true,
    children,
    ...props
}: ContainerProperties & {
    onDismiss?: () => void;
    /** `"stretch"` matches the control's width. `"start"` and `"end"` hang from that edge; give those a `minWidth`, or they too are only as wide as the control. */
    align?: "stretch" | "start" | "end";
    /** Dim the rest of the panel while open. */
    dim?: boolean;
}) => {
    const theme = useTheme();
    const panel = useContext(PanelContext);
    const gl = useThree(state => state.gl);
    const invalidate = useThree(state => state.invalidate);
    const layer = useRef<VanillaContainer>(null);
    const dismiss = useRef(onDismiss);
    dismiss.current = onDismiss;
    /** Presses seen by the browser or headset, waiting to see whether a panel reports them. */
    const unsettled = useRef<Array<{ cause: object; frames: number }>>([]);

    useEffect(() => {
        if (!dim || !panel) {
            return;
        }
        panel.dimRequests.value++;
        return () => {
            panel.dimRequests.value--;
        };
    }, [dim, panel]);

    // Presses on panels: reported by the panel, with what was hit.
    useEffect(
        () =>
            registerPopup({
                anchor: () => layer.current?.parent,
                covers: at => layer.current != null && isOverElement(layer.current, at),
                dismiss: () => dismiss.current?.()
            }),
        []
    );

    // Presses anywhere at all: the mouse or a touch on the page, a trigger or pinch in a headset.
    useEffect(() => {
        const onPress = (event: Event) => {
            unsettled.current.push({ cause: event, frames: 0 });
            invalidate();
        };
        // In a headset the page is not what is being pressed: a mouse press there is
        // somebody working a desktop VR emulator's controls, not a press in the scene.
        const onPagePress = (event: Event) => {
            if (!gl.xr.isPresenting) {
                onPress(event);
            }
        };
        let session: XRSession | null = null;
        const leaveSession = () => {
            session?.removeEventListener("selectstart", onPress);
            session = null;
        };
        const joinSession = () => {
            leaveSession();
            session = gl.xr.getSession();
            session?.addEventListener("selectstart", onPress);
        };

        window.addEventListener("pointerdown", onPagePress, true);
        gl.xr.addEventListener("sessionstart", joinSession);
        gl.xr.addEventListener("sessionend", leaveSession);
        joinSession();
        return () => {
            window.removeEventListener("pointerdown", onPagePress, true);
            gl.xr.removeEventListener("sessionstart", joinSession);
            gl.xr.removeEventListener("sessionend", leaveSession);
            leaveSession();
        };
    }, [gl, invalidate]);

    useFrame(() => {
        if (unsettled.current.length === 0) {
            return;
        }
        let landedNowhere = false;
        unsettled.current = unsettled.current.filter(press => {
            if (++press.frames < SETTLE_FRAMES) {
                return true;
            }
            // A press on a panel was dealt with there, whether it was this pop-up's own or not.
            landedNowhere ||= !didLandOnPanel(press.cause);
            return false;
        });
        if (landedNowhere) {
            dismiss.current?.();
        } else if (unsettled.current.length > 0) {
            invalidate();
        }
    });

    return (
        <Container
            ref={layer}
            positionType="absolute"
            positionTop="100%"
            positionLeft={align === "end" ? undefined : 0}
            positionRight={align === "start" ? undefined : 0}
            zIndex={LAYERS.popup}
            flexDirection="column"
            paddingTop={theme.settings.scale * 2}
            transformTranslateZ={POPUP_LIFT}
            {...props}>
            {children}
        </Container>
    );
};
