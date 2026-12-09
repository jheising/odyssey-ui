import { createContext } from "react";

/** What a scroll area tells the controls inside it. */
export interface ScrollContextValue {
    /** How far the area is scrolled down, in pixels. */
    getScrollY: () => number;
}

/**
 * Set by `ScrollArea`. `usePressable` reads it so that dragging a list by one
 * of its rows scrolls the list without also pressing the row.
 */
export const ScrollContext = createContext<ScrollContextValue | undefined>(undefined);
