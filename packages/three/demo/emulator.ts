import { XRDevice, metaQuest3 } from "iwer";
import { DevUI } from "@iwer/devui";

/**
 * Installs a Quest 3 emulator when the browser cannot start a real VR session,
 * so "Enter VR" works on a desktop. On a headset this does nothing.
 *
 * @react-three/xr is meant to do this itself, but the emulator it bundles now
 * declines to install whenever `navigator.xr` exists, and desktop Chrome always
 * has it. Forcing the install here is the workaround.
 */
export function installEmulator(): Promise<XRDevice | undefined> {
    // Cached so a hot reload of the demo reuses the device instead of finding
    // the emulator already installed and concluding a real headset is present.
    return (installed ??= install());
}

let installed: Promise<XRDevice | undefined> | undefined;

async function install(): Promise<XRDevice | undefined> {
    const supported = await navigator.xr?.isSessionSupported("immersive-vr").catch(() => false);
    if (supported) {
        return undefined;
    }

    const device = new XRDevice(metaQuest3);
    device.installRuntime({ forceInstall: true });
    device.installDevUI(DevUI);
    return device;
}
