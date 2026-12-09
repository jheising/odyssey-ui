import { useCallback, useEffect, useRef, useState } from "react";
import type { ColorVariant } from "../../src";
import type { RobotPose } from "./pose";

// A robot that is not there. The station shows a robot's readings and its
// Wi-Fi; in this demo both are made up here, and behave as the real ones do:
// they take a moment to arrive, go stale when the link drops, and change as
// the robot is worked. Its camera is not made up: no picture ever comes.

/** How something the robot sends is doing. */
export type FeedState = "connecting" | "live" | "stale" | "down";

/** How a feed is doing, in one word. */
export const inAWord = (state: FeedState): string => ({ connecting: "WAIT", down: "LOST", stale: "STALE", live: "LIVE" })[state];

/** The colour that goes with how a feed is doing. */
export const variantOf = (state: FeedState): ColorVariant => (({ connecting: "warn", down: "danger", stale: "warn", live: "success" }) as const)[state];

export interface Link {
    video: FeedState;
    readings: FeedState;
}

/**
 * The link to the robot. Its readings take a moment to arrive. Its video is
 * waited for and never comes, so it is given up for lost. When the link is
 * cut the readings go stale and then are given up too; when it is back both
 * are asked for again.
 */
export function useLink(cut: boolean): Link {
    const [video, setVideo] = useState<FeedState>("connecting");
    const [readings, setReadings] = useState<FeedState>("connecting");
    const arrived = useRef(false);

    useEffect(() => {
        const timers: Array<ReturnType<typeof setTimeout>> = [];
        const later = (ms: number, what: () => void) => timers.push(setTimeout(what, ms));
        if (cut) {
            setVideo("down");
            if (arrived.current) {
                setReadings("stale");
                later(3000, () => setReadings("down"));
            } else {
                setReadings("down");
            }
        } else {
            setVideo("connecting");
            setReadings("connecting");
            later(900, () => {
                setReadings("live");
                arrived.current = true;
            });
            later(1600, () => setVideo("down"));
        }
        return () => timers.forEach(clearTimeout);
    }, [cut]);

    return { video, readings };
}

export type JointState = "ok" | "warm" | "hot";

export interface JointReading {
    /** Its name within its group: "shoulder pitch", "knee". */
    name: string;
    /** The part of the body it belongs to. */
    group: "arms" | "waist" | "legs";
    side: "left" | "right" | null;
    celsius: number;
    state: JointState;
}

export interface Readings {
    battery: { percent: number; volts: number; amps: number; celsius: number; health: number; cycles: number };
    board: { celsius: number };
    joints: JointReading[];
}

/** The temperatures at which a joint counts as warm and as hot. */
export const WARM_AT = 60;
export const HOT_AT = 75;

/** Each joint: its part of the body, its name, whether there is one on each side, and how warm it runs at rest. */
const JOINTS: Array<[group: JointReading["group"], name: string, sided: boolean, rest: number]> = [
    ["arms", "shoulder pitch", true, 41],
    ["arms", "shoulder roll", true, 39],
    ["arms", "shoulder yaw", true, 37],
    ["arms", "elbow", true, 44],
    ["arms", "wrist roll", true, 35],
    ["arms", "wrist pitch", true, 34],
    ["arms", "wrist yaw", true, 34],
    ["waist", "yaw", false, 38],
    ["waist", "roll", false, 36],
    ["waist", "pitch", false, 37],
    ["legs", "hip pitch", true, 48],
    ["legs", "hip roll", true, 45],
    ["legs", "hip yaw", true, 42],
    ["legs", "knee", true, 55],
    ["legs", "ankle pitch", true, 46],
    ["legs", "ankle roll", true, 43]
];

/** How much hotter than at rest an arm's joints get when the arm is worked flat out. */
const WORKED_RISE = 48;

export const jointState = (celsius: number): JointState => (celsius >= HOT_AT ? "hot" : celsius >= WARM_AT ? "warm" : "ok");

/** A joint's colour: green within its limits, amber when warm, red when hot. */
export const jointVariant = (state: JointState): ColorVariant => (({ ok: "success", warm: "warn", hot: "danger" }) as const)[state];

const wander = (by: number) => (Math.random() - 0.5) * 2 * by;

function firstReadings(): Readings {
    const joints: JointReading[] = [];
    for (const [group, name, sided, rest] of JOINTS) {
        for (const side of sided ? (["left", "right"] as const) : [null]) {
            // The right knee runs warm, so there is always something to look at.
            const celsius = Math.round(rest + (name === "knee" && side === "right" ? 7 : 0) + wander(1.5));
            joints.push({ name, group, side, celsius, state: jointState(celsius) });
        }
    }
    return { battery: { percent: 78, volts: 51.8, amps: -1.9, celsius: 31, health: 97, cycles: 42 }, board: { celsius: 47 }, joints };
}

/** The readings half a second on: the battery a little lower, and each joint a step nearer the heat its work calls for. */
function nextReadings(last: Readings, pose: RobotPose): Readings {
    const joints = last.joints.map(joint => {
        const [, , , rest] = JOINTS.find(([group, name]) => group === joint.group && name === joint.name)!;
        const worked = joint.group === "arms" && joint.side ? pose[joint.side].effort * WORKED_RISE : 0;
        const resting = rest + (joint.name === "knee" && joint.side === "right" ? 7 : 0);
        // Heats quickly under work and cools slowly.
        const toward = resting + worked;
        const rate = toward > joint.celsius ? 0.2 : 0.04;
        const celsius = Math.round((joint.celsius + (toward - joint.celsius) * rate + wander(0.6)) * 10) / 10;
        return { ...joint, celsius, state: jointState(celsius) };
    });
    const effort = (pose.left.effort + pose.right.effort) / 2;
    const percent = Math.max(5, last.battery.percent - 0.02 - effort * 0.05);
    return {
        battery: {
            ...last.battery,
            percent,
            volts: 46 + percent * 0.075 + wander(0.05),
            amps: -(1.8 + effort * 4.5 + Math.abs(wander(0.3))),
            celsius: Math.round(31 + effort * 3)
        },
        board: { celsius: Math.round(47 + effort * 2 + wander(0.6)) },
        joints
    };
}

/**
 * The robot's own readings, sent twice a second while its link is up. While
 * it is not, the last ones stand, as the page would be left holding them.
 */
export function useReadings(live: boolean, pose: RobotPose): Readings {
    const [readings, setReadings] = useState(firstReadings);
    useEffect(() => {
        if (!live) {
            return;
        }
        const timer = setInterval(() => setReadings(last => nextReadings(last, pose)), 500);
        return () => clearInterval(timer);
    }, [live, pose]);
    return readings;
}

/** A joint's name as it is shown beside the figure: "R ELBOW". */
export const jointLabel = (joint: JointReading): string => `${joint.side ? `${joint.side[0]} ` : ""}${joint.group === "waist" ? "waist " : ""}${joint.name}`.toUpperCase();

/** The hottest joint of them all. */
export const hottest = (joints: JointReading[]): JointReading => joints.reduce((worst, joint) => (joint.celsius > worst.celsius ? joint : worst));

export interface HeardNetwork {
    ssid: string;
    signal: number;
    /** Whether it needs a password. */
    secured: boolean;
    /** Whether the robot already has it saved, password and all. */
    saved: boolean;
}

export interface WifiAttempt {
    ssid: string;
    state: "joining" | "joined" | "went back";
    detail: string;
}

export interface Wifi {
    /** The robot's name on the network; it answers at NAME.local. */
    name: string;
    link: { ssid: string; signal: number; address: string };
    heard: HeardNetwork[];
    attempt: WifiAttempt | null;
    /** Seconds a new network is given before the robot goes back. */
    waitS: number;
    /** Whether the robot is listening for networks right now. */
    looking: boolean;
    look: () => void;
    join: (ssid: string, password: string) => void;
}

const HEARD: HeardNetwork[] = [
    { ssid: "WORKSHOP-5G", signal: 74, secured: true, saved: true },
    { ssid: "ROBOT-NET", signal: 68, secured: true, saved: true },
    { ssid: "BAY-2", signal: 51, secured: true, saved: false },
    { ssid: "FRONT-DESK", signal: 37, secured: true, saved: false },
    { ssid: "GUEST", signal: 33, secured: false, saved: false },
    { ssid: "DOCK-A", signal: 18, secured: true, saved: false }
];

/**
 * The robot's Wi-Fi: the network it is on, the ones it can hear, and moving it
 * to another. Moving it is only ever a try: a network that will not have it
 * sends it back to the one it was on.
 */
export function useWifi(): Wifi {
    const [heard, setHeard] = useState(HEARD);
    const [on, setOn] = useState("WORKSHOP-5G");
    const [attempt, setAttempt] = useState<WifiAttempt | null>(null);
    const [looking, setLooking] = useState(false);
    const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
    useEffect(() => () => timers.current.forEach(clearTimeout), []);

    const look = useCallback(() => {
        setLooking(true);
        timers.current.push(
            setTimeout(() => {
                setHeard(list => list.map(network => ({ ...network, signal: Math.round(Math.min(96, Math.max(8, network.signal + wander(9)))) })).sort((a, b) => b.signal - a.signal));
                setLooking(false);
            }, 1400)
        );
    }, []);

    const join = useCallback(
        (ssid: string, password: string) => {
            const network = heard.find(candidate => candidate.ssid === ssid);
            setAttempt({ ssid, state: "joining", detail: "" });
            timers.current.push(
                setTimeout(() => {
                    const refused = !network || (network.secured && !network.saved && password.length < 8);
                    if (refused) {
                        setAttempt({ ssid, state: "went back", detail: `${network ? "The password was not accepted" : "No such network was heard"}. Back on ${on}` });
                        return;
                    }
                    setOn(ssid);
                    setHeard(list => list.map(candidate => (candidate.ssid === ssid ? { ...candidate, saved: true } : candidate)));
                    setAttempt({ ssid, state: "joined", detail: `The robot is on ${ssid}` });
                }, 2600)
            );
        },
        [heard, on]
    );

    const link = heard.find(network => network.ssid === on);
    // The last part of its address goes with the network, as a real one's does.
    const address = `10.0.${4 + (on.length % 5)}.${20 + on.charCodeAt(0) % 60}`;
    return { name: "g1-nx", link: { ssid: on, signal: link?.signal ?? 0, address }, heard, attempt, waitS: 30, looking, look, join };
}
