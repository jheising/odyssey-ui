export type Easing = (t: number) => number;

/**
 * A CSS-style timing curve through (0,0), (x1,y1), (x2,y2) and (1,1). The
 * control points' x values must lie in 0..1, as they do in CSS.
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): Easing {
    // One coordinate of the curve at parameter `s`, for control values p1 and p2.
    const at = (p1: number, p2: number, s: number) => ((1 - 3 * p2 + 3 * p1) * s + (3 * p2 - 6 * p1)) * s * s + 3 * p1 * s;

    return t => {
        if (t <= 0) {
            return 0;
        }
        if (t >= 1) {
            return 1;
        }
        // x(s) only ever increases, so bisection finds the `s` whose x is `t`.
        let low = 0;
        let high = 1;
        for (let i = 0; i < 24; i++) {
            const middle = (low + high) / 2;
            if (at(x1, x2, middle) < t) {
                low = middle;
            } else {
                high = middle;
            }
        }
        return at(y1, y2, (low + high) / 2);
    };
}

// The three curves below reproduce React Native's `Easing.ease`,
// `Easing.out(Easing.ease)` and `Easing.inOut(Easing.ease)`, so the same
// animation has the same motion in every renderer.

/** Starts slowly and ends at full speed. */
export const easeIn: Easing = cubicBezier(0.42, 0, 1, 1);

/** Starts at full speed and settles. */
export const easeOut: Easing = t => 1 - easeIn(1 - t);

/** Starts slowly, speeds up, then settles. React Native's default for timed animations. */
export const easeInOut: Easing = t => (t < 0.5 ? easeIn(t * 2) / 2 : 1 - easeIn((1 - t) * 2) / 2);
