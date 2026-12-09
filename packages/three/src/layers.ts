/**
 * Draw order inside a panel, lowest first, for uikit's `zIndex`.
 *
 * uikit draws by nesting depth and element type rather than by the order
 * things are written in, so anything meant to lie over other content has to
 * say so with one of these. Children inherit their parent's layer.
 *
 * The steps are fractions on purpose. uikit also brings an element this many
 * centimetres closer when it works out what a pointer is touching, and a
 * fingertip counts as pressing at three centimetres; whole numbers would have
 * a pop-up pressed while the finger was still well short of it.
 */
export const LAYERS = {
    content: 0,
    /** Marks and veils laid over the content they belong to. */
    overlay: 0.1,
    /** What sits on top of an overlay, such as a veil's message. */
    overlayContent: 0.2,
    /** The dimming behind an open pop-up. */
    dim: 0.3,
    /** The invisible area behind a pop-up that closes it when pressed. */
    popupDismiss: 0.4,
    popup: 0.5,
    /** The screen's grid and darkened edges, over everything. */
    screen: 0.6
} as const;
