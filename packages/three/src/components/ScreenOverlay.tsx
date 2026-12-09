import React, { useEffect, useRef } from "react";
import { build, Container, VanillaCustom, type ContainerProperties, type CustomProperties } from "@react-three/uikit";
import { OverlayMaterial } from "../materials/OverlayMaterial";
import { usePanelUniforms } from "../hooks/usePanelUniforms";
import { LAYERS } from "../layers";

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
 * It never takes pointer events; controls underneath work as usual.
 */
export const ScreenOverlay = ({
    vignetteOpacity = 0.75,
    gridOpacity = 0.05,
    children,
    ...props
}: ContainerProperties & {
    /** Strength of the edge darkening, 0..1. */
    vignetteOpacity?: number;
    /** Strength of the grid, 0..1. */
    gridOpacity?: number;
}) => {
    const ref = useRef<OverlayPanelElement>(null);

    useEffect(() => {
        const uniforms = (ref.current?.material as OverlayMaterial | undefined)?.uniforms;
        if (!uniforms) {
            return;
        }
        uniforms.uVignetteOpacity.value = vignetteOpacity;
        uniforms.uGridOpacity.value = gridOpacity;
    }, [vignetteOpacity, gridOpacity]);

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
