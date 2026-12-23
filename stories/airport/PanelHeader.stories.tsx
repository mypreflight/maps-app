import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { PanelHeader } from "~/features/airport/components/Panel/PanelHeader";

const meta = {
  title: "Panel/Header",
  component: PanelHeader,
  args: {
    query: "",
    onQueryChange: fn(),
    onQuerySubmit: fn(),
    isExpanded: false,
    onExpandedChange: fn(),
    status: "82 airports in view, 52 flagship",
  },
  decorators: [
    (Story) => (
      <div className="w-[344px] bg-white dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PanelHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Searching: Story = {
  args: { query: "warsaw", status: "1 airport found, 1 flagship" },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Clear search" }));
    await expect(args.onQueryChange).toHaveBeenCalledWith("");
  },
};
