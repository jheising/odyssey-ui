import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Matrix4, Quaternion, Vector3 } from "three";
import { readHeadMatrix } from "../../src";

// The robot's arms copy the operator's. This file works out where they are.
//
// Everything is in the robot's own frame, in metres: it stands at the origin
// facing -Z, so its left is -X, as the operator's is. The picture from its
// head camera and the small figure on the desk are both drawn from this.

export type Side = "left" | "right";

/** Where the robot's parts are when it stands. */
export const ROBOT = {
    /** Its head camera. */
    head: new Vector3(0, 1.22, 0),
    shoulder: { left: new Vector3(-0.19, 1.02, 0), right: new Vector3(0.19, 1.02, 0) },
    upperArm: 0.26,
    forearm: 0.3
} as const;

/**
 * How long the robot's hands take to catch up with the operator's, in
 * seconds. A real link is never instant; this is what the delay measure reads.
 */
export const LAG_S = 0.12;

/** Hand speed, in metres a second, that counts as an arm working flat out. */
const FULL_EFFORT_SPEED = 0.9;

export interface ArmPose {
    shoulder: Vector3;
    elbow: Vector3;
    hand: Vector3;
    /** How far the hand is closed, 0 (open) to 1. */
    grip: number;
    /** How hard the arm is working, 0 to 1: how fast its hand has been moving lately. */
    effort: number;
}

export interface RobotPose {
    left: ArmPose;
    right: ArmPose;
    /** Whether the arms are following a person's hands, rather than moving by themselves. */
    followed: boolean;
}

const newArm = (side: Side): ArmPose => ({ shoulder: ROBOT.shoulder[side], elbow: new Vector3(), hand: new Vector3().copy(ROBOT.shoulder[side]).add(new Vector3(0, -0.3, -0.3)), grip: 0, effort: 0 });

const reach = new Vector3();
const pole = new Vector3();

/**
 * Bends the arm so that its hand is where it was asked to be: the elbow goes
 * where two bones of fixed length meet, on the side that points down and a
 * little out. A hand asked for beyond the arm's reach is brought back to it.
 */
function bend(arm: ArmPose, side: Side) {
    const longest = ROBOT.upperArm + ROBOT.forearm - 0.01;
    const shortest = Math.abs(ROBOT.upperArm - ROBOT.forearm) + 0.05;
    reach.subVectors(arm.hand, arm.shoulder);
    let distance = reach.length();
    if (distance < 1e-4) {
        reach.set(0, -1, 0);
        distance = 1e-4;
    }
    reach.divideScalar(distance);
    const within = Math.min(longest, Math.max(shortest, distance));
    if (within !== distance) {
        arm.hand.copy(arm.shoulder).addScaledVector(reach, within);
    }
    const along = (ROBOT.upperArm ** 2 - ROBOT.forearm ** 2 + within ** 2) / (2 * within);
    const out = Math.sqrt(Math.max(0, ROBOT.upperArm ** 2 - along ** 2));
    pole.set(side === "left" ? -0.7 : 0.7, -1, 0.45);
    pole.addScaledVector(reach, -pole.dot(reach)).normalize();
    arm.elbow.copy(arm.shoulder).addScaledVector(reach, along).addScaledVector(pole, out);
}

const head = new Matrix4();
const headPosition = new Vector3();
const headQuaternion = new Quaternion();
const forward = new Vector3();
const asked = new Vector3();
const before = new Vector3();
const unused = new Vector3();

/** Where a hand rests when nobody is driving it: over the bench, drifting a little so the picture is never still. */
function drift(side: Side, seconds: number, target: Vector3): number {
    const sign = side === "left" ? -1 : 1;
    const phase = side === "left" ? 0 : 1.7;
    target.set(sign * (0.17 + 0.05 * Math.sin(seconds * 0.6 + phase)), -0.36 + 0.05 * Math.sin(seconds * 0.9 + phase * 2), -0.36 + 0.07 * Math.sin(seconds * 0.45 + phase));
    return 0.5 + 0.5 * Math.sin(seconds * 0.8 + phase * 3);
}

/**
 * The robot's arms, kept up to date every frame. In VR each hand goes where
 * the operator's is, measured from the operator's head and carried over to
 * the robot's; outside it, the arms move gently by themselves.
 *
 * The object returned is the same one each time and is changed in place, so
 * reading it costs nothing and re-renders nothing.
 */
export function useRobotPose(): RobotPose {
    const pose = useMemo<RobotPose>(() => ({ left: newArm("left"), right: newArm("right"), followed: false }), []);

    useFrame((state, delta) => {
        const { gl } = state;
        const session = gl.xr.isPresenting ? gl.xr.getSession() : null;
        const frame = session ? (gl.xr.getFrame() as XRFrame | null) : null;
        const space = session ? gl.xr.getReferenceSpace() : null;

        // Which way the operator is facing, flat on the floor: the robot faces the same way.
        readHeadMatrix(state, head).decompose(headPosition, headQuaternion, unused);
        forward.set(0, 0, -1).applyQuaternion(headQuaternion);
        const turn = Math.atan2(-forward.x, -forward.z);

        const step = Math.min(delta, 0.1);
        const follow = 1 - Math.exp(-step / LAG_S);
        let followed = false;

        for (const side of ["left", "right"] as const) {
            const arm = pose[side];
            let grip = 0;
            let found = false;

            if (session && frame && space) {
                for (const source of session.inputSources) {
                    if (source.handedness !== side) {
                        continue;
                    }
                    const held = source.hand?.get("wrist") ?? source.gripSpace ?? source.targetRaySpace;
                    const at = held && frame.getPose(held, space)?.transform.position;
                    if (!at) {
                        continue;
                    }
                    // From the operator's head to their hand, turned to face the way the robot faces.
                    asked.set(at.x, at.y, at.z).sub(headPosition).applyAxisAngle(UP, -turn);
                    grip = source.gamepad?.buttons[0]?.value ?? 0;
                    found = true;
                    break;
                }
            }
            if (!found) {
                grip = drift(side, state.clock.elapsedTime, asked);
            }
            followed ||= found;

            before.copy(arm.hand);
            asked.add(ROBOT.head);
            arm.hand.lerp(asked, follow);
            arm.grip += (grip - arm.grip) * follow;
            bend(arm, side);

            const speed = step > 0 ? before.distanceTo(arm.hand) / step : 0;
            const effort = Math.min(1, speed / FULL_EFFORT_SPEED);
            // Rises with the hand at once and falls away over a second or two.
            arm.effort = Math.max(effort, arm.effort * Math.exp(-step / 1.5));
        }
        pose.followed = followed;
    });

    return pose;
}

const UP = new Vector3(0, 1, 0);
