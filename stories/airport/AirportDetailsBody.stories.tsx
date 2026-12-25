import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { AirportDetailsBody } from "~/features/airport/components/Panel/AirportDetailsBody";
import { DEFAULT_LAYERS } from "~/features/airport/model/mapLayer.model";

const meta = {
  title: "Panel/Airport details body",
  component: AirportDetailsBody,
  args: {
    counts: { runways: 2, terminals: 6, stands: 132, gates: 45 },
    hasFailed: false,
    layers: DEFAULT_LAYERS,
    onLayersChange: fn(),
    onRetry: fn(),
  },
  decorators: [
    (Story) => (
      <div className="max-w-100 bg-white p-4 dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AirportDetailsBody>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = { args: { counts: null } };

export const Failed: Story = {
  args: { counts: null, hasFailed: true },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Try again" }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
  },
};
