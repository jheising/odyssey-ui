import { createContext, Fragment, PropsWithChildren, Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useThree } from "@react-three/fiber";
import { useTTF, type FontFamilies, type TTFInput } from "@react-three/uikit";
import { DEFAULT_THEME, Themes } from "odyssey-ui-core";
import type { ColorVariant, ThemeSettings } from "odyssey-ui-core";
import fontUrl from "odyssey-ui-core/assets/default-font.ttf?url";
import type { FeedbackSettings } from "./feedback";
import { prepareSounds, type SoundSettings } from "./sound";

export { Themes };
export type { ColorVariant, ThemeSettings };

export const FONT_FAMILY = "odyssey";

/**
 * World metres per layout pixel. Layout uses the same pixel values as the React
 * Native package; this decides how big those pixels are in the room. 0.0015
 * makes base text about 2 cm tall, sized for reading at roughly 1 m.
 */
export const DEFAULT_PIXEL_SIZE = 0.0015;

// Module-level so the suspense cache sees the same key on every render.
const FONT_INPUT: TTFInput = [
    {
        url: fontUrl,
        charset: " ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!?.,;:'\"()-[]{}@#$%&*+=/\\<>°_|",
        textureSize: [1024, 1024]
    }
];

/** The parts of a generated bitmap font that vertical centring needs. */
interface BitmapFont {
    info: { size: number };
    common: { lineHeight: number };
    chars: Array<{ char: string; height: number; yoffset: number }>;
}

/**
 * uikit centres a font's em box in the line, not its letters. This font's
 * capitals sit in the upper part of that box, with empty descender space
 * below, so upper-case labels look high inside buttons and fields. Shifting
 * every glyph by the same amount puts the capitals in the middle of the line.
 */
function centerCapitals<T extends BitmapFont>(font: T): T {
    const reference = font.chars.find(glyph => glyph.char === "H") ?? font.chars.find(glyph => glyph.char === "0");
    if (!reference) {
        return font;
    }

    const { size } = font.info;
    // uikit measures a glyph's top from the top of the em box as `yoffset - (lineHeight - size)`.
    const capitalCenter = reference.yoffset - (font.common.lineHeight - size) + reference.height / 2;
    const shift = size / 2 - capitalCenter;

    return { ...font, chars: font.chars.map(glyph => ({ ...glyph, yoffset: glyph.yoffset + shift })) };
}

export interface ThemeContextValue {
    settings: ThemeSettings;
    fontFamilies: FontFamilies;
    pixelSize: number;
    /** Read when a control is hovered or pressed. A ref, so changing it re-renders nothing. */
    feedback: RefObject<FeedbackSettings | undefined>;
    /** Read when something is about to make a sound (see `useSound`). A ref, for the same reason. */
    sound: RefObject<boolean | SoundSettings | undefined>;
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export interface ThemeProps extends PropsWithChildren {
    theme?: ThemeSettings;
    /** World metres per layout pixel. Defaults to `DEFAULT_PIXEL_SIZE`. */
    pixelSize?: number;
    /** Controller vibration and a hook for sounds when controls are hovered and pressed. */
    feedback?: FeedbackSettings;
    /**
     * The interface's own sounds, such as the one a panel makes when it
     * appears. On by default; `false` silences everything under this theme,
     * and an object sets the volume.
     */
    sound?: boolean | SoundSettings;
    /**
     * Start the interface afresh when a VR or AR session begins, so it powers
     * up around the viewer as it did on the page. Everything under the theme
     * is mounted again: entry animations and the panel sound replay, and state
     * kept in the components below is reset. On by default.
     */
    restartInXR?: boolean;
}

const ThemeInner = (props: ThemeProps) => {
    // Builds the distance-field atlas from the TTF in a worker and suspends until it is ready.
    const generated = useTTF(FONT_INPUT);

    const fontFamilies = useMemo(() => {
        // The generator keys the result by the name inside the TTF; re-key it to ours.
        const [weights] = Object.values(generated);
        const [font] = Object.values(weights ?? {});
        const centered = typeof font === "object" ? centerCapitals(font) : font;
        return { [FONT_FAMILY]: { normal: centered } } as unknown as FontFamilies;
    }, [generated]);

    const feedback = useRef(props.feedback);
    feedback.current = props.feedback;

    const sound = useRef(props.sound);
    sound.current = props.sound;

    // Loads the sound file ahead of the first sound. Nothing is fetched while sounds are off.
    const soundOn = props.sound !== false;
    useEffect(() => {
        if (soundOn) {
            prepareSounds();
        }
    }, [soundOn]);

    // Counts the sessions entered. As the key of everything below, a new session mounts it all again.
    const gl = useThree(state => state.gl);
    const restartInXR = props.restartInXR ?? true;
    const [session, setSession] = useState(0);
    useEffect(() => {
        if (!restartInXR) {
            return;
        }
        const onSessionStart = () => setSession(count => count + 1);
        gl.xr.addEventListener("sessionstart", onSessionStart);
        return () => gl.xr.removeEventListener("sessionstart", onSessionStart);
    }, [gl, restartInXR]);

    const value = useMemo<ThemeContextValue>(
        () => ({
            settings: props.theme ?? DEFAULT_THEME,
            fontFamilies,
            pixelSize: props.pixelSize ?? DEFAULT_PIXEL_SIZE,
            feedback,
            sound
        }),
        [fontFamilies, props.theme, props.pixelSize]
    );

    return (
        <ThemeContext.Provider value={value}>
            <Fragment key={session}>{props.children}</Fragment>
        </ThemeContext.Provider>
    );
};

/** Renders nothing until the font is ready, matching the React Native `Theme`. */
export const Theme = (props: ThemeProps) => (
    <Suspense fallback={null}>
        <ThemeInner {...props} />
    </Suspense>
);
