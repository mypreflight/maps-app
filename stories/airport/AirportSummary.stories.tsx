import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AirportSummary } from "~/features/airport/components/Panel/AirportSummary";
import { warsaw } from "../support/airports";

const meta = {
  title: "Panel/Airport summary",
  component: AirportSummary,
  args: { airport: warsaw },
  globals: { viewport: { value: "laptop" } },
  decorators: [
    (Story) => (
      <div className="max-w-100 bg-white dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AirportSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Close the airport" })).toHaveAttribute("href", "/");
  },
};

/** A phone's sheet is hidden, not closed. */
export const Phone: Story = {
  globals: { viewport: { value: "iphone14" } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("link", { name: "Close the airport" })).toBeNull();
  },
};

/** A long name takes a second line and leaves the close button its place. */
export const LongName: Story = {
  args: { airport: { ...warsaw, name: "Minneapolis–Saint Paul International / Wold-Chamberlain" } },
};
