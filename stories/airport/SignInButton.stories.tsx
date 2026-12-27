import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { SignInButton } from "~/features/airport/components/Map/SignInButton";

const meta = {
  title: "Map/Sign-in button",
  component: SignInButton,
  args: { className: "w-fit" },
} satisfies Meta<typeof SignInButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("link", { name: "Sign in to mypreflight" });
    await expect(link).toHaveAttribute("href", "https://app.mypreflight.io/sign-in");
  },
};
