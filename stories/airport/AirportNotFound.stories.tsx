import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { AirportNotFound } from "~/features/airport/components/Panel/AirportNotFound";
import { airports } from "../support/airports";

const meta = {
  title: "Panel/Airport not found",
  component: AirportNotFound,
  args: { query: "zzzzzz", airports, onClear: fn() },
  decorators: [
    (Story) => (
      <div className="max-w-100 bg-gray-100 p-3 md:bg-white md:px-2 dark:bg-gray-950 md:dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AirportNotFound>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Clear search" }));
    await expect(args.onClear).toHaveBeenCalledOnce();
  },
};
