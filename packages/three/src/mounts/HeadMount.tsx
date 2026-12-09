import React, { useMemo, useRef, type PropsWithChildren } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Matrix4, Quaternion, Vector3, type Group } from "three";
import { readHeadMatrix } from "./head";

const UP = new Vector3(0, 1, 0);
const DEFAULT_OFFSET = [0, -0.1, -0.8] as const;
/** Lazy only: a jump this far (entering VR, teleporting) is taken in one step rather than flown. */
const SNAP_DISTANCE = 2;
/** Lazy only: close enough to its place to stop moving, in metres. */
const SETTLED_DISTANCE = 0.004;

export interface HeadMountProps extends PropsWithChildren {
    /** Where the content sits from the head, in metres: right, up, and negative is ahead. */
    offset?: readonly [number, number, number];
    /**
     * `"lazy"` (default) leaves the content where it is while you look around
     * and brings it back in front once it has drifted too far, staying level.
     * `"locked"` pins it to the view, tilt included; that is tiring for
     * anything larger than a small readout.
     */
    follow?: "lazy" | "locked";
    /** Lazy only: degrees the content may drift from its place before it follows. */
    slack?: number;
    /** Lazy only: how briskly it catches up. Higher is faster. */
    stiffness?: number;
}

/**
 * Keeps its children in front of the viewer: a heads-up display in VR, and a
 * camera-relative layer on a flat screen. Put `Panel`s inside it.
 */
export const HeadMount = ({ offset = DEFAULT_OFFSET, follow = "lazy", slack = 25, stiffness = 5, children }: HeadMountProps) => {
    const group = useRef<Group>(null);
    const pose = useRef({ placed: false, presenting: false, chasing: false, heading: 0 });
    const scratch = useMemo(
        () => ({
            head: new Matrix4(),
            headPosition: new Vector3(),
            headQuaternion: new Quaternion(),
            headScale: new Vector3(),
            forward: new Vector3(),
            targetPosition: new Vector3(),
            targetQuaternion: new Quaternion(),
            // Where the content is now, in world space.
            position: new Vector3(),
            quaternion: new Quaternion(),
            toCurrent: new Vector3(),
            toTarget: new Vector3(),
            parentQuaternion: new Quaternion()
        }),
        []
    );

    useFrame((state, delta) => {
        const object = group.current;
        if (!object) {
            return;
        }
        const s = scratch;
        const current = pose.current;
        readHeadMatrix(state, s.head).decompose(s.headPosition, s.headQuaternion, s.headScale);

        if (follow === "locked") {
            s.targetQuaternion.copy(s.headQuaternion);
        } else {
            // Heading only, so the content stays level however the head tilts.
            // Looking straight up or down has no heading; keep the last one.
            s.forward.set(0, 0, -1).applyQuaternion(s.headQuaternion);
            if (s.forward.x * s.forward.x + s.forward.z * s.forward.z > 1e-6) {
                current.heading = Math.atan2(-s.forward.x, -s.forward.z);
            }
            s.targetQuaternion.setFromAxisAngle(UP, current.heading);
        }
        s.targetPosition.set(offset[0], offset[1], offset[2]).applyQuaternion(s.targetQuaternion).add(s.headPosition);

        // Entering or leaving VR swaps the flat-screen camera for the headset; start again from the new head.
        const presenting = state.gl.xr.isPresenting;
        const sameHead = current.placed && current.presenting === presenting;
        current.presenting = presenting;

        if (follow === "locked" || !sameHead || s.position.distanceTo(s.targetPosition) > SNAP_DISTANCE) {
            s.position.copy(s.targetPosition);
            s.quaternion.copy(s.targetQuaternion);
            current.placed = true;
            current.chasing = false;
        } else {
            if (!current.chasing) {
                // Drift as the head sees it: the angle between where the content is and where it belongs.
                s.toCurrent.copy(s.position).sub(s.headPosition);
                s.toTarget.copy(s.targetPosition).sub(s.headPosition);
                const reach = s.toTarget.length();
                const drift = MathUtils.radToDeg(s.toCurrent.angleTo(s.toTarget));
                // Walking toward or away from it counts too.
                current.chasing = drift > slack || Math.abs(s.toCurrent.length() - reach) > reach * 0.35;
            }
            if (current.chasing) {
                const k = 1 - Math.exp(-delta * stiffness);
                s.position.lerp(s.targetPosition, k);
                s.quaternion.slerp(s.targetQuaternion, k);
                if (s.position.distanceTo(s.targetPosition) < SETTLED_DISTANCE) {
                    current.chasing = false;
                }
            }
        }

        // The pose was worked out in world space; hand it over in the parent's.
        object.position.copy(s.position);
        object.quaternion.copy(s.quaternion);
        if (object.parent) {
            object.parent.getWorldQuaternion(s.parentQuaternion);
            object.parent.worldToLocal(object.position);
            object.quaternion.premultiply(s.parentQuaternion.invert());
        }
    });

    return <group ref={group}>{children}</group>;
};
