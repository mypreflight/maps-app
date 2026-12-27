import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { FiltersButton } from "~/features/airport/components/Map/FiltersButton";

const meta = {
  title: "Map/Filters button",
  component: FiltersButton,
  args: { isLoading: false, isOpen: false, onClick: fn() },
} satisfies Meta<typeof FiltersButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Filters" }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const Open: Story = { args: { isOpen: true } };

/** Its place says that the airport is on its way, whichever tab is open and even with the sheet hidden. */
export const Loading: Story = {
  args: { isLoading: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status")).toHaveTextContent("Drawing the airport");
  },
};
