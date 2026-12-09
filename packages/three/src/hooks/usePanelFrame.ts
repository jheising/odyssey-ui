import { useContext } from "react";
import { useFrame, type RootState } from "@react-three/fiber";
import { PanelContext } from "../primitives/Panel";

/**
 * `useFrame` for the animations that bring content on: blinks, counts and
 * tweens. It does not run while the panel around it is still switching on, so
 * they all start once the screen is up. Outside a panel it always runs.
 */
export function usePanelFrame(callback: (state: RootState, delta: number) => void): void {
    const ready = useContext(PanelContext)?.ready;
    useFrame((state, delta) => {
        if (ready && !ready.peek()) {
            return;
        }
        callback(state, delta);
    });
}
