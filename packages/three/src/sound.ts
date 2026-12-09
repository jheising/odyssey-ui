import soundsUrl from "odyssey-ui-core/assets/sounds.mp3?url";

/**
 * Every sound is a stretch of one audio file, given as where it starts and how
 * long it runs, in seconds. The file is fetched and decoded once; playing a
 * sound plays that stretch of it. Each stretch starts and ends in the silence
 * around its sound, which leaves room for browsers that decode an MP3 a few
 * hundredths of a second apart.
 */
export const SOUNDS = {
    /** A panel appearing. */
    panel: [0.29, 2]
} as const satisfies Record<string, readonly [start: number, length: number]>;

export type SoundName = keyof typeof SOUNDS;

export interface SoundSettings {
    /** 0..1, where 1 is the file as recorded. Defaults to `DEFAULT_VOLUME`. */
    volume?: number;
}

export const DEFAULT_VOLUME = 0.5;

/** The same sound asked for again within this long is one moment, and plays once: several panels appearing together, say. */
const SAME_MOMENT_MS = 250;
/** A sound that could not start within this long of being asked for is dropped, not played late. */
const LATE_MS = 500;
/** Seconds of fade at the end of a sound, so a cut never clicks. */
const FADE = 0.03;

let audio: AudioContext | undefined;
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

/**
 * Browsers only let a page make sound once the user has acted on it. Before
 * that this returns nothing, rather than open an audio context the browser
 * would hold suspended and warn about.
 */
function wake(): AudioContext | undefined {
    if (!audio) {
        if (typeof AudioContext === "undefined" || navigator.userActivation?.hasBeenActive === false) {
            return undefined;
        }
        audio = new AudioContext();
    }
    if (audio.state !== "running") {
        // Refused until the user acts; the next press or sound asks again.
        audio.resume().catch(() => {});
    }
    return audio;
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

    const gestures = ["pointerdown", "pointerup", "keydown"] as const;
    const onGesture = () => {
        const context = wake();
        if (!context) {
            return;
        }
        void decodeSounds(context);
        if (context.state === "running") {
            gestures.forEach(type => window.removeEventListener(type, onGesture, true));
        }
    };
    gestures.forEach(type => window.addEventListener(type, onGesture, true));
}

/**
 * Plays one of the interface sounds, whatever the theme's `sound` setting is:
 * components use `useSound`, which follows it. Silent until the user has
 * pressed something on the page, and the same sound asked for several times at
 * once plays once.
 */
export function playSound(name: SoundName, volume = DEFAULT_VOLUME): void {
    const asked = performance.now();
    if (asked - (lastPlayed.get(name) ?? -Infinity) < SAME_MOMENT_MS) {
        return;
    }
    lastPlayed.set(name, asked);

    const context = wake();
    if (!context) {
        return;
    }
    const awake = context.state === "running" ? undefined : context.resume().catch(() => {});

    void Promise.all([decodeSounds(context), awake]).then(([buffer]) => {
        if (!buffer || context.state !== "running" || performance.now() - asked > LATE_MS) {
            return;
        }
        const [start, length] = SOUNDS[name];
        const now = context.currentTime;
        const source = context.createBufferSource();
        const gain = context.createGain();

        source.buffer = buffer;
        gain.gain.setValueAtTime(volume, now);
        gain.gain.setValueAtTime(volume, now + length - FADE);
        gain.gain.linearRampToValueAtTime(0, now + length);

        source.connect(gain).connect(context.destination);
        source.start(now, start, length);
    });
}
