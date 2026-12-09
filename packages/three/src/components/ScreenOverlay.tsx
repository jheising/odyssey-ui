import React, { useContext, useEffect, useRef } from "react";
import { build, Container, VanillaCustom, type ContainerProperties, type CustomProperties } from "@react-three/uikit";
import { OverlayMaterial } from "../materials/OverlayMaterial";
import { usePanelUniforms } from "../hooks/usePanelUniforms";
import { LAYERS } from "../layers";
import { PanelContext } from "../primitives/Panel";

/** A uikit panel drawn by `OverlayMaterial`. */
class OverlayPanelElement extends VanillaCustom {
    constructor(properties?: any, classes?: any, config?: any) {
        super(properties, classes, { ...config, material: new OverlayMaterial() });
    }
}

const OverlayPanelBase = build<OverlayPanelElement, CustomProperties>(OverlayPanelElement as unknown as { new (): OverlayPanelElement }, "OverlayPanel");

/**
 * Darkened edges and a fine grid over a screen of content.
 *
 * With children it wraps them, as the React Native `ScreenOverlay` wraps a
 * screen. With none it covers its parent, so as the last child of a `Panel` it
 * covers the whole panel, padding included.
 *
 * The darkened edges are the border of a CRT monitor, so they are drawn only
 * on a panel that has a background. On a `Panel` with `background={false}`,
 * whose controls float in the scene, the overlay is the grid alone.
 *
 * It never takes pointer events; controls underneath work as usual.
 */
export const ScreenOverlay = ({
    vignetteOpacity = 0.75,
    gridOpacity = 0.05,
    children,
    ...props
}: ContainerProperties & {
    /** Strength of the edge darkening, 0..1. Not drawn on a panel without a background. */
    vignetteOpacity?: number;
    /** Strength of the grid, 0..1. */
    gridOpacity?: number;
}) => {
    const ref = useRef<OverlayPanelElement>(null);
    // Outside a `Panel` there is no telling, so the edges are drawn as asked.
    const onScreen = useContext(PanelContext)?.background ?? true;

    useEffect(() => {
        const uniforms = (ref.current?.material as OverlayMaterial | undefined)?.uniforms;
        if (!uniforms) {
            return;
        }
        uniforms.uVignetteOpacity.value = onScreen ? vignetteOpacity : 0;
        uniforms.uGridOpacity.value = gridOpacity;
    }, [vignetteOpacity, gridOpacity, onScreen]);

    usePanelUniforms(ref, 1);

    const overlay = <OverlayPanelBase ref={ref} positionType="absolute" inset={0} zIndex={LAYERS.screen} pointerEvents="none" />;

    if (children === undefined) {
        return overlay;
    }

    return (
        <Container positionType="relative" flexDirection="column" {...props}>
            {children}
            {overlay}
        </Container>
    );
};
