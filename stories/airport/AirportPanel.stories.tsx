import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { AirportDetailsBody } from "~/features/airport/components/Panel/AirportDetailsBody";
import { AirportPanel } from "~/features/airport/components/Panel/AirportPanel";
import { AirportSummary } from "~/features/airport/components/Panel/AirportSummary";
import { DEFAULT_LAYERS } from "~/features/airport/model/mapLayer.model";
import { warsaw } from "../support/airports";

const meta = {
  title: "Panel/Panel",
  component: AirportPanel,
  args: {
    header: null,
    summary: <AirportSummary airport={warsaw} />,
    controls: null,
    hasSheet: true,
    hasResults: false,
    isExpanded: true,
    onExpandedChange: fn(),
    isSearchOpen: false,
    children: (
      <div className="px-4 pb-4">
        <AirportDetailsBody
          counts={{ runways: 2, terminals: 6, stands: 132, gates: 45 }}
          hasFailed={false}
          layers={DEFAULT_LAYERS}
          onLayersChange={fn()}
          onRetry={fn()}
        />
      </div>
    ),
  },
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="relative h-screen overflow-hidden bg-gray-300 dark:bg-gray-800">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AirportPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A card under the search. */
export const Wide: Story = { globals: { viewport: { value: "laptop" } } };

/** A sheet at the bottom, which folds to the airport's name. */
export const Phone: Story = {
  globals: { viewport: { value: "iphone14" } },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Fold the sheet" }));
    await expect(args.onExpandedChange).toHaveBeenCalledWith(false);
  },
};
