import React, { useMemo, useRef } from "react";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { DoubleSide, Quaternion, Vector3, type Group, type Mesh, type Object3D } from "three";
import { useTheme, type ColorVariant } from "../../src";
import { ROBOT, type RobotPose, type Side } from "./pose";
import { jointVariant, type JointReading, type JointState } from "./sim";

// The robot as a small figure of light on the desk: its body drawn in lines,
// its arms held as the robot's are, and each joint a block in the colour of
// its temperature. It stands the way the operator stands, seen from behind,
// so the operator's left arm moves the figure's left.

const Y = new Vector3(0, 1, 0);
const along = new Vector3();

/** Stretches something one unit tall, such as a cylinder, from one point to another. */
function stretch(object: Object3D, from: Vector3, to: Vector3) {
    along.subVectors(to, from);
    const length = Math.max(1e-4, along.length());
    object.position.copy(from).addScaledVector(along, 0.5);
    object.quaternion.setFromUnitVectors(Y, along.divideScalar(length));
    object.scale.set(1, length, 1);
}

/** How much smaller than the robot the figure is. */
const SIZE = 0.3;
/** Thickness of the figure's lines, in the robot's own metres. */
const LINE = 0.016;
const BLOCK = 0.05;

const SIDES: Side[] = ["left", "right"];
const sign = (side: Side) => (side === "left" ? -1 : 1);

const HIP = (side: Side) => new Vector3(sign(side) * 0.09, 0.72, 0);
const KNEE = (side: Side) => new Vector3(sign(side) * 0.09, 0.42, -0.02);
const ANKLE = (side: Side) => new Vector3(sign(side) * 0.09, 0.09, 0.01);
const TOE = (side: Side) => new Vector3(sign(side) * 0.09, 0.03, -0.14);
const PELVIS = new Vector3(0, 0.72, 0);
const WAIST = new Vector3(0, 0.82, 0);
const CHEST = new Vector3(0, ROBOT.shoulder.left.y, 0);
const NECK = new Vector3(0, 1.12, 0);

/** The lines of the body that never move, each from one point to another. */
const BONES: Array<[Vector3, Vector3]> = [
    [PELVIS, CHEST],
    [CHEST, NECK],
    [ROBOT.shoulder.left, ROBOT.shoulder.right],
    [HIP("left"), HIP("right")],
    ...SIDES.flatMap((side): Array<[Vector3, Vector3]> => [
        [HIP(side), KNEE(side)],
        [KNEE(side), ANKLE(side)],
        [ANKLE(side), TOE(side)]
    ])
];

/** Which of the robot's joints each block on the figure stands for, and where the fixed ones are. */
const BLOCKS: Array<{ key: string; group: JointReading["group"]; side: Side | null; names: string; at?: Vector3 }> = [
    { key: "waist", group: "waist", side: null, names: "", at: WAIST },
    ...SIDES.flatMap(side => [
        { key: `${side} shoulder`, group: "arms" as const, side, names: "shoulder", at: ROBOT.shoulder[side] },
        { key: `${side} elbow`, group: "arms" as const, side, names: "elbow" },
        { key: `${side} wrist`, group: "arms" as const, side, names: "wrist" },
        { key: `${side} hip`, group: "legs" as const, side, names: "hip", at: HIP(side) },
        { key: `${side} knee`, group: "legs" as const, side, names: "knee", at: KNEE(side) },
        { key: `${side} ankle`, group: "legs" as const, side, names: "ankle", at: ANKLE(side) }
    ])
];

const ORDER: JointState[] = ["ok", "warm", "hot"];

/** The worst state among the joints a block stands for. */
function stateOf(block: (typeof BLOCKS)[number], joints: JointReading[]): JointState {
    let worst: JointState = "ok";
    for (const joint of joints) {
        if (joint.group === block.group && joint.side === block.side && joint.name.startsWith(block.names) && ORDER.indexOf(joint.state) > ORDER.indexOf(worst)) {
            worst = joint.state;
        }
    }
    return worst;
}

/** A line of the figure between two fixed points. */
const Bone = ({ from, to, color }: { from: Vector3; to: Vector3; color: string }) => {
    const placed = useMemo(() => {
        const middle = new Vector3().addVectors(from, to).multiplyScalar(0.5);
        const length = from.distanceTo(to);
        const turned = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3().subVectors(to, from).normalize());
        return { middle, length, turned };
    }, [from, to]);
    return (
        <mesh position={placed.middle} quaternion={placed.turned} scale={[1, placed.length, 1]}>
            <boxGeometry args={[LINE, 1, LINE]} />
            <meshBasicMaterial color={color} transparent opacity={0.85} />
        </mesh>
    );
};

/**
 * The figure. `joints` colours its blocks, or leaves them plain when the
 * robot's readings are not arriving. A block that is hot throbs.
 */
export const Hologram = ({ pose, joints, ...props }: { pose: RobotPose; joints?: JointReading[] } & ThreeElements["group"]) => {
    const plain = useTheme().color;
    const colors: Record<ColorVariant, string> = {
        primary: plain,
        success: useTheme({ colorVariant: "success" }).color,
        warn: useTheme({ colorVariant: "warn" }).color,
        danger: useTheme({ colorVariant: "danger" }).color,
        info: useTheme({ colorVariant: "info" }).color
    };

    const limbs = useRef<Record<string, Group | null>>({});
    const blocks = useRef<Record<string, Mesh | null>>({});
    const ring = useRef<Group>(null);
    const states = BLOCKS.map(block => (joints ? stateOf(block, joints) : undefined));

    useFrame((state, delta) => {
        for (const side of SIDES) {
            const arm = pose[side];
            const upper = limbs.current[`${side} upper`];
            const fore = limbs.current[`${side} fore`];
            if (upper && fore) {
                stretch(upper, arm.shoulder, arm.elbow);
                stretch(fore, arm.elbow, arm.hand);
            }
            blocks.current[`${side} elbow`]?.position.copy(arm.elbow);
            blocks.current[`${side} wrist`]?.position.copy(arm.hand);
        }
        // Hot blocks throb, so they are found at a glance.
        const throb = 1 + 0.35 * (0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 9));
        BLOCKS.forEach((block, index) => blocks.current[block.key]?.scale.setScalar(states[index] === "hot" ? throb : 1));
        if (ring.current) {
            ring.current.rotation.z += delta * 0.4;
        }
    });

    return (
        <group {...props}>
            {/* The pad it stands on: two rings and a broken one that turns. */}
            <group rotation={[-Math.PI / 2, 0, 0]}>
                <mesh>
                    <ringGeometry args={[0.158, 0.162, 64]} />
                    <meshBasicMaterial color={plain} side={DoubleSide} />
                </mesh>
                <mesh>
                    <circleGeometry args={[0.158, 64]} />
                    <meshBasicMaterial color={plain} transparent opacity={0.07} side={DoubleSide} depthWrite={false} />
                </mesh>
                <group ref={ring}>
                    {[0, 1, 2].map(part => (
                        <mesh key={part} rotation={[0, 0, (part * Math.PI * 2) / 3]}>
                            <ringGeometry args={[0.176, 0.184, 32, 1, 0, Math.PI / 2.6]} />
                            <meshBasicMaterial color={plain} transparent opacity={0.6} side={DoubleSide} />
                        </mesh>
                    ))}
                </group>
            </group>

            <group scale={SIZE}>
                {BONES.map(([from, to], index) => (
                    <Bone key={index} from={from} to={to} color={plain} />
                ))}
                {/* The arms, which move. */}
                {SIDES.flatMap(side =>
                    ["upper", "fore"].map(part => (
                        <group
                            key={`${side} ${part}`}
                            ref={group => {
                                limbs.current[`${side} ${part}`] = group;
                            }}>
                            <mesh>
                                <boxGeometry args={[LINE, 1, LINE]} />
                                <meshBasicMaterial color={plain} transparent opacity={0.85} />
                            </mesh>
                        </group>
                    ))
                )}
                {/* The head, which is where the camera is. */}
                <mesh position={[0, 1.2, -0.01]}>
                    <boxGeometry args={[0.13, 0.15, 0.13]} />
                    <meshBasicMaterial color={plain} wireframe />
                </mesh>
                <mesh position={[0, 1.22, -0.08]}>
                    <boxGeometry args={[0.07, 0.03, 0.02]} />
                    <meshBasicMaterial color={plain} />
                </mesh>

                {BLOCKS.map((block, index) => {
                    const state = states[index];
                    return (
                        <mesh
                            key={block.key}
                            position={block.at}
                            ref={mesh => {
                                blocks.current[block.key] = mesh;
                            }}>
                            <boxGeometry args={[BLOCK, BLOCK, BLOCK]} />
                            <meshBasicMaterial color={state ? colors[jointVariant(state)] : plain} transparent opacity={state ? 1 : 0.4} />
                        </mesh>
                    );
                })}
            </group>
        </group>
    );
};
