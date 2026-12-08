import React, { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Container } from "@react-three/uikit";
import { createXRStore, noEvents, PointerEvents, XR } from "@react-three/xr";
import { BlinkAnimation, Box, Button, Chip, Panel, Text, Theme, useTheme } from "../src";
import { installEmulator } from "./emulator";

// The demo installs its own emulator (see emulator.ts), so the store's built-in one is off.
// It also has its own ENTER VR button, so the store does not offer a session to the browser.
const store = createXRStore({ emulate: false, offerSession: false });
const emulatorReady = installEmulator();

const Demo = () => {
    const theme = useTheme();
    const scale = theme.settings.scale;
    const [commits, setCommits] = useState(0);
    const [armed, setArmed] = useState(false);
    const [boot, setBoot] = useState(0);

    return (
        <>
            <Panel position={[0, 1.5, -1.1]} width={600} gap={theme.innerPadding * 2}>
                <Text fontSize={theme.subTitleFontSize}>VITA SURVIVAL SYSTEMS J-SERIES</Text>

                {/* Each BlinkAnimation picks its own random delay, so the panel powers up
                    out of step. REBOOT remounts this block to replay it. */}
                <Container key={boot} flexDirection="column" gap={theme.innerPadding * 2}>
                    <BlinkAnimation>
                        <Box flexDirection="row" alignItems="center" justifyContent="space-between">
                            <Text>GRV PHS CMT</Text>
                            <Text colorVariant="success" fontSize={theme.valueFontSize}>
                                {commits} CMT
                            </Text>
                        </Box>
                    </BlinkAnimation>

                    <Container flexDirection="row" flexWrap="wrap" gap={scale * 4}>
                        <BlinkAnimation>
                            <Button title="COMMIT" onPress={() => setCommits(count => count + 1)} />
                        </BlinkAnimation>
                        <BlinkAnimation>
                            <Button title={armed ? "DISARM" : "ARM"} outlined onPress={() => setArmed(value => !value)} />
                        </BlinkAnimation>
                        <BlinkAnimation>
                            <Button title="LOCKED" colorVariant="warn" disabled />
                        </BlinkAnimation>
                        <BlinkAnimation>
                            <Button title="REBOOT" colorVariant="info" outlined onPress={() => setBoot(count => count + 1)} />
                        </BlinkAnimation>
                    </Container>

                    {/* Blinks on when armed and blinks back off when disarmed. */}
                    <BlinkAnimation visible={armed} animationDelay={0}>
                        <Box colorVariant="danger" flexDirection="row" alignItems="center" justifyContent="space-between">
                            <Text colorVariant="danger">PRG ARMED</Text>
                            <Button title="PURGE" colorVariant="danger" onPress={() => setCommits(0)} />
                        </Box>
                    </BlinkAnimation>

                    <Container flexDirection="row" gap={scale * 3}>
                        <BlinkAnimation>
                            <Chip colorVariant="info">
                                <Text color={theme.backgroundColor}>BRC.292</Text>
                            </Chip>
                        </BlinkAnimation>
                        <BlinkAnimation>
                            <Chip colorVariant="success">
                                <Text color={theme.backgroundColor}>NOMINAL</Text>
                            </Chip>
                        </BlinkAnimation>
                        <BlinkAnimation>
                            <Chip colorVariant="warn" outlined>
                                <Text colorVariant="warn">TTL.667</Text>
                            </Chip>
                        </BlinkAnimation>
                    </Container>
                </Container>
            </Panel>

            {/* No page colour behind this one: the cut corners show the scene through them. */}
            <Panel position={[0.74, 1.5, -0.95]} rotation={[0, -0.6, 0]} background={false} gap={scale * 4}>
                <BlinkAnimation>
                    <Button title="STANDBY" outlined />
                </BlinkAnimation>
                <BlinkAnimation>
                    <Button title="EJECT" colorVariant="danger" />
                </BlinkAnimation>
                <BlinkAnimation>
                    <Button title="HOLD" colorVariant="info" disabled />
                </BlinkAnimation>
            </Panel>
        </>
    );
};

export const App = () => (
    <>
        <button
            id="enter-vr"
            onClick={() => emulatorReady.then(() => store.enterVR())}
            style={{
                position: "absolute",
                zIndex: 1,
                top: 16,
                left: 16,
                padding: "10px 16px",
                font: "600 13px ui-monospace, Menlo, monospace",
                letterSpacing: "0.08em",
                color: "#E1E3DF",
                background: "transparent",
                border: "2px solid #E1E3DF",
                cursor: "pointer"
            }}>
            ENTER VR
        </button>
        <Canvas
            flat
            events={noEvents}
            // Desktop view only; in a VR session the headset drives the camera from the floor origin.
            camera={{ position: [0.12, 1.5, 0.35], rotation: [0, 0, 0], fov: 55 }}
            style={{ touchAction: "none" }}
            // Exposed for poking at the scene and the emulated headset from the browser console.
            onCreated={state => emulatorReady.then(device => ((window as any).__spike = { state, store, device }))}>
            <PointerEvents />
            <color attach="background" args={["#070b14"]} />
            <XR store={store}>
                <gridHelper args={[20, 40, "#27466b", "#14233a"]} />
                <Theme>
                    <Demo />
                </Theme>
            </XR>
        </Canvas>
    </>
);
