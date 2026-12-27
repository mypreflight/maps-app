import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { APP_URL } from "~/consts";
import { AccountMenu } from "~/features/airport/components/Map/AccountMenu";

const meta = {
  title: "Map/Account menu",
  component: AccountMenu,
  args: { name: "Rick Doe", email: "rick.doe@example.com", onSignOut: fn() },
  decorators: [
    (Story) => (
      <div className="flex h-60 w-72 justify-end">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AccountMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Who it is, then the way to the app and the way out. Escape closes it and gives the button its focus back. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Account: Rick Doe" });
    await expect(button).toHaveTextContent("RD");
    await userEvent.click(button);
    await waitFor(() => expect(canvas.getByText("rick.doe@example.com")).toBeVisible());
    await expect(canvas.getByRole("link", { name: "Open MyPreflight" })).toHaveAttribute("href", APP_URL);
    await userEvent.keyboard("{Escape}");
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(button).toHaveFocus();
    await userEvent.click(button);
    await userEvent.click(canvas.getByRole("button", { name: "Sign out" }));
    await expect(args.onSignOut).toHaveBeenCalledOnce();
  },
};

export const LongNameAtNight: Story = {
  args: {
    name: "Aleksandra Brzęczyszczykiewicz-Wolańska",
    email: "aleksandra.brzeczyszczykiewicz-wolanska@example.com",
  },
  globals: { theme: "dark" },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: /^Account/ }));
  },
};
