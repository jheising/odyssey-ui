import React, { useEffect, useRef } from "react";
import { effect, type ReadonlySignal } from "@preact/signals-core";
import { build, VanillaCustom, type CustomProperties } from "@react-three/uikit";
import { ChipMaterial } from "../materials/ChipMaterial";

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

    useEffect(() => {
        const element = ref.current;
        if (!element) {
            return;
        }
        const uniforms = (element.material as ChipMaterial).uniforms;
        // Layout size and opacity both arrive as signals, so they update the
        // shader directly, outside React.
        return effect(() => {
            const size = element.size.value;
            if (size) {
                uniforms.uSize.value.set(size[0], size[1]);
            }
            // uikit applies its inherited `opacity` to its own panels and text. This
            // shader is ours, so it has to pick that value up itself, or a blink on
            // an ancestor would fade the label and leave the shape behind it solid.
            const inherited = Number(element.properties.value.opacity ?? 1);
            const own = typeof alpha === "number" ? alpha : alpha.value;
            uniforms.uOpacity.value = (Number.isFinite(inherited) ? inherited : 1) * own;
        });
    }, [alpha]);

    useEffect(() => {
        const element = ref.current;
        return () => (element?.material as ChipMaterial | undefined)?.dispose();
    }, []);

    return <ChipPanelBase ref={ref} {...props} />;
};
