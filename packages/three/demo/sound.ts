import type { FeedbackKind } from "../src";

let context: AudioContext | undefined;

/**
 * A short console blip for the theme's `onFeedback` hook: a quiet tick when a
 * control is pointed at, a lower, fuller one when it is pressed.
 *
 * Browsers only allow sound after the user has acted on the page, so the first
 * press starts the audio and hovers before it stay silent.
 */
export function blip(kind: FeedbackKind): void {
    if (!context) {
        if (kind !== "press") {
            return;
        }
        context = new AudioContext();
    }
    if (context.state === "suspended") {
        void context.resume();
    }

    const press = kind === "press";
    const now = context.currentTime;
    const length = press ? 0.07 : 0.025;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(press ? 660 : 1760, now);
    gain.gain.setValueAtTime(press ? 0.035 : 0.01, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);

    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + length);
}
