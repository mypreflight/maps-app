import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { AirportDetails } from "~/features/airport/components/Panel/AirportDetails";
import { AirportDetailsBody } from "~/features/airport/components/Panel/AirportDetailsBody";
import { DEFAULT_LAYERS } from "~/features/airport/model/mapLayer.model";
import { warsaw } from "../support/airports";

const body = { counts: null, hasFailed: false, layers: DEFAULT_LAYERS, onLayersChange: fn(), onRetry: fn() };

const meta = {
  title: "Panel/Airport",
  component: AirportDetails,
  args: {
    airport: warsaw,
    notice: null,
    children: <AirportDetailsBody {...body} counts={{ runways: 2, terminals: 7, stands: 132, gates: 45 }} />,
  },
  decorators: [
    (Story) => (
      <div className="w-[344px] bg-white dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AirportDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = { args: { children: <AirportDetailsBody {...body} /> } };

export const Failed: Story = { args: { children: <AirportDetailsBody {...body} hasFailed /> } };

export const WithoutTaxiways: Story = {
  args: {
    notice: "Taxiways aren’t in yet. The map shows runways, terminals and stands.",
    children: <AirportDetailsBody {...body} counts={{ runways: 1, terminals: 2, stands: 28, gates: 19 }} />,
  },
};

/** An address without its airport yet has nothing to say about it. */
export const LookedUp: Story = { args: { airport: null, children: <AirportDetailsBody {...body} /> } };
