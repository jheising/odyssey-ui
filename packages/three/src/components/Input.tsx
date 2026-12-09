import React, { useLayoutEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { build, Container, VanillaInput, type InputProperties } from "@react-three/uikit";
import { ColorVariant } from "../Theme";
import { Chip } from "../primitives/Chip";
import { useTheme } from "../hooks/useTheme";
import { pressLanded } from "../outsidePress";

/** How long after a press a request for focus is still taken to be that press's, in milliseconds. */
const PRESS_WINDOW_MS = 400;
/** How long after the headset's keyboard closes a press is taken to be the one that closed it. */
const REOPEN_GUARD_MS = 400;
/** How long a key is given to change the text before it is judged to have changed nothing. */
const KEY_SETTLE_MS = 150;
/** How long before a key the keyboard may have emptied the field for that emptying to count as the key's doing. */
const CLEARED_BEFORE_KEY_MS = 100;

interface KeyPress {
    name: string;
    /** Whether the text changed while the key was down. */
    changed: boolean;
    /** Whether the browser said the key was deleting, or doing anything else. */
    deleting: boolean;
    other: boolean;
}

/**
 * uikit's input, taught the keyboard that Meta's headsets show in VR.
 *
 * That keyboard does not edit the field it is shown for. Each time it opens it
 * starts with nothing; its first key replaces whatever the field holds, and
 * where the field's caret stands makes no difference to it. So while it is
 * open the hidden field is handed over to it empty and holds only what it has
 * typed this time. The text that was there is kept here in two parts, what
 * stands before the caret and what stands after, and uikit, which draws the
 * text, reads the field through accessors that put the three back together.
 * What is typed therefore goes in where the field was pressed, and deleting
 * takes from before it, as in any text field.
 *
 * Anywhere else (a desktop browser, a headset with no keyboard of its own)
 * the field is left exactly as uikit made it.
 */
class KeyboardInputElement extends VanillaInput {
    /** Whether the headset will show its own keyboard for a focused field. The component sets it, since it knows the session. */
    usesSystemKeyboard: () => boolean = () => false;
    /** When the field was last pressed. */
    pressedAt = -Infinity;

    /** Whether the hidden field is handed over to the headset's keyboard. */
    private typing = false;
    private before = "";
    private after = "";
    private closedAt = -Infinity;
    /** What the hidden field itself holds: everything, or while typing only what has been typed. */
    private typed: () => string = () => "";
    private setTyped: (text: string) => void = () => {};

    constructor(properties?: any, classes?: any, config?: any) {
        super(properties, classes, config);
        this.adapt();
    }

    private adapt() {
        const element = this.element as HTMLInputElement;
        const own = Object.getPrototypeOf(element);
        const value = Object.getOwnPropertyDescriptor(own, "value")!;
        this.typed = () => value.get!.call(element);
        this.setTyped = text => value.set!.call(element, text);

        Object.defineProperty(element, "value", {
            configurable: true,
            get: () => this.before + this.typed() + this.after,
            set: (text: string) => {
                if (text === this.before + this.typed() + this.after) {
                    return;
                }
                if (!this.typing) {
                    this.setTyped(text);
                    return;
                }
                // Set from outside while typing: it is all taken as standing before the caret.
                this.before = text;
                this.after = "";
                this.setTyped("");
            }
        });

        // While typing the caret stands after what has been typed. The keyboard has no caret of its own to ask.
        for (const edge of ["selectionStart", "selectionEnd"] as const) {
            const native = Object.getOwnPropertyDescriptor(own, edge)!;
            Object.defineProperty(element, edge, {
                configurable: true,
                get: () => (this.typing ? this.before.length + this.typed().length : native.get!.call(element)),
                set: (index: number | null) => native.set!.call(element, index)
            });
        }
        element.setSelectionRange = (start, end, direction) => {
            if (!this.typing) {
                own.setSelectionRange.call(element, start, end, direction);
            }
        };

        element.addEventListener("blur", () => this.endTyping());

        // A key that deletes when the keyboard has typed nothing has nothing to delete in the hidden
        // field, so it changes nothing there. It is known by that, and takes from the text before the caret.
        let key: KeyPress | undefined;
        let settle: ReturnType<typeof setTimeout> | undefined;
        // The keyboard may empty the field just ahead of a key, to put its own text in afresh. A key that
        // follows that has already done its deleting.
        let clearedAt = -Infinity;
        const finish = () => {
            clearTimeout(settle);
            const pressed = key;
            key = undefined;
            if (!pressed || pressed.changed || !this.typing || this.typed() !== "") {
                return;
            }
            // The headset's keyboard does not name its keys, so one that did nothing at all is taken for the delete key too.
            if (pressed.name === "Backspace" || pressed.deleting || (pressed.name === "Unidentified" && !pressed.other)) {
                this.deleteBefore();
            }
        };
        element.addEventListener("keydown", event => {
            finish();
            if (this.typing && this.caretKey(event)) {
                event.preventDefault();
                return;
            }
            key = { name: event.key, changed: performance.now() - clearedAt < CLEARED_BEFORE_KEY_MS, deleting: false, other: false };
            clearedAt = -Infinity;
            settle = setTimeout(finish, KEY_SETTLE_MS);
        });
        element.addEventListener("beforeinput", event => {
            if (key) {
                key[event.inputType.startsWith("delete") ? "deleting" : "other"] = true;
            }
        });
        element.addEventListener("input", event => {
            if (key) {
                key.changed = true;
            } else if (event.isTrusted && this.typing && this.typed() === "") {
                // Not the event sent from here when a delete takes from before the caret.
                clearedAt = performance.now();
            }
        });
        element.addEventListener("keyup", finish);
    }

    /** Hands the hidden field to the headset's keyboard, with the caret at `index` of the text. */
    private beginTyping(index: number) {
        const text = this.element.value;
        const at = Math.min(Math.max(index, 0), text.length);
        this.before = text.slice(0, at);
        this.after = text.slice(at);
        this.typing = true;
        this.setTyped("");
    }

    /** Takes the hidden field back, holding the whole text again. */
    private endTyping() {
        if (!this.typing) {
            return;
        }
        const text = this.element.value;
        this.typing = false;
        this.before = "";
        this.after = "";
        this.setTyped(text);
        this.closedAt = performance.now();
    }

    /**
     * A real keyboard's caret keys, for a headset that has one paired and for
     * the emulator. The headset's own keyboard has none of them.
     */
    private caretKey(event: KeyboardEvent): boolean {
        if (event.metaKey || event.ctrlKey || event.altKey) {
            return false;
        }
        const caret = this.before.length + this.typed().length;
        const to = { ArrowLeft: caret - 1, ArrowRight: caret + 1, Home: 0, End: Infinity }[event.key];
        if (to !== undefined) {
            this.beginTyping(to);
            this.readCaret();
            return true;
        }
        if (event.key === "Delete") {
            if (this.after) {
                this.after = Array.from(this.after).slice(1).join("");
                this.element.dispatchEvent(new Event("input", { bubbles: true }));
            }
            return true;
        }
        return false;
    }

    /** Has uikit read the caret again. The method is private in its typings only. */
    private readCaret() {
        (this as unknown as { updateSelectionRange: () => void }).updateSelectionRange();
    }

    private deleteBefore() {
        if (!this.before) {
            return;
        }
        // By whole characters, not half of one that takes two.
        this.before = Array.from(this.before).slice(0, -1).join("");
        // Tells uikit the text has changed, as typing would.
        this.element.dispatchEvent(new Event("input", { bubbles: true }));
    }

    blur() {
        super.blur();
        // A page that is not in front gets no blur event to say so.
        this.endTyping();
    }

    // uikit calls this when the text is pressed, and again as a press is dragged across it.
    focus(start?: number, end?: number, direction?: "forward" | "backward" | "none") {
        if (!this.usesSystemKeyboard()) {
            super.focus(start, end, direction);
            return;
        }
        const now = performance.now();
        // The keyboard cannot use a selection, so a drag selects nothing. Only a fresh press opens it: the
        // keyboard takes the pointer away mid-press, which leaves uikit dragging when it closes, and the
        // press that closes it can land on the field as well.
        if ((start != null && start !== end) || now - this.pressedAt > PRESS_WINDOW_MS || now - this.closedAt < REOPEN_GUARD_MS) {
            return;
        }
        this.beginTyping(start ?? Infinity);
        if (!this.hasFocus.peek()) {
            this.element.focus();
        }
        // A field that already had focus would not prompt uikit to.
        this.readCaret();
    }
}

const KeyboardInput = build<KeyboardInputElement, InputProperties>(KeyboardInputElement as unknown as { new (): KeyboardInputElement }, "OdysseyInput");

export interface InputProps {
    /** Accepted for parity with the React Native package, which does not draw it either. */
    title?: string;
    colorVariant?: ColorVariant;
    disabled?: boolean;
    /** Called when the field is pressed. */
    onPress?: () => void;

    // The React Native `Input` has no way to set or read its text. These are new here.
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    placeholder?: string;
    /** `"password"` shows a star for each character. */
    type?: "text" | "password";
}

/**
 * A single-line text field: an outlined chip with an underlined typing area.
 * Pressing it gives it keyboard focus, with the caret where it was pressed.
 *
 * In VR on a Meta headset, focus brings up the headset's own keyboard. What it
 * types goes in at the caret, and its delete key takes from before the caret.
 * The caret cannot be moved while that keyboard is open, since the keyboard
 * takes the pointers; close it and press the text again where it should go.
 */
export const Input = (props: InputProps) => {
    const theme = useTheme({ colorVariant: props.colorVariant });
    const inputRef = useRef<KeyboardInputElement>(null);
    const gl = useThree(state => state.gl);

    useLayoutEffect(() => {
        if (inputRef.current) {
            inputRef.current.usesSystemKeyboard = () => (gl.xr.getSession() as (XRSession & { isSystemKeyboardSupported?: boolean }) | null)?.isSystemKeyboardSupported === true;
        }
    }, [gl]);

    const pressed = () => {
        if (inputRef.current) {
            inputRef.current.pressedAt = performance.now();
        }
    };

    return (
        <Chip
            colorVariant={props.colorVariant}
            outlined
            notched
            disabled={props.disabled}
            minHeight={theme.controlMinHeight}
            justifyContent="center"
            padding={theme.innerPadding}
            // The React Native version runs the underline to the right edge, under the
            // square painted over the corner. Here the corner is really cut away, so
            // the underline stops where it meets the cut.
            paddingRight={theme.notchSize - theme.innerPadding}
            cursor={props.disabled ? undefined : "text"}
            onPointerDown={() => {
                if (!props.disabled) {
                    pressed();
                    inputRef.current?.focus();
                    props.onPress?.();
                }
            }}>
            <Container flexGrow={1} flexDirection="column" justifyContent="center" borderBottomWidth={theme.borderWidth} borderColor={theme.color}>
                <KeyboardInput
                    ref={inputRef}
                    color={theme.color}
                    fontSize={theme.fontSize}
                    value={props.value}
                    defaultValue={props.defaultValue}
                    onValueChange={props.onValueChange}
                    placeholder={props.placeholder}
                    type={props.type}
                    disabled={props.disabled}
                    onPointerDown={event => {
                        pressed();
                        // While it is being edited the text keeps presses to itself; report them so open pop-ups still close.
                        pressLanded(event);
                    }}
                />
            </Container>
        </Chip>
    );
};
