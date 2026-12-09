import type { Object3D } from "three";
import { fingertipGap, fingertipIsFree, sawFingertip, TOUCH_REACH, TOUCH_RELEASE, type Point } from "./fingertip";

/**
 * Closing pop-ups on a press anywhere else.
 *
 * Two things report presses. Every `Panel` reports a press on anything inside
 * it, with what was hit, so each open pop-up can tell at once whether the
 * press was its own. (`ScrollArea` reports too: a scrolling container keeps
 * presses to itself.) Presses that land nowhere on a panel (empty space, the
 * page's HTML, the app's own objects) are picked up by each open `Popup` from
 * the browser or headset event that caused them.
 *
 * A finger poke is reported apart from the rest, when the fingertip reaches a
 * surface: its pointer "down" only means it is near one (see `fingertip.ts`).
 */

/** The part of a pointer event that is used: what was hit, and the browser or headset event behind it. */
export interface LandedPress {
    object?: Object3D | null;
    nativeEvent?: unknown;
    pointerType?: string;
}

/** The part of a fingertip's pointer event that is used. */
export interface FingertipMove {
    pointerType?: string;
    pointerId?: number;
    object?: Object3D | null;
    /** How far the fingertip is from what it is over, in metres. */
    distance?: number;
    /** Where the fingertip is, in world space. */
    pointerPosition?: Point;
    /** The element whose handler is running: the panel. */
    currentObject?: Object3D | null;
}

interface OpenPopup {
    /** The element holding the control and its pop-up; a press on anything inside it is the pop-up's own. */
    anchor: () => Object3D | null | undefined;
    /** Whether a point in the world is in front of or behind the pop-up's face. */
    covers: (at: Point) => boolean;
    dismiss: () => void;
}

const openPopups = new Set<OpenPopup>();
/** The events behind presses that landed on a panel; those were dealt with where they landed. */
const landedOnPanel = new WeakSet<object>();
/** Fingertips touching a panel that have been reported and have not pulled back since. */
const touchingFingertips = new Set<number>();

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
    if (event.pointerType === "touch") {
        return;
    }
    if (typeof event.nativeEvent === "object" && event.nativeEvent !== null) {
        landedOnPanel.add(event.nativeEvent);
    }
    for (const popup of [...openPopups]) {
        if (!isWithin(event.object, popup.anchor())) {
            popup.dismiss();
        }
    }
}

/**
 * A fingertip reached something in a panel: every open pop-up it was not in
 * closes. A finger pushed through a pop-up reaches the panel behind it, which is
 * still a press on the pop-up, so one that covers the fingertip stays open.
 */
export function fingertipLanded(object: Object3D | null | undefined, at: Point | undefined): void {
    for (const popup of [...openPopups]) {
        if (!isWithin(object, popup.anchor()) && !(at && popup.covers(at))) {
            popup.dismiss();
        }
    }
}

/**
 * A fingertip moved over a panel. `Panel` calls this: it keeps track of the
 * fingertip for the controls, and reports it once when it reaches the panel.
 */
export function fingertipMoved(event: FingertipMove): void {
    if (event.pointerType !== "touch") {
        return;
    }
    const id = event.pointerId ?? -1;
    // To whatever in the panel is nearest, a floating list included.
    const gap = event.distance ?? Infinity;
    if (event.pointerPosition) {
        sawFingertip(id, event.pointerPosition);
    }
    // Clear of everything, and on the near side: a finger pushed through the panel has not pulled back.
    fingertipIsFree(id, gap > TOUCH_RELEASE && (fingertipGap(event) ?? 0) > 0);
    if (gap > TOUCH_RELEASE) {
        touchingFingertips.delete(id);
    } else if (gap <= TOUCH_REACH && !touchingFingertips.has(id)) {
        touchingFingertips.add(id);
        fingertipLanded(event.object, event.pointerPosition);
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
