import React, { PropsWithChildren } from "react";
import { Container } from "@react-three/uikit";
import { Box } from "../primitives/Box";
import { Title } from "../primitives/Title";
import { Subtitle } from "../primitives/Subtitle";
import { useTheme } from "../hooks/useTheme";

/**
 * A framed screen of content with its description and name underneath.
 * Goes inside a `Panel`, which places it in the scene.
 */
export const Page = (props: PropsWithChildren<{ title: string; description?: string }>) => {
    const theme = useTheme();

    // The React Native version uses `flex: 1` to fill the screen. A panel in a
    // scene usually has no fixed height, where a zero flex basis would collapse
    // the frame, so this grows to fill a fixed height and otherwise fits its content.
    return (
        <Container flexGrow={1} flexDirection="column" width="100%">
            <Box flexGrow={1} padding={theme.innerPadding}>
                {props.children}
            </Box>
            <Container flexDirection="row" flexWrap="wrap" gapColumn={theme.innerPadding * 2}>
                <Container flexDirection="column" flexGrow={1} flexShrink={1} flexBasis={0} paddingTop={theme.innerPadding} minWidth={200}>
                    <Subtitle label={props.description} />
                </Container>
                <Title label={props.title} />
            </Container>
        </Container>
    );
};
