import { Meta, StoryObj } from "@storybook/react";
import { Button } from "../../src/components/Button";

const meta: Meta<typeof Button> = {
    component: Button
};
export default meta;

type Story = StoryObj<typeof Button>;

//👇 Throws a type error it the args don't match the component props
export const Primary: Story = {
    args: {
        title: "COMMIT"
    }
};

export const Outlined: Story = {
    args: {
        title: "REBOOT",
        outlined: true
    }
};

export const Disabled: Story = {
    args: {
        title: "HOLD",
        disabled: true
    }
};
