import type { Meta, StoryObj } from "@storybook/react-vite";
import { useLocation } from "react-router";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { Auth } from "~/app-state/useAuth";
import { SignInCallback } from "~/features/auth/components/SignInCallback";
import { signIn, withAuth } from "./support/auth";

const finished = fn<Auth["completeSignIn"]>(() => Promise.resolve({ path: "/EPWA", tab: "weather" }));

function Page() {
  const { pathname, state } = useLocation();
  return pathname === "/" ? <SignInCallback /> : <p>{`${pathname} ${state?.tab}`}</p>;
}

const meta = {
  title: "Sign-in callback",
  component: SignInCallback,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SignInCallback>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The code is traded once, and the page goes on to the airport and the tab the sign-in began on. */
export const Finished: Story = {
  decorators: [withAuth(null, finished)],
  render: () => <Page />,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(within(canvasElement).getByText("/EPWA weather")).toBeInTheDocument());
    await expect(finished).toHaveBeenCalledOnce();
  },
};

/** An old code, or one this browser didn't ask for. */
export const Failed: Story = {
  decorators: [withAuth(null, () => Promise.reject(new Error("The code was already used")))],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("heading", { name: "Sign-in didn’t finish" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(signIn).toHaveBeenLastCalledWith({ path: "/", tab: "info" });
  },
};
