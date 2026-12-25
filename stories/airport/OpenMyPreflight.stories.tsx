import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { OpenMyPreflight } from "~/features/airport/components/Map/OpenMyPreflight";

const meta = {
  title: "Map/Open MyPreflight",
  component: OpenMyPreflight,
  args: { className: "w-fit" },
} satisfies Meta<typeof OpenMyPreflight>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("link", { name: "Open MyPreflight" });
    await expect(link).toHaveAttribute("href", "https://app.mypreflight.io");
  },
};
