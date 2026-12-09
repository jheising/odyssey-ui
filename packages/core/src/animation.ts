import { easeInOut, easeOut, type Easing } from "./easing";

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

/**
 * A screen switching on like a cathode-ray tube: a bright line opens across
 * the middle and holds for a moment, then the picture opens up and down from
 * it while the glow fades to the screen's own colour.
 */
export const CRT = {
    /** Time for the line to open to the full width. */
    lineMs: 180,
    /** How long the full line holds before the picture opens. */
    holdMs: 60,
    /** Time for the picture to open to the full height. */
    openMs: 260,
    /** Thickness of the line, in layout pixels. */
    linePx: 6
} as const;

/** Total length of the switch-on. */
export function crtDurationMs(): number {
    return CRT.lineMs + CRT.holdMs + CRT.openMs;
}

/**
 * The screen `elapsedMs` into switching on. `width` and `height` run from 0 to
 * 1, where a height of 0 is the bare line. `glow` runs from 1, the line at
 * full brightness, down to 0, the screen in its own colour.
 */
export function crtAt(elapsedMs: number): { width: number; height: number; glow: number; done: boolean } {
    if (elapsedMs >= crtDurationMs()) {
        return { width: 1, height: 1, glow: 0, done: true };
    }
    const width = easeOut(Math.min(1, Math.max(0, elapsedMs) / CRT.lineMs));
    const opening = Math.min(1, Math.max(0, elapsedMs - CRT.lineMs - CRT.holdMs) / CRT.openMs);
    // The glow drops off faster than the picture opens, so a large screen is never fully lit.
    return { width, height: easeOut(opening), glow: (1 - opening) ** 2, done: false };
}

/** One leg of a tween: an optional wait, then a move to `to`. */
export interface TweenStep {
    to: number;
    durationMs: number;
    delayMs?: number;
    /** Defaults to `easeInOut`, React Native's default. */
    easing?: Easing;
}

/**
 * Value of a tween `elapsedMs` after it started at `from`. Each step runs from
 * wherever the one before it ended.
 */
export function sampleTween(from: number, steps: readonly TweenStep[], elapsedMs: number): { value: number; done: boolean } {
    let start = from;
    let t = elapsedMs;

    for (const step of steps) {
        const delayMs = step.delayMs ?? 0;
        if (t < delayMs) {
            return { value: start, done: false };
        }
        t -= delayMs;

        if (t < step.durationMs) {
            const easing = step.easing ?? easeInOut;
            return { value: start + (step.to - start) * easing(t / step.durationMs), done: false };
        }
        t -= step.durationMs;
        start = step.to;
    }

    return { value: start, done: true };
}

/** Limits a fill level to 0..100. */
export function clampPercent(value: number | undefined): number {
    return Math.max(Math.min(value ?? 0, 100), 0);
}

export const PROGRESS_BAR = {
    /** Time for the level to travel to a new value. */
    moveMs: 400,
    /** Pause at full before draining during the first-run sweep. */
    holdMs: 500
} as const;

/**
 * The moves a progress bar makes to reach `fill`. On its first run it sweeps
 * up to full, pauses and drains before settling, like a gauge self-testing.
 */
export function progressBarTween(fill: number | undefined, firstRun: boolean): TweenStep[] {
    const settle: TweenStep = { to: clampPercent(fill), durationMs: PROGRESS_BAR.moveMs };
    if (!firstRun) {
        return [settle];
    }
    return [{ to: 100, durationMs: PROGRESS_BAR.moveMs }, { to: 0, durationMs: PROGRESS_BAR.moveMs, delayMs: PROGRESS_BAR.holdMs }, settle];
}

export const PROGRESS_CIRCLE = {
    /** Time for the arc to travel to a new value. */
    moveMs: 500
} as const;

/** The move a progress circle makes to reach `fill`. */
export function progressCircleTween(fill: number | undefined, animate = true): TweenStep[] {
    return [{ to: clampPercent(fill), durationMs: animate ? PROGRESS_CIRCLE.moveMs : 0, easing: easeOut }];
}

/**
 * The count a number makes toward a new value: a fixed number of equal jumps
 * that start fast and get slower, like a mechanical counter settling.
 */
export const COUNT = {
    steps: 25,
    /** The wait before jump `k` is `baseIntervalMs * slowdown * sin(90deg * k / steps)`. */
    baseIntervalMs: 14,
    slowdown: 5
} as const;

/** COUNT_JUMP_TIMES[k] is when jump `k + 1` lands, in milliseconds from the start. */
const COUNT_JUMP_TIMES: number[] = [];
for (let k = 0, time = 0; k < COUNT.steps; k++) {
    time += COUNT.baseIntervalMs * COUNT.slowdown * Math.sin((Math.PI / 2) * (k / COUNT.steps));
    COUNT_JUMP_TIMES.push(time);
}

/** Total length of a count. */
export function countDurationMs(): number {
    return COUNT_JUMP_TIMES[COUNT.steps - 1];
}

/** The number shown `elapsedMs` into a count from `from` to `to`. */
export function countValueAt(elapsedMs: number, from: number, to: number): { value: number; done: boolean } {
    if (from === to || elapsedMs >= countDurationMs()) {
        return { value: to, done: true };
    }
    let jumps = 0;
    while (jumps < COUNT.steps && COUNT_JUMP_TIMES[jumps] <= elapsedMs) {
        jumps++;
    }
    return { value: from + ((to - from) * jumps) / COUNT.steps, done: false };
}

export const DROPDOWN = {
    /** Options visible at once; a longer list scrolls. */
    maxVisibleOptions: 5,
    /** Each visible option blinks on this much later than the one above it. */
    optionStaggerMs: 125
} as const;

/** The bar under a scroll area with more below: it waits, then sinks and fades, and repeats. */
export const MORE_BAR = { delayMs: 100, moveMs: 500, travel: 10 } as const;

/**
 * How far the "more below" bar is through one pulse, 0..1, `elapsedMs` after
 * the pulsing started. Multiply by `MORE_BAR.travel` for its downward offset
 * in pixels; its opacity is one minus this.
 */
export function moreBarAt(elapsedMs: number): number {
    const { delayMs, moveMs } = MORE_BAR;
    const t = elapsedMs % (delayMs + moveMs);
    return t < delayMs ? 0 : easeInOut((t - delayMs) / moveMs);
}

/** Something waiting or wrong beats: fully lit, then dimmed, on a steady loop with no fade between. */
export const BEAT = { periodMs: 1100, litShare: 0.55, dimOpacity: 0.25 } as const;

/** Opacity of a beating element `elapsedMs` into any clock; everything read off one clock beats together. */
export function beatOpacityAt(elapsedMs: number): number {
    const t = ((elapsedMs % BEAT.periodMs) + BEAT.periodMs) % BEAT.periodMs;
    return t < BEAT.periodMs * BEAT.litShare ? 1 : BEAT.dimOpacity;
}

export const METER = {
    segments: 10,
    /** Time for the lit segments to run to a new level. */
    moveMs: 400
} as const;

/**
 * How many of a meter's segments are lit for a level from 0 (empty) to 1
 * (full). Undefined when the level is not known.
 */
export function meterSegments(level: number | null | undefined, segments: number = METER.segments): number | undefined {
    if (typeof level !== "number" || Number.isNaN(level)) {
        return undefined;
    }
    return Math.max(0, Math.min(segments, Math.round(level * segments)));
}
