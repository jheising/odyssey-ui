import { useCallback, useContext } from "react";
import { ThemeContext } from "../Theme";
import { playSound, type SoundName } from "../sound";

/**
 * Returns a function that plays one of the interface sounds, unless the
 * `Theme` above has `sound={false}`. The function is stable, so it is safe in
 * effect dependencies.
 */
export function useSound(): (name: SoundName) => void {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error("Odyssey UI components must be rendered inside <Theme>.");
    }

    const { sound } = context;
    return useCallback(
        (name: SoundName) => {
            const setting = sound.current ?? true;
            if (setting !== false) {
                playSound(name, setting === true ? undefined : setting.volume);
            }
        },
        [sound]
    );
}
