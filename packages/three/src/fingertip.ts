import { Vector3, type Object3D } from "three";

/**
 * Reading a finger poke.
 *
 * The pointer library says a fingertip is "down" from 3 cm off a surface, where
 * it may only be passing, and inside a scrolling list (which captures the
 * pointer) its down, up and distance stop tracking the finger at all. So a
 * touch is measured here, from where the tip is: it has reached a surface
 * within `TOUCH_REACH` of it, and let go once back out past `TOUCH_RELEASE`.
 */

/** A fingertip has reached a surface when it is this close, in metres. */
export const TOUCH_REACH = 0.01;
/** It has pulled back when it is this far out again. */
export const TOUCH_RELEASE = 0.02;
/** A fingertip that pressed and was not seen pulling back may press again after this long out of everything's sight. */
const FORGET_MS = 400;

export interface Point {
    x: number;
    y: number;
    z: number;
}

/** The parts of a pointer event that say where a fingertip is. */
export interface FingertipEvent {
    pointerType?: string;
    /** Where the fingertip is, in world space. */
    pointerPosition?: Point;
    /** The element whose handler is running. */
    currentObject?: Object3D | null;
}

const tip = new Vector3();
const facePoint = new Vector3();
const faceNormal = new Vector3();

/**
 * The gap between a fingertip and the face of the element handling the event,
 * in metres: negative once the tip is pushed through it, which is still a
 * finger pressing in. Undefined for any other kind of pointer.
 */
export function fingertipGap(event: FingertipEvent | undefined): number | undefined {
    const element = event?.currentObject;
    const at = event?.pointerPosition;
    if (event?.pointerType !== "touch" || !element || !at) {
        return undefined;
    }
    facePoint.setFromMatrixPosition(element.matrixWorld);
    faceNormal.set(0, 0, 1).transformDirection(element.matrixWorld);
    return tip.set(at.x, at.y, at.z).sub(facePoint).dot(faceNormal);
}

/** Whether a point in the world is in front of or behind a uikit element's face, however far. */
export function isOverElement(element: Object3D, at: Point): boolean {
    // An element's own space runs from -0.5 to 0.5 across its face.
    element.worldToLocal(tip.set(at.x, at.y, at.z));
    return Math.abs(tip.x) <= 0.5 && Math.abs(tip.y) <= 0.5;
}

// Where each fingertip was last seen. A control only hears of a fingertip that
// is over it, so to tell where one went after leaving, the controls and panels
// pool what they see.
const sightings = new Map<number, Point & { count: number }>();
let sightingCount = 0;

/** Notes where a fingertip is. Controls and panels call this with every move of one they see. */
export function sawFingertip(id: number, at: Point): void {
    sightings.set(id, { x: at.x, y: at.y, z: at.z, count: ++sightingCount });
}

/** A mark for `fingertipSince`: sightings after this moment count as later. */
export function sightingMark(): number {
    return sightingCount;
}

/** Where a fingertip was last seen, if it has been seen since `mark`. */
export function fingertipSince(id: number, mark: number): Point | undefined {
    const seen = sightings.get(id);
    return seen !== undefined && seen.count > mark ? seen : undefined;
}

// Fingertips that have reached a control and not yet pulled clear, with when
// each was last seen. One push presses one control once: not a second control
// slid onto, nor whatever is behind a list that the press closed.
const spent = new Map<number, number>();

/** A fingertip has reached a control: it presses nothing else until it has pulled back. */
export function spendFingertip(id: number): void {
    spent.set(id, performance.now());
}

/** Notes a sighting of a fingertip and whether it has `pulledBack` clear of the surface. Returns whether it may press. */
export function fingertipIsFree(id: number, pulledBack: boolean): boolean {
    const seen = spent.get(id);
    if (seen === undefined) {
        return true;
    }
    const now = performance.now();
    if (pulledBack || now - seen > FORGET_MS) {
        spent.delete(id);
        return true;
    }
    spent.set(id, now);
    return false;
}
