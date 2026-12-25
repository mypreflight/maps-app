import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { ZoomControl } from "~/features/airport/components/Map/ZoomControl";

const meta = {
  title: "Map/Zoom control",
  component: ZoomControl,
  args: { map: null },
  globals: { viewport: { value: "laptop" } },
  decorators: [
    (Story) => (
      <div className="relative h-40 bg-gray-300 dark:bg-gray-800">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ZoomControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Zoom in" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Zoom out" })).toBeVisible();
  },
};
