import { useContext } from "react";
import { resolveTheme } from "odyssey-ui-core";
import type { ResolvedTheme } from "odyssey-ui-core";
import { ColorVariant, ThemeContext } from "../Theme";

export function useTheme(props: {
    inverted?: boolean,
    colorVariant?: ColorVariant
} = {}): ResolvedTheme {
    return resolveTheme(useContext(ThemeContext), props);
}
