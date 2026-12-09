import React, { useContext, useEffect, useRef } from "react";
import { Container, type ContainerProperties } from "@react-three/uikit";
import { useTheme } from "../hooks/useTheme";
import { LAYERS } from "../layers";
import { PanelContext } from "./Panel";

/** Pixels an open pop-up floats toward the viewer. */
const POPUP_LIFT = 12;
/** How far, in pixels, the invisible "press anywhere else to close" area reaches around the pop-up. */
const DISMISS_REACH = 5000;

/**
 * A layer that opens under a control: Dropdown's list and Menu's are both
 * this. Render it, while open, as the last child of a `positionType="relative"`
 * container that also holds the control.
 *
 * It floats a little toward the viewer, the rest of its `Panel` dims behind
 * it, and a press anywhere else calls `onDismiss`.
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
    const dismissPressed = useRef(false);

    useEffect(() => {
        if (!dim || !panel) {
            return;
        }
        panel.dimRequests.value++;
        return () => {
            panel.dimRequests.value--;
        };
    }, [dim, panel]);

    return (
        <>
            {/* Invisible, and in front of everything but the pop-up: a press here closes it. */}
            <Container
                positionType="absolute"
                inset={-DISMISS_REACH}
                zIndex={LAYERS.popupDismiss}
                onPointerDown={() => {
                    dismissPressed.current = true;
                }}
                onPointerUp={() => {
                    if (dismissPressed.current) {
                        onDismiss?.();
                    }
                    dismissPressed.current = false;
                }}
            />
            <Container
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
        </>
    );
};
