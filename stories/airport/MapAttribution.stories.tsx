import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { MapAttribution } from "~/shared/ui/Map/MapAttribution";

const meta = {
  title: "Map/Attribution",
  component: MapAttribution,
  decorators: [
    (Story) => (
      <div className="flex h-16 items-end bg-gray-300 p-2 dark:bg-gray-800">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MapAttribution>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link", { name: "OpenStreetMap contributors" })).toBeVisible();
  },
};
