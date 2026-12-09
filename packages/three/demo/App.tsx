import React, { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Container } from "@react-three/uikit";
import { createXRStore, noEvents, PointerEvents, XR } from "@react-three/xr";
import { BlinkAnimation, Button, Group, Page, Panel, ProgressBar, ProgressCircle, Section, Switch, Tag, Theme, useTheme, Value } from "../src";
import { installEmulator } from "./emulator";

// The demo installs its own emulator (see emulator.ts), so the store's built-in one is off.
// It also has its own ENTER VR button, so the store does not offer a session to the browser.
const store = createXRStore({ emulate: false, offerSession: false });
const emulatorReady = installEmulator();

/** The option list stands in for the Dropdown, which arrives with the next batch of components. */
const OPTIONS = ["BRC.292", "TTL.667"];

const randomBetween = (min: number, max: number) => Number((min + Math.random() * (max - min)).toFixed(2));
const generateReadings = () => [randomBetween(212.23, 215.12), randomBetween(56.5, 56.8), 9.8, randomBetween(77, 87), randomBetween(22, 44), randomBetween(98, 100)];

/** The 3D version of the React Native package's "Example 1" story. */
const Demo = () => {
    const theme = useTheme();
    const scale = theme.settings.scale;
    const [readings, setReadings] = useState(generateReadings);
    const [on, setOn] = useState(false);
    const [option, setOption] = useState<string>();
    const [committed, setCommitted] = useState<string>();
    const [boot, setBoot] = useState(0);

    // One reading drifts every 1.5 s, so the values and gauges keep moving.
    useEffect(() => {
        const timer = setInterval(() => {
            setReadings(current => {
                const next = [...current];
                const index = Math.floor(Math.random() * next.length);
                next[index] = generateReadings()[index];
                return next;
            });
        }, 1500);
        return () => clearInterval(timer);
    }, []);

    const percent = (index: number) => ({ number: readings[index], suffix: "%" });

    return (
        <>
            {/* REBOOT changes the key, which remounts the page and replays its power-up. */}
            <Panel key={boot} position={[0, 1.5, -1.6]} width={1000}>
                <Page title="LFE" description="VITA SURVIVAL SYSTEMS J-SERIES">
                    <Section direction="horizontal" flexWrap="wrap">
                        <Section flexGrow={1} flexShrink={1} flexBasis={0}>
                            <Group title="VAR SNS">
                                <BlinkAnimation animationDelay={0}>
                                    <Value label="TMP" value={{ number: readings[0], suffix: "°C" }} />
                                </BlinkAnimation>
                                <BlinkAnimation animationDelay={500}>
                                    <Value label="HUM" value={percent(1)} />
                                </BlinkAnimation>
                                <BlinkAnimation animationDelay={1000}>
                                    <Value label="GRV" value={{ number: readings[2], suffix: "G" }} />
                                </BlinkAnimation>
                            </Group>
                            {/* No delay given, so each gauge picks a random one and they power up out of step. */}
                            <Group direction="horizontal">
                                <BlinkAnimation>
                                    <ProgressBar title="CLT FLW" fill={100} displayValue="100%" />
                                </BlinkAnimation>
                                <BlinkAnimation>
                                    <ProgressBar title="HT ECN" fill={readings[3]} displayValue={percent(3)} colorVariant="danger" />
                                </BlinkAnimation>
                                <BlinkAnimation>
                                    <ProgressCircle title="EMT VAR" fill={readings[4]} displayValue={percent(4)} />
                                </BlinkAnimation>
                                <BlinkAnimation>
                                    <ProgressCircle title="TNK PRS" colorVariant="success" fill={readings[5]} displayValue={percent(5)} />
                                </BlinkAnimation>
                            </Group>
                        </Section>

                        <Section flexGrow={1} flexShrink={1} flexBasis={0}>
                            <Group title="GRV PHS CMT">
                                <BlinkAnimation>
                                    <Switch value={on} onChange={setOn} onTitle="PRG ON" offTitle="PRG OFF" />
                                </BlinkAnimation>
                                {/* Blinks on with the switch and blinks back off with it. */}
                                <BlinkAnimation visible={on} animationDelay={0}>
                                    <Container flexDirection="row" flexWrap="wrap" gap={10}>
                                        {OPTIONS.map(name => (
                                            <Button key={name} title={name} outlined={option !== name} onPress={() => setOption(name)} />
                                        ))}
                                        <Button
                                            title="COMMIT"
                                            disabled={!option}
                                            colorVariant="warn"
                                            onPress={() => {
                                                setCommitted(option);
                                                setOption(undefined);
                                            }}
                                        />
                                    </Container>
                                </BlinkAnimation>
                            </Group>
                            <BlinkAnimation visible={on && committed !== undefined} animationDelay={0}>
                                <Group title="GRV PRG">
                                    <BlinkAnimation key={committed} animationDelay={0}>
                                        <Value label="CGL" value={committed} />
                                    </BlinkAnimation>
                                    <ProgressCircle title="TNK PRS" style="center" fill={readings[5]} displayValue={percent(5)} />
                                </Group>
                            </BlinkAnimation>
                        </Section>
                    </Section>
                </Page>
            </Panel>

            {/* No page colour behind this one: the cut corners show the scene through them. */}
            <Panel position={[1.02, 1.5, -1.3]} rotation={[0, -0.6, 0]} background={false} gap={scale * 4}>
                <BlinkAnimation>
                    <Button title="REBOOT" colorVariant="info" outlined onPress={() => setBoot(count => count + 1)} />
                </BlinkAnimation>
                <BlinkAnimation>
                    <Button title="EJECT" colorVariant="danger" />
                </BlinkAnimation>
                <BlinkAnimation>
                    <Button title="HOLD" colorVariant="info" disabled />
                </BlinkAnimation>
                <Container flexDirection="row" gap={scale * 3}>
                    <BlinkAnimation>
                        <Tag label="NOMINAL" colorVariant="success" />
                    </BlinkAnimation>
                    <BlinkAnimation>
                        <Tag label="TTL.667" colorVariant="warn" />
                    </BlinkAnimation>
                </Container>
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
            camera={{ position: [0.2, 1.5, 0.35], rotation: [0, 0, 0], fov: 55 }}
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
