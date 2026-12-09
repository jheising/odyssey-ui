import type { Object3D } from "three";

/**
 * Closing pop-ups on a press anywhere else.
 *
 * Two things report presses. Every `Panel` reports a press on anything inside
 * it, with what was hit, so each open pop-up can tell at once whether the
 * press was its own. (`ScrollArea` reports too: a scrolling container keeps
 * presses to itself.) Presses that land nowhere on a panel (empty space, the
 * page's HTML, the app's own objects) are picked up by each open `Popup` from
 * the browser or headset event that caused them.
 */

/** The part of a pointer event that is used: what was hit, and the browser or headset event behind it. */
export interface LandedPress {
    object?: Object3D | null;
    nativeEvent?: unknown;
}

interface OpenPopup {
    /** The element holding the control and its pop-up; a press on anything inside it is the pop-up's own. */
    anchor: () => Object3D | null | undefined;
    dismiss: () => void;
}

const openPopups = new Set<OpenPopup>();
/** The events behind presses that landed on a panel; those were dealt with where they landed. */
const landedOnPanel = new WeakSet<object>();

const isWithin = (object: Object3D | null | undefined, ancestor: Object3D | null | undefined): boolean => {
    if (!ancestor) {
        return false;
    }
    for (let current = object; current; current = current.parent) {
        if (current === ancestor) {
            return true;
        }
    }
    return false;
};

/** An open pop-up joins the ones a press elsewhere closes. Returns the function that withdraws it. */
export function registerPopup(popup: OpenPopup): () => void {
    openPopups.add(popup);
    return () => {
        openPopups.delete(popup);
    };
}

/** A press landed on something in a panel: every open pop-up it was not in closes. `Panel` and `ScrollArea` call this. */
export function pressLanded(event: LandedPress): void {
    if (typeof event.nativeEvent === "object" && event.nativeEvent !== null) {
        landedOnPanel.add(event.nativeEvent);
    }
    for (const popup of [...openPopups]) {
        if (!isWithin(event.object, popup.anchor())) {
            popup.dismiss();
        }
    }
}

/** Whether the press a browser or headset event caused landed on a panel. */
export function didLandOnPanel(nativeEvent: object): boolean {
    return landedOnPanel.has(nativeEvent);
}

/** Closes every open pop-up (Dropdown lists and Menus). */
export function dismissPopups(): void {
    for (const popup of [...openPopups]) {
        popup.dismiss();
    }
}
