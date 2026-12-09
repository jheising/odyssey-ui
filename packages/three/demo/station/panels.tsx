import React, { useMemo, useState, type ReactNode } from "react";
import { Container, withOpacity } from "@react-three/uikit";
import type { DisplayValue } from "odyssey-ui-core";
import { BlinkAnimation, Button, Fields, Group, Input, Lamp, Meter, Notice, Panel, ScrollArea, Status, Tag, Text, useTheme, Value, type ColorVariant, type LampState } from "../../src";
import { jointVariant, variantOf, type FeedState, type JointReading, type Readings, type Wifi } from "./sim";

// The station's panels, each made of the library's parts. The station's own
// page stacks them down one side of the window; here each is a group of its
// own, stood where there is room for it around the operator.

type Place = Pick<Parameters<typeof Panel>[0], "position" | "rotation" | "width">;

/** What a panel is headed by: its code on a block, its name if it is given one, and how it stands at the far end. */
export const Heading = ({ code, title, colorVariant, children }: { code: string; title?: string; colorVariant?: ColorVariant; children?: ReactNode }) => {
    const scale = useTheme().settings.scale;
    return (
        <Container flexDirection="row" alignItems="center" gap={scale * 3}>
            <Tag label={code} colorVariant={colorVariant} />
            {title && (
                <Text uppercase colorVariant={colorVariant}>
                    {title}
                </Text>
            )}
            <Container flexGrow={1} />
            {children}
        </Container>
    );
};

/** How something stands, in one word behind a lamp. It blinks on afresh whenever the word changes. */
export const Standing = ({ word, colorVariant, lamp }: { word: string; colorVariant?: ColorVariant; lamp: LampState }) => {
    const scale = useTheme().settings.scale;
    return (
        <BlinkAnimation key={word} animationDelay={0} flexDirection="row" alignItems="center" gap={scale * 3}>
            <Lamp colorVariant={colorVariant} state={lamp} />
            <Tag label={word} colorVariant={colorVariant} />
        </BlinkAnimation>
    );
};

/**
 * One of the sets of readings the menu switches on and off. Like everything
 * in the station it has no screen behind it and floats in the room. Switched
 * off, its content blinks out and then it is gone.
 */
export const SidePanel = ({ showing, children, ...place }: Place & { showing: boolean; children: ReactNode }) => {
    const scale = useTheme().settings.scale;
    const [present, setPresent] = useState(showing);
    if (showing && !present) {
        setPresent(true);
    }
    if (!present) {
        return null;
    }
    return (
        <Panel background={false} {...place}>
            <BlinkAnimation visible={showing} animationDelay={0} flexDirection="column" gap={scale * 4} onExited={() => setPresent(false)}>
                {children}
            </BlinkAnimation>
        </Panel>
    );
};

interface Reading {
    label: string;
    /** Left out when it is not known, which shows as dashes. */
    value?: DisplayValue;
    colorVariant?: ColorVariant;
}

/** Readings in columns, read across and then down. Each column's labels line up. */
export const Readouts = ({ list, columns = 2 }: { list: Reading[]; columns?: number }) => {
    const scale = useTheme().settings.scale;
    return (
        <Container flexDirection="row" gap={scale * 3}>
            {Array.from({ length: columns }, (_, column) => (
                <Fields key={column} flexGrow={1} flexShrink={1} flexBasis={0}>
                    {list
                        .filter((_, index) => index % columns === column)
                        .map(reading => (
                            <BlinkAnimation key={reading.label}>
                                <Value label={reading.label} value={reading.value ?? "--"} colorVariant={reading.colorVariant} />
                            </BlinkAnimation>
                        ))}
                </Fields>
            ))}
        </Container>
    );
};

const tenths = (value: number) => Number(value.toFixed(1));

/** One line of the joint table: a name, and a figure for each side or one for the middle. */
const JointRow = ({ name, cells, heading }: { name: string; cells: [ReactNode, ReactNode]; heading?: boolean }) => {
    const theme = useTheme();
    const faint = useMemo(() => withOpacity(theme.color, 0.6), [theme.color]);
    const line = heading ? { borderBottomWidth: theme.borderWidth / 2, borderColor: faint } : undefined;
    return (
        <Container flexDirection="row" alignItems="center" flexShrink={0} paddingY={theme.settings.scale} {...line}>
            <Text uppercase flexGrow={1} flexShrink={1} flexBasis={0} color={heading ? faint : theme.color}>
                {name}
            </Text>
            {cells.map((cell, index) => (
                <Container key={index} width={theme.settings.scale * 26} justifyContent="flex-end">
                    {typeof cell === "string" ? <Text color={faint}>{cell}</Text> : cell}
                </Container>
            ))}
        </Container>
    );
};

/** A joint's temperature in the colour of its state. */
const Degrees = ({ joint }: { joint?: JointReading }) => (joint ? <Text colorVariant={jointVariant(joint.state)}>{`${Math.round(joint.celsius)}°C`}</Text> : null);

/** Every joint motor's temperature, arranged as the body is. */
const JointTable = ({ joints }: { joints: JointReading[] }) => {
    const groups = [...new Set(joints.map(joint => joint.group))];
    return (
        <>
            {groups.map(group => {
                const inGroup = joints.filter(joint => joint.group === group);
                const sided = inGroup.some(joint => joint.side !== null);
                const names = [...new Set(inGroup.map(joint => joint.name))];
                const find = (name: string, side: JointReading["side"]) => inGroup.find(joint => joint.name === name && joint.side === side);
                return (
                    <React.Fragment key={group}>
                        <JointRow heading name={group} cells={sided ? ["LEFT", "RIGHT"] : ["", ""]} />
                        {names.map(name => (
                            <JointRow key={name} name={name} cells={sided ? [<Degrees joint={find(name, "left")} />, <Degrees joint={find(name, "right")} />] : [null, <Degrees joint={find(name, null)} />]} />
                        ))}
                    </React.Fragment>
                );
            })}
        </>
    );
};

/**
 * What the robot reports about itself: the battery in full, the main board,
 * and every joint motor's temperature. The figure on the desk shows the same
 * joints at a glance; this has the numbers.
 */
export const Diagnostics = ({ readings, state }: { readings: Readings; state: FeedState }) => {
    const scale = useTheme().settings.scale;
    const { battery, board } = readings;
    const live = state === "live";
    return (
        <>
            <Heading code="DGN" />
            {(state === "stale" || state === "down") && (
                <Notice colorVariant={variantOf(state)} beat>
                    The robot is not sending its readings
                </Notice>
            )}
            <Readouts
                list={[
                    { label: "VOLTS", value: live ? { number: tenths(battery.volts), suffix: "V" } : undefined },
                    { label: battery.amps > 0.2 ? "CHG" : "DRAW", value: live ? { number: tenths(Math.abs(battery.amps)), suffix: "A" } : undefined },
                    { label: "BATT", value: live ? { number: battery.celsius, suffix: "°C" } : undefined },
                    { label: "HEALTH", value: live ? { number: battery.health, suffix: "%" } : undefined },
                    { label: "CYCLES", value: live ? battery.cycles : undefined },
                    { label: "BOARD", value: live ? { number: board.celsius, suffix: "°C" } : undefined }
                ]}
            />
            <Group title="JOINT TEMPERATURES">
                <ScrollArea height={scale * 78} gap={0}>
                    <JointTable joints={live ? readings.joints : []} />
                </ScrollArea>
            </Group>
        </>
    );
};

/** The picture's own readings: how big it is, how often it comes and how much it carries. None is known without a picture. */
export const Picture = () => (
    <>
        <Heading code="PIC" />
        <Readouts columns={1} list={[{ label: "SIZE" }, { label: "RATE" }, { label: "DATA" }]} />
    </>
);

/** The video's delay, and the button that measures it. It is measured on the picture, so without one it cannot be. */
export const DelayMeasure = () => (
    <>
        <Heading code="DLY" />
        <Readouts columns={1} list={[{ label: "DELAY" }]} />
        <Notice colorVariant="warn">No picture to measure</Notice>
        <Button title="MEASURE" outlined disabled />
    </>
);

/** A button that takes its share of a row. */
const Shared = ({ children }: { children: ReactNode }) => (
    <Container flexDirection="column" flexGrow={1} flexShrink={1} flexBasis={0}>
        {children}
    </Container>
);

const ATTEMPT: Record<NonNullable<Wifi["attempt"]>["state"], ColorVariant> = { joining: "warn", joined: "success", "went back": "warn" };

/**
 * The robot's Wi-Fi: the network it is on, and moving it to another. Moving
 * it is asked for twice, because a station that reaches the robot over the
 * old network loses it once the robot has joined the new one.
 */
export const Network = ({ wifi }: { wifi: Wifi }) => {
    const scale = useTheme().settings.scale;
    const [ssid, setSsid] = useState("");
    const [password, setPassword] = useState("");
    // Whether Join has been pressed once, and the question is showing.
    const [sure, setSure] = useState(false);

    const chosen = wifi.heard.find(network => network.ssid === ssid);
    // A network the robot has saved needs no password again; an open one never does.
    const needsPassword = ssid !== "" && !chosen?.saved && (chosen ? chosen.secured : true);
    const joining = wifi.attempt?.state === "joining";
    const ready = ssid !== "" && ssid !== wifi.link.ssid && !joining && (!needsPassword || password.length >= 8);

    const choose = (name: string) => {
        setSsid(name.toUpperCase());
        setPassword("");
        setSure(false);
    };

    return (
        <>
            <Heading code="NET" />
            <Readouts
                list={[
                    { label: "ON", value: wifi.link.ssid },
                    { label: "SIGNAL", value: { number: wifi.link.signal, suffix: "%" } },
                    { label: "ADDR", value: wifi.link.address },
                    { label: "HOST", value: `${wifi.name}.LOCAL`.toUpperCase() }
                ]}
            />
            {wifi.attempt && (
                <BlinkAnimation key={wifi.attempt.state} animationDelay={0}>
                    <Notice colorVariant={ATTEMPT[wifi.attempt.state]} beat={joining}>
                        {joining ? `Trying ${wifi.attempt.ssid}` : wifi.attempt.detail}
                    </Notice>
                </BlinkAnimation>
            )}

            <Group title="MOVE TO ANOTHER NETWORK">
                <ScrollArea height={3 * scale * 22 - scale * 2}>
                    {wifi.heard.map(network => {
                        const standing = network.ssid === wifi.link.ssid ? "ON IT" : network.saved ? "SAVED" : network.secured ? "LOCKED" : "OPEN";
                        return (
                            <Status
                                compact
                                key={network.ssid}
                                label={`${network.signal}%`}
                                value={`${network.ssid} (${standing})`}
                                colorVariant={network.ssid === wifi.link.ssid ? "success" : undefined}
                                lamp={network.ssid === ssid ? "on" : "off"}
                                lampAlign="right"
                                onPress={() => choose(network.ssid)}
                            />
                        );
                    })}
                </ScrollArea>
                <Input placeholder="OR TYPE A NAME" value={ssid} onValueChange={choose} />
                {needsPassword && (
                    <BlinkAnimation animationDelay={0}>
                        <Input
                            type="password"
                            placeholder="PASSWORD, 8 OR MORE"
                            value={password}
                            onValueChange={value => {
                                setPassword(value);
                                setSure(false);
                            }}
                        />
                    </BlinkAnimation>
                )}
                {sure ? (
                    <BlinkAnimation animationDelay={0} flexDirection="column" gap={scale * 3}>
                        <Notice colorVariant="warn">{`Move the robot to ${ssid}? It tries for ${wifi.waitS} seconds and comes back to ${wifi.link.ssid} if it cannot join`}</Notice>
                        <Container flexDirection="row" gap={scale * 3}>
                            <Shared>
                                <Button
                                    title="YES, MOVE IT"
                                    colorVariant="warn"
                                    onPress={() => {
                                        setSure(false);
                                        wifi.join(ssid, password);
                                        setPassword("");
                                    }}
                                />
                            </Shared>
                            <Shared>
                                <Button title="CANCEL" outlined onPress={() => setSure(false)} />
                            </Shared>
                        </Container>
                    </BlinkAnimation>
                ) : (
                    <Container flexDirection="row" gap={scale * 3}>
                        <Shared>
                            <Button title={wifi.looking ? "LOOKING" : "LOOK AGAIN"} outlined disabled={wifi.looking || joining} onPress={wifi.look} />
                        </Shared>
                        <Shared>
                            <Button title="JOIN" disabled={!ready} onPress={() => setSure(true)} />
                        </Shared>
                    </Container>
                )}
            </Group>
        </>
    );
};

/** A vitals scan of whoever the camera is looking at: what it measures, and the button that starts one. It reads a face in the picture, so without one it cannot start. */
export const VitalsScan = () => (
    <>
        <Heading code="VTL">
            <Standing word="OFF" lamp="off" />
        </Heading>
        <BlinkAnimation>
            <Meter label="SCAN" level={null} />
        </BlinkAnimation>
        <Readouts list={[{ label: "FACE" }, { label: "SIGNAL" }, { label: "PULSE" }, { label: "HRV" }, { label: "BREATH" }, { label: "BP" }, { label: "STRESS" }, { label: "BMI" }]} />
        <Notice colorVariant="warn">No picture to scan</Notice>
        <BlinkAnimation>
            <Button title="SCAN" outlined disabled />
        </BlinkAnimation>
    </>
);
