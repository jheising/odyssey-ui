// @ts-ignore
import AnimateNumber from "react-native-animate-number";
import { createDisplayFormatter, numberOf } from "odyssey-ui-core";
import type { NumericDisplayValue } from "odyssey-ui-core";

export type { NumericDisplayValue };

export const AnimatedString = (props: {
    value: string | number | NumericDisplayValue;
    formatter?: (value: number) => string;
    animate?: boolean;
}) => {
    if (typeof props.value === "string") {
        return props.value;
    }

    const currentValue = numberOf(props.value);
    const formatValueString = createDisplayFormatter(props.value, props.formatter);

    return props.animate === false ? formatValueString(currentValue) : <AnimateNumber value={currentValue} timing="easeOut" steps={25} formatter={formatValueString} />;
};
