import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { SheetControls } from "~/features/airport/components/Map/SheetControls";

const meta = {
  title: "Map/Sheet controls",
  component: SheetControls,
  args: { map: null, projection: "globe", onProjectionChange: fn(), hasHandle: false, filters: null },
  globals: { viewport: { value: "iphone14" } },
  decorators: [
    (Story) => (
      <div className="bg-gray-300 pt-6 dark:bg-gray-800">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SheetControls>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The compass joins them only while the map is turned. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: /Switch to/ })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Show a flat map" })).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Turn north up" })).toBeNull();
  },
};
