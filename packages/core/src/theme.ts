export type ColorVariant = "primary" | "danger" | "success" | "info" | "warn";

export interface ThemeSettings {
    primaryColor: string;
    dangerColor: string;
    successColor: string;
    infoColor: string;
    warnColor: string;
    backgroundColor: string;
    /** Every layout length is a multiple of this, in pixels. */
    scale: number;
}

export const Themes: Record<string, ThemeSettings> = {
    Slate: {
        primaryColor: "#E1E3DF",
        dangerColor: "#bd2538",
        successColor: "#2B8962",
        infoColor: "#6384e7",
        warnColor: "#e3e78a",
        backgroundColor: "#1B3B5C",
        scale: 2.75
    },
    Dune: {
        primaryColor: "#d3cb98",
        dangerColor: "#bd2538",
        successColor: "#2B8962",
        infoColor: "#6384e7",
        warnColor: "#e3e78a",
        backgroundColor: "#151838",
        scale: 2.75
    }
};

export const DEFAULT_THEME = Themes.Slate;

/**
 * Measures of the default font (`assets/default-font.ttf`), as shares of the
 * font size. They are the font file's own figures, of 900 units to the em,
 * and change only if the font does.
 *
 * `capHeight` is how tall its capitals are. `lineHeight` is how tall a line of
 * it is where the renderer leaves that to the font (ascent plus descent).
 * `letterGap` is the space between letters: the font is monospaced and every
 * capital and figure sits at the left of its cell, so each is followed by this
 * much space, the last letter of a label included.
 */
export const FONT_METRICS = { capHeight: 700 / 900, lineHeight: 1109 / 900, letterGap: 100 / 900 } as const;

/** A theme resolved for one colour variant: the colours and pixel metrics every component draws with. */
export interface ResolvedTheme {
    settings: ThemeSettings;
    color: string;
    backgroundColor: string;
    borderWidth: number;
    innerPadding: number;
    controlMinHeight: number;
    fontSize: number;
    valueFontSize: number;
    subTitleFontSize: number;
    titleFontSize: number;
    /** Leg length of a chip's cut bottom-right corner. */
    notchSize: number;
    /** Distance between the diagonal stripes of the disabled/off hatch, measured across them. */
    hatchPeriod: number;
    /** Width of one hatch stripe, measured across it. */
    hatchStripeWidth: number;
}

export function resolveTheme(theme: ThemeSettings, options: { inverted?: boolean; colorVariant?: ColorVariant } = {}): ResolvedTheme {
    const variantColor = theme[`${options.colorVariant ?? "primary"}Color` as const];
    const defaultFontSize = theme.scale * 5;

    return {
        settings: theme,
        color: options.inverted ? theme.backgroundColor : variantColor,
        backgroundColor: options.inverted ? variantColor : theme.backgroundColor,
        borderWidth: theme.scale,
        innerPadding: theme.scale * 5,
        controlMinHeight: theme.scale * 22,
        fontSize: defaultFontSize,
        valueFontSize: defaultFontSize * 1.65,
        subTitleFontSize: defaultFontSize * 1.15,
        titleFontSize: defaultFontSize * 8,
        notchSize: theme.scale * 8,
        hatchPeriod: theme.scale * 4,
        hatchStripeWidth: theme.scale * 2.5
    };
}
