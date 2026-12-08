export interface NumericDisplayValue {
    prefix?: string;
    number: number;
    suffix?: string;
}

export type DisplayValue = string | number | NumericDisplayValue;

export function isNumericDisplayValue(value: DisplayValue): value is NumericDisplayValue {
    return typeof value === "object" && value !== null && Object.prototype.hasOwnProperty.call(value, "number");
}

/** The number inside a numeric display value. */
export function numberOf(value: number | NumericDisplayValue): number {
    return isNumericDisplayValue(value) ? value.number : value;
}

/** Decimal places the number was written with, so an animated count keeps the same precision. */
export function decimalPlacesOf(value: number): number {
    return value.toString().split(".")[1]?.length ?? 0;
}

/**
 * Returns the function that renders any intermediate number of an animated
 * count toward `value`: fixed to the target's precision, then passed through
 * `formatter` if given, otherwise wrapped in the value's prefix and suffix.
 */
export function createDisplayFormatter(value: number | NumericDisplayValue, formatter?: (value: number) => string): (current: number) => string {
    const decimalPlaces = decimalPlacesOf(numberOf(value));

    return current => {
        const fixed = current.toFixed(decimalPlaces);
        if (formatter) {
            return formatter(Number(fixed));
        }
        if (isNumericDisplayValue(value)) {
            return `${value.prefix ? value.prefix : ""}${fixed}${value.suffix ? value.suffix : ""}`;
        }
        return fixed;
    };
}

/** Formats a display value at rest, with no animation. */
export function formatDisplayValue(value: DisplayValue, formatter?: (value: number) => string): string {
    return typeof value === "string" ? value : createDisplayFormatter(value, formatter)(numberOf(value));
}
