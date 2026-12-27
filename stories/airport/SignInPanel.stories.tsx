import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { SignInPanel } from "~/features/airport/components/Panel/SignInPanel";
import { signIn, withAuth } from "../support/auth";

const meta = {
  title: "Panel/Sign-in panel",
  component: SignInPanel,
  args: { tab: "weather" },
  decorators: [
    withAuth(null),
    (Story) => (
      <div className="w-[358px] bg-white dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SignInPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Signing in comes back to the tab it began on. */
export const Weather: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Sign in" }));
    await expect(signIn).toHaveBeenLastCalledWith({ path: "/", tab: "weather" });
  },
};

export const Atis: Story = { args: { tab: "atis" } };

export const Notams: Story = { args: { tab: "notams" } };

export const WeatherAtNight: Story = { globals: { theme: "dark" } };

export const AtisAtNight: Story = { args: { tab: "atis" }, globals: { theme: "dark" } };

export const NotamsAtNight: Story = { args: { tab: "notams" }, globals: { theme: "dark" } };
