import React, { useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { useXRInputSourceState, XRSpace } from "@react-three/xr";
import { Euler, MathUtils, Matrix4, Quaternion, Vector3, type Group } from "three";
import { readHeadMatrix } from "./head";

type Triple = readonly [number, number, number];

/** Where the content sits in a tracked space: its position, and which way its right and up edges point. */
function placement(position: Triple, right: Triple, up: Triple) {
    const x = new Vector3(...right);
    const y = new Vector3(...up);
    const z = new Vector3().crossVectors(x, y);
    return { position, quaternion: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z)) };
}

/**
 * How far the content floats off the skin, in metres. A press lands once the
 * fingertip is within `TOUCH_REACH` (1 cm) of a control and the finger keeps
 * travelling, so this leaves it about 1.5 cm to stop in before it meets the
 * real hand. Much closer and the hand gets in the way of the press.
 */
const CLEARANCE = 0.025;

/** From the middle of a tracked wrist, and of a controller's grip, out to the skin on the back of the hand. */
const HAND_DEPTH = 0.02;
const GRIP_DEPTH = 0.045;

/**
 * Over the middle of the back of the hand, held off it, reading left to
 * right when the forearm is raised across the body.
 *
 * A tracked hand's wrist joint has -Z toward the fingers and +Y out of the
 * back of the hand; the middle of the back of the hand is about 5 cm along
 * from it. A controller's grip space is centred in the fist, with -Z toward
 * the thumb, +Y toward the elbow and the back of the hand on -X (left) or +X
 * (right).
 */
const PLACEMENTS = {
    hand: {
        left: placement([0, HAND_DEPTH + CLEARANCE, -0.05], [0, 0, -1], [-1, 0, 0]),
        right: placement([0, HAND_DEPTH + CLEARANCE, -0.05], [0, 0, 1], [1, 0, 0])
    },
    controller: {
        left: placement([-(GRIP_DEPTH + CLEARANCE), 0.02, 0], [0, -1, 0], [0, 0, 1]),
        right: placement([GRIP_DEPTH + CLEARANCE, 0.02, 0], [0, 1, 0], [0, 0, 1])
    }
} as const;

/** Degrees past `facingAngle` the wrist has to turn away before the content hides again, so it does not flicker at the edge. */
const FACING_HYSTERESIS = 10;

export interface WristMountProps {
    hand?: "left" | "right";
    /**
     * Size of the content against the rest of the scene. Panels are sized for
     * reading at about a metre; a wrist is held at well under half that.
     */
    scale?: number;
    /** Replaces the built-in position, in the wrist's (or controller grip's) own space, in metres. */
    position?: Triple;
    /** Replaces the built-in orientation, as Euler angles in that same space. */
    rotation?: Triple;
    /**
     * Show the content only while it faces the eyes within this many degrees.
     * Leave it out to show it all the time.
     */
    facingAngle?: number;
    /**
     * Milliseconds the wrist has to stay facing the eyes before the content
     * shows, so a wave or a passing glance does not set it off. It hides at
     * once. Only used with `facingAngle`.
     */
    facingDelay?: number;
    /**
     * Plain children are mounted while showing, so their entry blink replays
     * each time. A function is always called and receives whether to show, for
     * content that wants to blink out as well:
     * `{facing => <Panel><BlinkAnimation visible={facing}>…</BlinkAnimation></Panel>}`.
     */
    children?: ReactNode | ((facing: boolean) => ReactNode);
}

/**
 * Carries its children on the viewer's wrist in VR: on the tracked hand when
 * hands are in use, otherwise on the controller. Renders nothing outside a
 * session. Place it at the XR origin if the app moves that.
 */
export const WristMount = ({ hand = "left", scale = 0.4, position, rotation, facingAngle, facingDelay = 1000, children }: WristMountProps) => {
    const handState = useXRInputSourceState("hand", hand);
    const controllerState = useXRInputSourceState("controller", hand);
    const space = handState?.inputSource.hand.get("wrist") ?? controllerState?.inputSource.gripSpace;
    const builtIn = PLACEMENTS[handState ? "hand" : "controller"][hand];

    const quaternion = useMemo(() => (rotation ? new Quaternion().setFromEuler(new Euler(rotation[0], rotation[1], rotation[2])) : builtIn.quaternion), [rotation?.[0], rotation?.[1], rotation?.[2], builtIn]);
    const [x, y, z] = position ?? builtIn.position;

    const content = useRef<Group>(null);
    const [facing, setFacing] = useState(facingAngle === undefined);
    const isFacing = useRef(facing);
    /** Milliseconds the wrist has been facing the eyes without a break. */
    const facedFor = useRef(0);
    const scratch = useMemo(() => ({ head: new Matrix4(), headPosition: new Vector3(), origin: new Vector3(), normal: new Vector3() }), []);

    useFrame((state, delta) => {
        let next = true;
        if (facingAngle !== undefined) {
            const object = content.current;
            // Nothing to measure until the wrist is tracked.
            if (!object || object.parent?.visible === false) {
                next = false;
            } else {
                object.updateWorldMatrix(true, false);
                scratch.origin.setFromMatrixPosition(object.matrixWorld);
                scratch.normal.setFromMatrixColumn(object.matrixWorld, 2).normalize();
                scratch.headPosition.setFromMatrixPosition(readHeadMatrix(state, scratch.head)).sub(scratch.origin).normalize();
                const angle = MathUtils.radToDeg(Math.acos(MathUtils.clamp(scratch.normal.dot(scratch.headPosition), -1, 1)));
                next = angle < facingAngle + (isFacing.current ? FACING_HYSTERESIS : 0);
            }
            // Facing has to last before it counts; turning away counts at once.
            facedFor.current = next ? facedFor.current + delta * 1000 : 0;
            next &&= isFacing.current || facedFor.current >= facingDelay;
        }
        if (next !== isFacing.current) {
            isFacing.current = next;
            setFacing(next);
        }
    });

    if (!space) {
        return null;
    }

    return (
        <XRSpace space={space}>
            <group ref={content} position={[x, y, z]} quaternion={quaternion} scale={scale}>
                {typeof children === "function" ? children(facing) : facing ? children : null}
            </group>
        </XRSpace>
    );
};
