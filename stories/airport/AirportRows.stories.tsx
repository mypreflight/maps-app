import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AirportRow } from "~/features/airport/components/Panel/AirportRow";
import { AirportRows } from "~/features/airport/components/Panel/AirportRows";
import { airports } from "../support/airports";

const meta = {
  title: "Panel/Airport rows",
  component: AirportRows,
  args: {
    children: airports.map((airport) => <AirportRow key={airport.id} airport={airport} code={airport.icaoCode} />),
  },
  decorators: [
    (Story) => (
      <div className="max-w-100 bg-gray-100 p-3 md:bg-white dark:bg-gray-950 md:dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AirportRows>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Wide: Story = {
  globals: { viewport: { value: "laptop" } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByRole("link")).toHaveLength(airports.length);
  },
};

/** On a phone the rows of a group share a rounded card. */
export const Phone: Story = { globals: { viewport: { value: "iphone14" } } };
