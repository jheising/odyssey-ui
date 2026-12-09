import soundsUrl from "odyssey-ui-core/assets/sounds.mp3?url";

/** One sound: a stretch of the audio file. */
export interface SoundCut {
    /** Seconds into the file. */
    start: number;
    /** Seconds long. */
    length: number;
    /**
     * Every call plays, however close together, so the sound can overlap
     * itself. Without it, calls in the same moment share one play.
     */
    overlap?: boolean;
}

/**
 * Every sound is a stretch of one audio file. The file is fetched and decoded
 * once; playing a sound plays that stretch of it. Each stretch starts and ends
 * in the silence around its sound, which leaves room for browsers that decode
 * an MP3 a few hundredths of a second apart.
 */
export const SOUNDS = {
    /** A panel appearing. Panels that appear together share one. */
    panel: { start: 0.29, length: 2 },
    /** One short, high blip: a control appearing. Several can sound at once. */
    blip: { start: 5.4, length: 0.16, overlap: true },
    /** One short beep, lower and fuller than the blip: a control being clicked. It follows other sound closely in the file, so it starts with a fade. */
    beep: { start: 3.756, length: 0.16, overlap: true },
    /**
     * A run of eight loud pulses: a warning or an alarm. No control plays it; an
     * interface does, through `useSound`, when something needs attention.
     */
    alarm: { start: 9.4, length: 1.5 }
} as const satisfies Record<string, SoundCut>;

export type SoundName = keyof typeof SOUNDS;

export interface SoundSettings {
    /** 0..1, where 1 is the file as recorded. Defaults to `DEFAULT_VOLUME`. */
    volume?: number;
}

export const DEFAULT_VOLUME = 0.5;

/**
 * A sound that does not overlap itself, asked for again within this long, is
 * one moment and plays once: several panels appearing together, or one after
 * another as a screen builds up.
 */
const SAME_MOMENT_MS = 1000;
/** A sound that could not start within this long of being asked for is dropped, not played late. */
const LATE_MS = 500;
/** Seconds of fade at the end of a sound, so a cut never clicks. */
const FADE = 0.03;
/** Seconds of fade at the start, for the same reason. Short, so a sound keeps its attack. */
const FADE_IN = 0.004;
/** What a user does that lets a page start making sound. */
const GESTURES = ["pointerdown", "pointerup", "keydown"] as const;

let audio: AudioContext | undefined;
/** Whether the browser has let the page make sound yet. Most hold a page silent until the user presses something on it. */
let allowed = false;
/** The sounds asked for before then, with their volume. They play the moment the page may make sound. */
const waiting = new Map<SoundName, number>();
let bytes: Promise<ArrayBuffer> | undefined;
let decoded: Promise<AudioBuffer | undefined> | undefined;
let listening = false;
const lastPlayed = new Map<SoundName, number>();

function fetchSounds(): Promise<ArrayBuffer> {
    bytes ??= fetch(soundsUrl).then(response => {
        if (!response.ok) {
            throw new Error(`Could not load ${soundsUrl}`);
        }
        return response.arrayBuffer();
    });
    return bytes;
}

/** Resolves to nothing when the file cannot be loaded or decoded; the next sound tries again. */
function decodeSounds(context: AudioContext): Promise<AudioBuffer | undefined> {
    decoded ??= fetchSounds()
        .then(data => context.decodeAudioData(data))
        .catch(() => {
            bytes = undefined;
            decoded = undefined;
            return undefined;
        });
    return decoded;
}

/** Starts one sound once the file is decoded, unless that takes until after `latest` (a `performance.now()` time). */
function start(context: AudioContext, name: SoundName, volume: number, latest: number): void {
    void decodeSounds(context).then(buffer => {
        if (!buffer || context.state !== "running" || performance.now() > latest) {
            return;
        }
        const { start: offset, length } = SOUNDS[name];
        const now = context.currentTime;
        const source = context.createBufferSource();
        const gain = context.createGain();

        source.buffer = buffer;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(volume, now + FADE_IN);
        gain.gain.setValueAtTime(volume, now + length - FADE);
        gain.gain.linearRampToValueAtTime(0, now + length);

        source.connect(gain).connect(context.destination);
        source.start(now, offset, length);
    });
}

/** Runs when the audio starts or stops. The first time it starts, the sounds that were waiting for it play. */
function onAudioState(): void {
    if (audio?.state !== "running") {
        return;
    }
    allowed = true;
    const now = performance.now();
    for (const [name, volume] of waiting) {
        lastPlayed.set(name, now);
        // These have waited for the user already, so they also wait out a slow first load of the file.
        start(audio, name, volume, Infinity);
    }
    waiting.clear();
}

/**
 * The page's audio, opened the first time a sound is wanted. A browser that
 * holds pages silent until the user acts opens it suspended; `onGesture`
 * starts it.
 */
function getAudio(): AudioContext | undefined {
    if (!audio) {
        if (typeof AudioContext === "undefined") {
            return undefined;
        }
        audio = new AudioContext();
        audio.addEventListener("statechange", onAudioState);
        onAudioState();
        void decodeSounds(audio);
    }
    return audio;
}

function onGesture(): void {
    const context = getAudio();
    if (!context) {
        return;
    }
    if (context.state === "running") {
        GESTURES.forEach(type => window.removeEventListener(type, onGesture, true));
        return;
    }
    // Refused if this event is not one the browser counts, such as a touch going down; the next one asks again.
    context.resume().catch(() => {});
}

/**
 * Fetches the sound file and gets ready to start the audio on the user's first
 * press or key, so the first sound has nothing to wait for. `Theme` calls this
 * when its sounds are on.
 */
export function prepareSounds(): void {
    if (listening || typeof window === "undefined") {
        return;
    }
    listening = true;
    fetchSounds().catch(() => {
        bytes = undefined;
    });
    GESTURES.forEach(type => window.addEventListener(type, onGesture, true));
}

/**
 * Plays one of the interface sounds, whatever the theme's `sound` setting is:
 * components use `useSound`, which follows it. Asked for several times in one
 * moment, a sound plays once, unless it is one that may overlap itself.
 *
 * Most browsers hold a page silent until the user has pressed something on
 * it. A sound asked for before then, such as the one for the panels a page
 * opens with, plays on that first press.
 */
export function playSound(name: SoundName, volume = DEFAULT_VOLUME): void {
    const asked = performance.now();
    const cut: SoundCut = SOUNDS[name];
    if (!cut.overlap && asked - (lastPlayed.get(name) ?? -Infinity) < SAME_MOMENT_MS) {
        return;
    }
    lastPlayed.set(name, asked);

    const context = getAudio();
    if (!context) {
        return;
    }
    if (context.state === "running") {
        start(context, name, volume, asked + LATE_MS);
    } else if (!allowed) {
        waiting.set(name, volume);
    } else {
        // Paused by the browser after it had started, as a phone does behind a call.
        context.resume().then(
            () => start(context, name, volume, asked + LATE_MS),
            () => {}
        );
    }
}
