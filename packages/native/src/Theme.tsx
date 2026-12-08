import { createContext, PropsWithChildren } from "react";
import { useFonts } from "expo-font";
import { DEFAULT_THEME, Themes } from "odyssey-ui-core";
import type { ColorVariant, ThemeSettings } from "odyssey-ui-core";

export { Themes };
export type { ColorVariant, ThemeSettings };

export const ThemeContext = createContext<ThemeSettings>(DEFAULT_THEME);

export interface ThemeProps extends PropsWithChildren {
    theme?: ThemeSettings;
}

export const Theme = (props: ThemeProps) => {
    const [fontsLoaded, error] = useFonts({
        "odyssey": require("odyssey-ui-core/assets/default-font.ttf")
    });

    if (!fontsLoaded) {
        return null;
    }

    return <ThemeContext.Provider value={props.theme ?? DEFAULT_THEME}>
        {props.children}
    </ThemeContext.Provider>;
};
