import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { MapCredits, PhoneMapCredits } from "~/features/airport/components/Map/MapCredits";

const meta = {
  title: "Map/Credits",
  component: MapCredits,
  decorators: [
    (Story) => (
      <div className="relative h-24 bg-gray-300 dark:bg-gray-800">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MapCredits>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Wide: Story = {
  globals: { viewport: { value: "laptop" } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/For flight simulation only/)).toBeVisible();
  },
};

export const Phone: Story = {
  globals: { viewport: { value: "iphone14" } },
  render: () => <PhoneMapCredits />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/Simulation only/)).toBeVisible();
  },
};
