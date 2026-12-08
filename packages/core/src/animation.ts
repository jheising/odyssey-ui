/**
 * The blink that brings an element on screen: it waits, snaps on, then
 * flickers off and on a few times. With no explicit delay each element picks a
 * random one, so a screen of them powers up out of step.
 */
export const BLINK = {
    /** Upper bound of the random start delay. */
    maxRandomDelayMs: 1500,
    /** Time to go from invisible to fully visible once the delay has passed. */
    appearMs: 10,
    /** Time for each half of a flicker: visible to invisible, or back. */
    flickerHalfMs: 50,
    /** How many times it flickers off and on after appearing. */
    flickers: 3
} as const;

/** A whole number of milliseconds from 0 to `BLINK.maxRandomDelayMs`, inclusive. */
export function randomBlinkDelay(): number {
    return Math.floor(Math.random() * (BLINK.maxRandomDelayMs + 1));
}

/** Total length of the entry blink, including its start delay. */
export function blinkDurationMs(delayMs = 0): number {
    return delayMs + BLINK.appearMs + BLINK.flickers * BLINK.flickerHalfMs * 2;
}

/**
 * Opacity of the entry blink `elapsedMs` after it started. Renderers without a
 * timeline of their own sample this once per frame.
 */
export function blinkOpacityAt(elapsedMs: number, delayMs = 0): number {
    let t = elapsedMs - delayMs;
    if (t <= 0) {
        return 0;
    }
    if (t < BLINK.appearMs) {
        return t / BLINK.appearMs;
    }
    t -= BLINK.appearMs;

    const flickerMs = BLINK.flickerHalfMs * 2;
    if (t >= BLINK.flickers * flickerMs) {
        return 1;
    }
    const withinFlicker = t % flickerMs;
    return withinFlicker < BLINK.flickerHalfMs ? 1 - withinFlicker / BLINK.flickerHalfMs : (withinFlicker - BLINK.flickerHalfMs) / BLINK.flickerHalfMs;
}

/** Total length of the exit blink. */
export function blinkOutDurationMs(): number {
    return blinkDurationMs(0);
}

/** Opacity of the exit blink: the entry blink played backwards, flickering and then snapping off. */
export function blinkOutOpacityAt(elapsedMs: number): number {
    return blinkOpacityAt(blinkOutDurationMs() - elapsedMs, 0);
}
