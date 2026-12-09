import { signal, type ReadonlySignal } from "@preact/signals-core";
import { useFrame } from "@react-three/fiber";
import { beatOpacityAt } from "odyssey-ui-core";

// One signal for the whole scene: every lamp and veil that beats reads it, so they beat together.
const beat = signal(1);

/**
 * The opacity of whatever is beating right now: full, then dimmed, on a steady
 * loop. Pass `false` while nothing here needs it.
 */
export function useBeat(active: boolean = true): ReadonlySignal<number> {
    useFrame(state => {
        if (active) {
            beat.value = beatOpacityAt(state.clock.elapsedTime * 1000);
        }
    });
    return beat;
}
