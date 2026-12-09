import React, { useEffect, useRef } from "react";
import { effect, type ReadonlySignal } from "@preact/signals-core";
import { build, VanillaCustom, type CustomProperties } from "@react-three/uikit";
import { ArcMaterial } from "../materials/ArcMaterial";
import { usePanelUniforms } from "../hooks/usePanelUniforms";

/** A uikit panel drawn by `ArcMaterial`. */
class ArcPanelElement extends VanillaCustom {
    constructor(properties?: any, classes?: any, config?: any) {
        super(properties, classes, { ...config, material: new ArcMaterial() });
    }
}

const ArcPanelBase = build<ArcPanelElement, CustomProperties>(ArcPanelElement as unknown as { new (): ArcPanelElement }, "ArcPanel");

const DEGREES = Math.PI / 180;

export interface ArcPanelProps extends CustomProperties {
    color: string;
    /** Radius in pixels of the ring's centre line. */
    radius: number;
    /** Thickness in pixels of the filled part. */
    fillWidth: number;
    /** Thickness in pixels of the faint track behind it. */
    trackWidth: number;
    /** Opacity of the track, 0..1. */
    trackOpacity?: number;
    /** Where the arc starts, in degrees clockwise from 12 o'clock. */
    rotation?: number;
    /** How far the arc extends from its start, in degrees. 360 is a full ring. */
    sweepAngle?: number;
    /** Percent of the arc that is filled, 0..100. A signal animates without re-rendering React. */
    fill: number | ReadonlySignal<number>;
    alpha?: number | ReadonlySignal<number>;
}

export const ArcPanel = ({ color, radius, fillWidth, trackWidth, trackOpacity = 1, rotation = 0, sweepAngle = 360, fill, alpha = 1, ...props }: ArcPanelProps) => {
    const ref = useRef<ArcPanelElement>(null);

    useEffect(() => {
        const uniforms = (ref.current?.material as ArcMaterial | undefined)?.uniforms;
        if (!uniforms) {
            return;
        }
        uniforms.uColor.value.set(color);
        uniforms.uRadius.value = radius;
        uniforms.uFillWidth.value = fillWidth;
        uniforms.uTrackWidth.value = trackWidth;
        uniforms.uTrackOpacity.value = trackOpacity;
        uniforms.uRotation.value = rotation * DEGREES;
        uniforms.uSweep.value = sweepAngle * DEGREES;
    }, [color, radius, fillWidth, trackWidth, trackOpacity, rotation, sweepAngle]);

    useEffect(() => {
        const uniforms = (ref.current?.material as ArcMaterial | undefined)?.uniforms;
        if (!uniforms) {
            return;
        }
        return effect(() => {
            const percent = typeof fill === "number" ? fill : fill.value;
            uniforms.uFill.value = Math.max(Math.min(percent, 100), 0) / 100;
        });
    }, [fill]);

    usePanelUniforms(ref, alpha);

    return <ArcPanelBase ref={ref} {...props} />;
};
