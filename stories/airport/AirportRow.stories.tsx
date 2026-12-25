import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AirportRow } from "~/features/airport/components/Panel/AirportRow";
import { warsaw } from "../support/airports";

const meta = {
  title: "Panel/Airport row",
  component: AirportRow,
  args: { airport: warsaw, code: warsaw.icaoCode },
  decorators: [
    (Story) => (
      <ul className="max-w-100 bg-white dark:bg-gray-900">
        <Story />
      </ul>
    ),
  ],
} satisfies Meta<typeof AirportRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link", { name: /Warsaw Chopin/ })).toHaveAttribute("href", "/EPWA");
  },
};

/** The airport Enter opens, tinted on a wide screen. */
export const Best: Story = { args: { isBest: true }, globals: { viewport: { value: "laptop" } } };
