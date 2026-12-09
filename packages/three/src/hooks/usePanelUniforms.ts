import { useEffect, type RefObject } from "react";
import { effect, type ReadonlySignal } from "@preact/signals-core";
import type { VanillaCustom } from "@react-three/uikit";
import type { ShaderMaterial } from "three";

/**
 * Wires a uikit `Custom` element's own shader to the two things every Odyssey
 * panel shader needs from uikit: the laid-out size in pixels (`uSize`) and the
 * opacity it should draw at (`uOpacity`). Also disposes the material on unmount.
 */
export function usePanelUniforms(ref: RefObject<VanillaCustom | null>, alpha: number | ReadonlySignal<number>) {
    useEffect(() => {
        const element = ref.current;
        if (!element) {
            return;
        }
        const uniforms = (element.material as ShaderMaterial).uniforms;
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
        return () => (element?.material as ShaderMaterial | undefined)?.dispose();
    }, []);
}
