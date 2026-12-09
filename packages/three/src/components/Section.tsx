import React from "react";
import { Container, type ContainerProperties } from "@react-three/uikit";
import { useTheme } from "../hooks/useTheme";

/** Spaces out groups of controls, in a column or a row. */
export const Section = ({
    direction,
    ...props
}: Omit<ContainerProperties, "direction"> & {
    direction?: "horizontal" | "vertical";
}) => {
    const theme = useTheme();
    return <Container flexDirection={direction === "horizontal" ? "row" : "column"} gap={theme.innerPadding * 3} {...props} />;
};
