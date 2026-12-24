import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { MapsLogo } from "~/shared/ui/MapsLogo";

const meta = {
  title: "Shared/Logo",
  component: MapsLogo,
} satisfies Meta<typeof MapsLogo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent("mypreflight Maps");
  },
};

export const Large: Story = {
  args: { className: "text-4xl" },
};
