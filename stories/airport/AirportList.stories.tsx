import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AirportList } from "~/features/airport/components/Panel/AirportList";
import { airports, warsaw } from "../support/airports";

const meta = {
  title: "Panel/Airport list",
  component: AirportList,
  args: { airports },
  decorators: [
    (Story) => (
      <div className="max-w-100 bg-gray-100 px-3 pb-3 md:bg-white md:px-2 dark:bg-gray-950 md:dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AirportList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Flagship airports first, under the dot the map gives them. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const [first] = within(canvasElement).getAllByRole("heading");
    await expect(first).toHaveTextContent("Flagship airports");
  },
};

/** On a wide screen the airport Enter opens is tinted. */
export const WithBestMatch: Story = {
  globals: { viewport: { value: "laptop" } },
  args: { bestId: warsaw.id },
};
