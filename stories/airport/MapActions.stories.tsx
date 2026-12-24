import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { MapActions } from "~/features/airport/components/Map/MapActions";

const meta = {
  title: "Map/Actions",
  component: MapActions,
  globals: { viewport: { value: "laptop" } },
  decorators: [
    (Story) => (
      <div className="relative h-24">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MapActions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link", { name: "Open MyPreflight" })).toHaveAttribute(
      "href",
      "https://app.mypreflight.io",
    );
  },
};
