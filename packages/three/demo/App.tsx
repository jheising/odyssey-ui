import React, { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Container } from "@react-three/uikit";
import { createXRStore, noEvents, PointerEvents, XR } from "@react-three/xr";
import {
    BlinkAnimation,
    Brackets,
    Button,
    Dropdown,
    Fields,
    Group,
    HeadMount,
    Input,
    Menu,
    MenuItem,
    Meter,
    Notice,
    Page,
    Panel,
    playSound,
    ProgressBar,
    ProgressCircle,
    ScreenOverlay,
    ScrollArea,
    Section,
    Status,
    Switch,
    Tag,
    Text,
    Theme,
    useSound,
    useTheme,
    Value,
    Veil,
    WristMount,
    type Option
} from "../src";
import fontUrl from "odyssey-ui-core/assets/default-font.ttf?url";
import { installEmulator } from "./emulator";

// The demo installs its own emulator (see emulator.ts), so the store's built-in one is off.
// It also has its own ENTER VR button, so the store does not offer a session to the browser.
// Foveation is off: three.js asks for the most by default, which the Quest's browser shows as a faint dark
// rectangle over most of the view, and which blurs text away from the centre.
const store = createXRStore({ emulate: false, offerSession: false, foveation: 0 });
const emulatorReady = installEmulator();

const OPTIONS: Option[] = ["BRC.292", "BRC.789", "TTL.667", "TTL.187", "TTL.556", "RLN.111", "PRB.313"].map(name => ({ name }));

const NETWORKS: Array<[name: string, signal: number]> = [
    ["BAY-2-5G", 82],
    ["ROBOT-NET", 77],
    ["WORKSHOP", 41],
    ["GUEST", 33],
    ["DOCK-A", 18]
];

const randomBetween = (min: number, max: number) => Number((min + Math.random() * (max - min)).toFixed(2));
const generateReadings = () => [randomBetween(212.23, 215.12), randomBetween(56.5, 56.8), 9.8, randomBetween(77, 87), randomBetween(22, 44), randomBetween(98, 100)];

/** The 3D version of the React Native package's "Example 1" story. */
const Demo = ({ sound, onSoundChange }: { sound: boolean; onSoundChange: (sound: boolean) => void }) => {
    const theme = useTheme();
    const scale = theme.settings.scale;
    const [readings, setReadings] = useState(generateReadings);
    const [on, setOn] = useState(false);
    const [commitOption, setCommitOption] = useState<Option>();
    const [committedOption, setCommittedOption] = useState<Option>();
    const [boot, setBoot] = useState(0);
    const [link, setLink] = useState(true);
    const [grid, setGrid] = useState(true);
    const [network, setNetwork] = useState("ROBOT-NET");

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

    // The alarm belongs to no control: an interface sounds it when something needs attention.
    // Here that is the camera link dropping.
    const play = useSound();
    useEffect(() => {
        if (!link) {
            play("alarm");
        }
    }, [link]);

    const percent = (index: number) => ({ number: readings[index], suffix: "%" });

    return (
        <>
            {/* REBOOT changes the key, which remounts the page and replays its power-up, panel sound included. */}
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
                                    <Container flexDirection="row" gap={10}>
                                        <Container flexDirection="column" flexGrow={1} flexShrink={1} flexBasis={0}>
                                            <Dropdown placeholderText="SET GRV LVL" options={OPTIONS} value={commitOption} onChange={option => setCommitOption(option)} />
                                        </Container>
                                        <Button
                                            title="COMMIT"
                                            disabled={!commitOption}
                                            colorVariant="warn"
                                            onPress={() => {
                                                setCommittedOption(commitOption);
                                                setCommitOption(undefined);
                                            }}
                                        />
                                    </Container>
                                </BlinkAnimation>
                            </Group>
                            <BlinkAnimation visible={on && committedOption !== undefined} animationDelay={0}>
                                <Group title="GRV PRG">
                                    <BlinkAnimation key={committedOption?.name} animationDelay={0}>
                                        <Value label="CGL" value={committedOption?.name} />
                                    </BlinkAnimation>
                                    <ProgressCircle title="TNK PRS" style="center" fill={readings[5]} displayValue={percent(5)} />
                                </Group>
                            </BlinkAnimation>
                        </Section>
                    </Section>
                </Page>
                {/* Last, so it lies over the whole panel: darkened edges and a fine grid. */}
                <ScreenOverlay gridOpacity={grid ? undefined : 0} />
            </Panel>

            {/* A robot operator's console: status, a menu, a camera frame, meters, notices and a scrolling list. */}
            <Panel position={[-1.2, 1.5, -1.2]} rotation={[0, 0.8, 0]} width={470} gap={scale * 4}>
                <Container flexDirection="row" gap={scale * 3}>
                    <BlinkAnimation flexGrow={1} flexShrink={1} flexBasis={0}>
                        <Status label="LINK" value={link ? "LIVE" : "LOST"} lamp={link ? "on" : "beat"} colorVariant={link ? "success" : "danger"} />
                    </BlinkAnimation>
                    <BlinkAnimation>
                        <Menu label="MENU" align="end">
                            <MenuItem code="LNK" on={link} onSelect={() => setLink(value => !value)}>
                                Camera link
                            </MenuItem>
                            <MenuItem code="GRD" on={grid} onSelect={() => setGrid(value => !value)}>
                                Screen grid
                            </MenuItem>
                            <MenuItem
                                code="SND"
                                on={sound}
                                onSelect={() => {
                                    // The press that switches sound on lands while it is still off, so it makes no beep of its own.
                                    if (!sound) {
                                        playSound("beep");
                                    }
                                    onSoundChange(!sound);
                                }}>
                                Sound
                            </MenuItem>
                            <MenuItem code="RBT" onSelect={() => setBoot(count => count + 1)}>
                                Reboot console
                            </MenuItem>
                        </Menu>
                    </BlinkAnimation>
                </Container>

                <BlinkAnimation>
                    <Brackets>
                        <Container height={150} backgroundColor="#04070d" alignItems="center" justifyContent="center">
                            <Text>HEAD CAMERA</Text>
                        </Container>
                        {/* Blinks on over the picture when the link drops, and off again when it is back. */}
                        <BlinkAnimation visible={!link} animationDelay={0} positionType="absolute" inset={0}>
                            <Veil word="NO SIGNAL">Picture stopped 4 s ago</Veil>
                        </BlinkAnimation>
                    </Brackets>
                </BlinkAnimation>

                {/* Three kinds of field in one column; their label blocks take the widest one's width. */}
                <Fields>
                    <BlinkAnimation>
                        <Meter label="BAT" level={readings[3] / 100} colorVariant="success" />
                    </BlinkAnimation>
                    <BlinkAnimation>
                        <Meter label="SIG" level={link ? readings[4] / 100 : null} />
                    </BlinkAnimation>
                    <BlinkAnimation>
                        <Value label="BOARD TEMP" value={{ number: Number((readings[1] - 15).toFixed(1)), suffix: "°C" }} />
                    </BlinkAnimation>
                </Fields>

                <Notice>Robot is holding position</Notice>
                <Notice colorVariant="warn" beat>
                    Waiting for the arm to settle
                </Notice>

                <Group title="NETWORKS">
                    <ScrollArea height={3 * scale * 22 - scale * 2}>
                        {NETWORKS.map(([name, signal]) => (
                            <Status compact key={name} label={`${signal}%`} value={name} lamp={name === network ? "on" : "off"} lampAlign="right" onPress={() => setNetwork(name)} />
                        ))}
                    </ScrollArea>
                </Group>
                <ScreenOverlay gridOpacity={grid ? undefined : 0} />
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
                <BlinkAnimation>
                    <Input placeholder="CALLSIGN" />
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

            {/* A status strip that stays low in view and drifts back in front when you turn away from it. */}
            <HeadMount offset={[0, -0.36, -0.9]}>
                <Panel background={false} flexDirection="row" gap={scale * 3}>
                    <BlinkAnimation>
                        <Tag label="VITA LINK" colorVariant="success" />
                    </BlinkAnimation>
                    <BlinkAnimation>
                        <Tag label={committedOption?.name ?? "NO PRG"} colorVariant="warn" />
                    </BlinkAnimation>
                </Panel>
            </HeadMount>

            {/* VR only: a readout on the left wrist that blinks on when you look at it, like checking a watch. */}
            <WristMount hand="left" facingAngle={55}>
                {facing => (
                    <Panel background={false} width={300} gap={scale * 3}>
                        <BlinkAnimation visible={facing} animationDelay={0}>
                            <Value label="HUM" value={percent(1)} />
                        </BlinkAnimation>
                        <BlinkAnimation visible={facing} animationDelay={150}>
                            <Button title="REBOOT" colorVariant="info" outlined onPress={() => setBoot(count => count + 1)} />
                        </BlinkAnimation>
                    </Panel>
                )}
            </WristMount>
        </>
    );
};

export const App = () => {
    // The whole interface's sound, switched from the console's menu.
    const [sound, setSound] = useState(true);

    return (
        <>
            {/* The page's one HTML control is set in the library's font too. */}
            <style>{`@font-face { font-family: "odyssey"; src: url(${fontUrl}); }`}</style>
            <button
                id="enter-vr"
                onClick={() => emulatorReady.then(() => store.enterVR())}
                style={{
                    position: "absolute",
                    zIndex: 1,
                    top: 16,
                    left: 16,
                    padding: "10px 16px",
                    font: "13px odyssey, ui-monospace, Menlo, monospace",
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
                camera={{ position: [0, 1.5, 1.9], rotation: [0, 0, 0], fov: 55 }}
                style={{ touchAction: "none" }}
                // Exposed for poking at the scene and the emulated headset from the browser console.
                onCreated={state => emulatorReady.then(device => ((window as any).__spike = { state, store, device }))}>
                <PointerEvents />
                <color attach="background" args={["#070b14"]} />
                <XR store={store}>
                    <gridHelper args={[20, 40, "#27466b", "#14233a"]} />
                    {/* One switch for every sound the interface makes. */}
                    <Theme sound={sound}>
                        <Demo sound={sound} onSoundChange={setSound} />
                    </Theme>
                </XR>
            </Canvas>
        </>
    );
};
