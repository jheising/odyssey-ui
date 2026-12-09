import React, { createContext, useMemo } from "react";
import { signal, type ReadonlySignal } from "@preact/signals-core";
import { Container, type ContainerProperties } from "@react-three/uikit";
import { useTheme } from "../hooks/useTheme";

/** What a column of fields shares: the width every label block takes. */
export interface FieldsContextValue {
    /** Pixels wide the widest label block in the column needs to be. */
    labelWidth: ReadonlySignal<number>;
    /** A field reports the width its own label needs; `undefined` withdraws it. */
    report: (field: object, width: number | undefined) => void;
}

export const FieldsContext = createContext<FieldsContextValue | undefined>(undefined);

/**
 * A column of fields whose label blocks line up: each is as wide as the
 * longest label among them. Anything built on `Field` joins in, so `Value`,
 * `Status` and `Meter` can be mixed.
 */
export const Fields = ({ children, ...props }: ContainerProperties) => {
    const theme = useTheme();

    const context = useMemo<FieldsContextValue>(() => {
        const widths = new Map<object, number>();
        const labelWidth = signal(0);
        return {
            labelWidth,
            report(field, width) {
                if (width === undefined) {
                    widths.delete(field);
                } else {
                    widths.set(field, width);
                }
                labelWidth.value = Math.max(0, ...widths.values());
            }
        };
    }, []);

    return (
        <Container flexDirection="column" gap={theme.settings.scale * 3} {...props}>
            <FieldsContext.Provider value={context}>{children}</FieldsContext.Provider>
        </Container>
    );
};
