import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { SignInButton } from "~/features/airport/components/Map/SignInButton";
import { signIn, withAuth } from "../support/auth";

const meta = {
  title: "Map/Sign-in button",
  component: SignInButton,
  decorators: [withAuth(null)],
} satisfies Meta<typeof SignInButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Signing in comes back to the page it began on. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Sign in to mypreflight" }));
    await expect(signIn).toHaveBeenLastCalledWith({ path: "/", tab: "info" });
  },
};
