import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { PanelHeader } from "~/features/airport/components/Panel/PanelHeader";

const meta = {
  title: "Panel/Header",
  component: PanelHeader,
  args: {
    inputRef: { current: null },
    query: "",
    onQueryChange: fn(),
    onQuerySubmit: fn(),
    onClear: fn(),
    isSearchOpen: false,
    onSearchOpenChange: fn(),
    hasResults: false,
    status: null,
  },
  decorators: [
    (Story) => (
      <div className="relative h-32 md:h-auto md:w-100">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PanelHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Searching: Story = {
  args: { query: "warsaw", hasResults: true, status: "1 airport found" },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Clear search" }));
    await expect(args.onClear).toHaveBeenCalled();
  },
};

/** On a phone Cancel ends the search and brings the map back. */
export const OpenOnPhone: Story = {
  globals: { viewport: { value: "iphone14" } },
  args: { query: "waw", isSearchOpen: true },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Cancel" }));
    await expect(args.onQueryChange).toHaveBeenCalledWith("");
    await expect(args.onSearchOpenChange).toHaveBeenLastCalledWith(false);
  },
};
