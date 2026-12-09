import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { Container } from "@react-three/uikit";
import { MathUtils } from "three";
import { BlinkAnimation, Brackets, HeadMount, Menu, MenuItem, Meter, Page, Panel, playSound, Status, Tag, useSound, useTheme, Veil, WristMount, type ColorVariant } from "../../src";
import { Hologram } from "./Hologram";
import { Diagnostics, DelayMeasure, Heading, Network, Picture, SidePanel, Standing, VitalsScan } from "./panels";
import { useRobotPose } from "./pose";
import { hottest, inAWord, jointLabel, jointVariant, useLink, useReadings, useWifi, variantOf } from "./sim";

/**
 * Where something stands around the operator: how far round from straight
 * ahead, in degrees to the right; how far away and how high, in metres; and
 * how far it leans back, in radians. It always faces the operator.
 */
const around = (degrees: number, distance: number, height: number, lean = 0) => {
    const turn = MathUtils.degToRad(degrees);
    return {
        position: [distance * Math.sin(turn), height, -distance * Math.cos(turn)] as [number, number, number],
        rotation: [-lean, -turn, 0, "YXZ"] as [number, number, number, "YXZ"]
    };
};

/** The battery's colour: amber when low, red when very low. */
const batteryVariant = (percent: number): ColorVariant | undefined => (percent <= 15 ? "danger" : percent <= 30 ? "warn" : undefined);

/** The shape of the head camera's picture, which its place keeps although no picture comes. */
const PICTURE_SHAPE = 16 / 9;

export interface StationProps {
    sound: boolean;
    onSoundChange: (sound: boolean) => void;
    /** Goes back to the other demo. */
    onLeave: () => void;
    /** The passthrough switch, which is the same one on every screen. */
    passthrough: ReactNode;
}

/**
 * A robot operator's station, in the room around the operator.
 *
 * Nothing has a screen behind it; every control floats in the room. In front
 * is the place for the robot's head camera, as large as a window. No picture
 * comes, and that place is never left looking as if one might:
 * it is covered with stripes and the words saying so, and an alarm sounds as
 * the video is given up for lost.
 *
 * The robot's arms copy the operator's: move a hand in VR and the small
 * figure of the robot standing on the desk moves its own, a moment later.
 * That figure wears the robot's joint temperatures: each joint is a block in
 * the colour of its state, and an arm that is worked hard warms up.
 *
 * The menu switches further readings on and off around the operator: the
 * robot's diagnostics, the picture's readings, the delay measure, the
 * robot's Wi-Fi and the vitals scan. Each is headed by its code alone, the
 * one the menu gives beside its name. Those that work on the picture say
 * they have none.
 *
 * There is no robot. Its readings and its Wi-Fi are made up in `sim.ts`.
 */
export const Station = ({ sound, onSoundChange, onLeave, passthrough }: StationProps) => {
    const theme = useTheme();
    const scale = theme.settings.scale;
    const play = useSound();

    // Whether the link to the robot has been cut, which the menu does to show what the station makes of it.
    const [cut, setCut] = useState(false);
    const [showing, setShowing] = useState({ diagnostics: true, picture: false, delay: false, network: true, vitals: false });
    const flip = (panel: keyof typeof showing) => setShowing(now => ({ ...now, [panel]: !now[panel] }));

    const pose = useRobotPose();
    const link = useLink(cut);
    const telemetry = link.readings === "live";
    const readings = useReadings(telemetry, pose);
    const battery = telemetry ? readings.battery : undefined;
    const wifi = useWifi();

    // The alarm, as the video or the readings are given up for lost.
    const lost = (link.video === "down" ? 1 : 0) + (link.readings === "down" || link.readings === "stale" ? 1 : 0);
    const lostBefore = useRef(0);
    useEffect(() => {
        if (lost > lostBefore.current) {
            play("alarm");
        }
        lostBefore.current = lost;
    }, [lost]);

    const videoVariant = variantOf(link.video);
    const videoLost = link.video === "down";
    const worst = hottest(readings.joints);

    return (
        <>
            <Panel background={false} {...around(0, 1.85, 1.62)} width={940}>
                <Page title="G1" description="STATION - ROBOT AT G1-NX.LOCAL">
                    <Container flexDirection="column" gap={scale * 4}>
                        <Container flexDirection="row" alignItems="stretch" gap={scale * 3}>
                            <BlinkAnimation key={link.readings} animationDelay={0}>
                                <Status label="TLM" value={inAWord(link.readings)} colorVariant={variantOf(link.readings)} lamp={telemetry ? "on" : "beat"} />
                            </BlinkAnimation>
                            <BlinkAnimation flexGrow={1} flexShrink={1} flexBasis={0}>
                                <Meter label="BAT" level={battery ? battery.percent / 100 : null} colorVariant={battery && batteryVariant(battery.percent)} />
                            </BlinkAnimation>
                            <BlinkAnimation>{passthrough}</BlinkAnimation>
                            <BlinkAnimation>
                                <Menu label="MENU" align="end" width={scale * 112}>
                                    <MenuItem code="DGN" on={showing.diagnostics} onSelect={() => flip("diagnostics")}>
                                        Diagnostics
                                    </MenuItem>
                                    <MenuItem code="PIC" on={showing.picture} onSelect={() => flip("picture")}>
                                        Picture readings
                                    </MenuItem>
                                    <MenuItem code="DLY" on={showing.delay} onSelect={() => flip("delay")}>
                                        Delay measure
                                    </MenuItem>
                                    <MenuItem code="NET" on={showing.network} onSelect={() => flip("network")}>
                                        Network
                                    </MenuItem>
                                    <MenuItem code="VTL" on={showing.vitals} onSelect={() => flip("vitals")}>
                                        Vitals scan
                                    </MenuItem>
                                    <MenuItem code="LNK" on={!cut} onSelect={() => setCut(value => !value)}>
                                        Robot link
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
                                    <MenuItem code="CON" onSelect={onLeave}>
                                        Console demo
                                    </MenuItem>
                                </Menu>
                            </BlinkAnimation>
                        </Container>

                        <Heading code="VID" title="Head camera" colorVariant={videoVariant}>
                            <Standing word={inAWord(link.video)} colorVariant={videoVariant} lamp="beat" />
                        </Heading>

                        <BlinkAnimation>
                            <Brackets colorVariant={videoVariant} backgroundColor="#000000">
                                <Container width="100%" aspectRatio={PICTURE_SHAPE} />
                                <BlinkAnimation key={link.video} animationDelay={0} positionType="absolute" inset={0}>
                                    <Veil word={videoLost ? "VID LOST" : "WAIT"} colorVariant={videoVariant} beat={videoLost}>
                                        {videoLost ? "No picture from the robot's head camera" : "Asking the robot for its head camera"}
                                    </Veil>
                                </BlinkAnimation>
                            </Brackets>
                        </BlinkAnimation>
                    </Container>
                </Page>
            </Panel>

            <SidePanel showing={showing.diagnostics} {...around(-52, 1.7, 1.55)} width={520}>
                <Diagnostics readings={readings} state={link.readings} />
            </SidePanel>
            <SidePanel showing={showing.network} {...around(52, 1.7, 1.55)} width={520}>
                <Network wifi={wifi} />
            </SidePanel>
            <SidePanel showing={showing.vitals} {...around(98, 1.6, 1.5)} width={520}>
                <VitalsScan />
            </SidePanel>
            <SidePanel showing={showing.picture} {...around(-27, 1.12, 0.93, 0.65)} width={380}>
                <Picture />
            </SidePanel>
            <SidePanel showing={showing.delay} {...around(27, 1.12, 0.93, 0.65)} width={380}>
                <DelayMeasure />
            </SidePanel>

            {/* The robot itself, a hand high, standing on the desk between them with its hottest joint named in front of it. */}
            <Hologram pose={pose} joints={telemetry ? readings.joints : undefined} position={[0, 0.9, -1.0]} />
            <Panel background={false} sound={false} {...around(0, 0.84, 0.86, 0.75)} width={300}>
                <BlinkAnimation key={`${telemetry} ${jointLabel(worst)} ${worst.state}`} animationDelay={telemetry ? 0 : undefined}>
                    <Status
                        compact
                        label="HOT"
                        value={telemetry ? `${jointLabel(worst)} ${Math.round(worst.celsius)}°C` : "--"}
                        colorVariant={telemetry ? jointVariant(worst.state) : undefined}
                        lamp={telemetry ? (worst.state === "ok" ? "on" : "beat") : "off"}
                    />
                </BlinkAnimation>
            </Panel>

            {/* Low in view wherever the operator looks: how the two feeds stand. */}
            <HeadMount offset={[0, -0.36, -0.9]}>
                <Panel background={false} sound={false} flexDirection="row" gap={scale * 3}>
                    <BlinkAnimation key={`video ${link.video}`}>
                        <Tag label={`VID ${inAWord(link.video)}`} colorVariant={variantOf(link.video)} />
                    </BlinkAnimation>
                    <BlinkAnimation key={`readings ${link.readings}`}>
                        <Tag label={`TLM ${inAWord(link.readings)}`} colorVariant={variantOf(link.readings)} />
                    </BlinkAnimation>
                </Panel>
            </HeadMount>

            {/* VR only: the battery and the link on the back of the left hand. */}
            <WristMount hand="left" facingAngle={55}>
                {facing => (
                    <Panel background={false} sound={false} width={300} gap={scale * 3}>
                        <BlinkAnimation visible={facing} animationDelay={0}>
                            <Meter label="BAT" level={battery ? battery.percent / 100 : null} colorVariant={battery && batteryVariant(battery.percent)} />
                        </BlinkAnimation>
                        <BlinkAnimation visible={facing} animationDelay={150}>
                            <Status label="VID" value={inAWord(link.video)} colorVariant={videoVariant} lamp="beat" />
                        </BlinkAnimation>
                    </Panel>
                )}
            </WristMount>
        </>
    );
};
