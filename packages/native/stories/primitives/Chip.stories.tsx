import { Chip } from "../../src/primitives/Chip";
import { Meta, StoryObj } from "@storybook/react";

const meta: Meta<typeof Chip> = {
    component: Chip
};
export default meta;

type Story = StoryObj<typeof Chip>;

//👇 Throws a type error it the args don't match the component props
export const Primary: Story = {
    args: {
        colorVariant: "primary"
    }
};

// The cut corner is for controls only: it says the chip can be pressed.
export const Notched: Story = {
    args: {
        colorVariant: "primary",
        notched: true
    }
};