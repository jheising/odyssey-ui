import { useContext } from "react";
import type { FontFamilies } from "@react-three/uikit";
import { resolveTheme } from "odyssey-ui-core";
import type { ResolvedTheme } from "odyssey-ui-core";
import { ColorVariant, ThemeContext } from "../Theme";

/** The same colours and pixel metrics as the React Native `useTheme`, plus what only the 3D renderer needs. */
export function useTheme(props: { inverted?: boolean; colorVariant?: ColorVariant } = {}): ResolvedTheme & {
    fontFamilies: FontFamilies;
    /** World metres per layout pixel. */
    pixelSize: number;
} {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error("Odyssey UI components must be rendered inside <Theme>.");
    }

    return {
        ...resolveTheme(context.settings, props),
        fontFamilies: context.fontFamilies,
        pixelSize: context.pixelSize
    };
}
