import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { PanelHeader } from "~/features/airport/components/Panel/PanelHeader";
import { rick, withAuth } from "../support/auth";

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

/** On a phone the account of someone signed in stands at the end of the search, whatever is typed. */
export const SignedInOnPhone: Story = {
  globals: { viewport: { value: "iphone14" } },
  decorators: [withAuth(rick)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Account: Rick Doe" }));
    await waitFor(() => expect(canvas.getByText("rick.doe@example.com")).toBeVisible());
    await expect(canvas.getByRole("button", { name: "Sign out" })).toBeVisible();
  },
};

export const SignedInSearchingOnPhone: Story = {
  globals: { viewport: { value: "iphone14" }, theme: "dark" },
  decorators: [withAuth(rick)],
  args: { query: "frankfurt am main", isSearchOpen: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Account: Rick Doe" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Clear search" }));
    await expect(args.onClear).toHaveBeenCalled();
  },
};
