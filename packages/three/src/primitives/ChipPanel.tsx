import React, { useEffect, useRef } from "react";
import type { ReadonlySignal } from "@preact/signals-core";
import { build, VanillaCustom, type CustomProperties } from "@react-three/uikit";
import { ChipMaterial } from "../materials/ChipMaterial";
import { usePanelUniforms } from "../hooks/usePanelUniforms";

export type ChipPanelVariant = "fill" | "outline" | "hatch";

/** A uikit panel drawn by `ChipMaterial` instead of uikit's batched rectangle shader. */
class ChipPanelElement extends VanillaCustom {
    constructor(properties?: any, classes?: any, config?: any) {
        super(properties, classes, { ...config, material: new ChipMaterial() });
    }
}

const ChipPanelBase = build<ChipPanelElement, CustomProperties>(ChipPanelElement as unknown as { new (): ChipPanelElement }, "ChipPanel");

export interface ChipPanelProps extends CustomProperties {
    color: string;
    variant: ChipPanelVariant;
    /** Outline thickness in pixels; only drawn for the `outline` variant. */
    borderWidth?: number;
    /** Leg length in pixels of the cut bottom-right corner. 0 leaves a plain rectangle. */
    notch?: number;
    hatchPeriod?: number;
    hatchWidth?: number;
    /** A signal animates without re-rendering React. */
    alpha?: number | ReadonlySignal<number>;
}

export const ChipPanel = ({ color, variant, borderWidth = 0, notch = 0, hatchPeriod = 11, hatchWidth = 6.875, alpha = 1, ...props }: ChipPanelProps) => {
    const ref = useRef<ChipPanelElement>(null);

    useEffect(() => {
        const uniforms = (ref.current?.material as ChipMaterial | undefined)?.uniforms;
        if (!uniforms) {
            return;
        }
        uniforms.uColor.value.set(color);
        uniforms.uFill.value = variant === "fill" ? 1 : 0;
        uniforms.uHatch.value = variant === "hatch" ? 1 : 0;
        uniforms.uBorder.value = variant === "outline" ? borderWidth : 0;
        uniforms.uNotch.value = notch;
        uniforms.uHatchPeriod.value = hatchPeriod;
        uniforms.uHatchWidth.value = hatchWidth;
    }, [color, variant, borderWidth, notch, hatchPeriod, hatchWidth]);

    usePanelUniforms(ref, alpha);

    return <ChipPanelBase ref={ref} {...props} />;
};
