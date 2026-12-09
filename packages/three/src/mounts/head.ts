import type { RootState } from "@react-three/fiber";
import { Matrix4, Quaternion, Vector3 } from "three";

const position = new Vector3();
const quaternion = new Quaternion();
const scale = new Vector3(1, 1, 1);

/**
 * Writes the viewer's head pose, in world space, into `target`.
 *
 * In a VR session this is the pose the headset reported for the frame about to
 * be drawn. three copies that onto the scene camera only while rendering, so
 * inside `useFrame` the camera itself is still a frame behind, which shows as
 * judder on anything pinned to the view.
 */
export function readHeadMatrix(state: RootState, target: Matrix4): Matrix4 {
    const { gl, camera } = state;

    if (!gl.xr.isPresenting) {
        camera.updateWorldMatrix(true, false);
        return target.copy(camera.matrixWorld);
    }

    // One camera per eye; the head sits between them. The list is empty until the session's first frame.
    const eyes: readonly { position: Vector3; quaternion: Quaternion }[] = gl.xr.getCamera().cameras;
    if (eyes.length === 0) {
        camera.updateWorldMatrix(true, false);
        return target.copy(camera.matrixWorld);
    }
    position.set(0, 0, 0);
    for (const eye of eyes) {
        position.add(eye.position);
    }
    position.divideScalar(eyes.length);
    quaternion.copy(eyes[0].quaternion);
    target.compose(position, quaternion, scale);

    // The headset reports poses relative to the XR origin, which is the scene camera's parent.
    if (camera.parent) {
        camera.parent.updateWorldMatrix(true, false);
        target.premultiply(camera.parent.matrixWorld);
    }
    return target;
}
