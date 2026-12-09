import type { Object3D } from "three";

/** The moments a control gives feedback for. */
export type FeedbackKind = "hover" | "press";

export interface HapticPulse {
    /** Strength, 0..1. */
    intensity: number;
    durationMs: number;
}

/** What a control reads from a pointer event. Mouse, touch, controller ray and finger poke events all carry it. */
export interface PressEvent {
    pointerId?: number;
    /** For example `"mouse"`, `"ray"` or `"touch"`. */
    pointerType?: string;
    /** For VR pointers, the controller or hand behind the pointer. */
    pointerState?: unknown;
    /** Where the pointer itself is, in world space: for a finger poke, the fingertip. */
    pointerPosition?: { x: number; y: number; z: number };
    /** The element whose handler is running. */
    currentObject?: Object3D | null;
}

export interface FeedbackSettings {
    /**
     * Controller vibration when a control is pointed at or pressed. On by
     * default; `false` turns it off, and an object changes or turns off one
     * kind. Hands and the mouse have nothing to vibrate, so they are skipped.
     */
    haptics?: boolean | Partial<Record<FeedbackKind, HapticPulse | false>>;
    /** Called for every hover and press on a control, for example to play a sound. */
    onFeedback?: (kind: FeedbackKind, event: PressEvent) => void;
}

/** A light tick when the pointer reaches a control, a firmer one when it is pressed. */
export const DEFAULT_HAPTICS: Record<FeedbackKind, HapticPulse> = {
    hover: { intensity: 0.12, durationMs: 8 },
    press: { intensity: 0.6, durationMs: 20 }
};

/** Vibrates the controller behind a pointer event. Returns false when there is nothing to vibrate. */
export function pulseHaptics(pointerState: unknown, pulse: HapticPulse): boolean {
    const actuator = (pointerState as any)?.inputSource?.gamepad?.hapticActuators?.[0];
    if (typeof actuator?.pulse !== "function") {
        return false;
    }
    // A pulse can be refused, for instance while the session is ending. Nothing depends on it.
    Promise.resolve(actuator.pulse(pulse.intensity, pulse.durationMs)).catch(() => {});
    return true;
}

export function giveFeedback(settings: FeedbackSettings | undefined, kind: FeedbackKind, event: PressEvent | undefined): void {
    const haptics = settings?.haptics ?? true;
    if (haptics !== false) {
        const chosen = haptics === true ? undefined : haptics[kind];
        const pulse = chosen === undefined ? DEFAULT_HAPTICS[kind] : chosen;
        if (pulse) {
            pulseHaptics(event?.pointerState, pulse);
        }
    }
    settings?.onFeedback?.(kind, event ?? {});
}
