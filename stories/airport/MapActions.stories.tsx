import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { MapActions } from "~/features/airport/components/Map/MapActions";
import { rick, withAuth } from "../support/auth";

const meta = {
  title: "Map/Actions",
  component: MapActions,
  args: { projection: "globe", onProjectionChange: fn() },
  globals: { viewport: { value: "laptop" } },
  decorators: [
    (Story) => (
      <div className="relative h-24">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MapActions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Sign in to mypreflight" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Show a flat map" }));
    await expect(args.onProjectionChange).toHaveBeenCalledWith("flat");
  },
};

/** An open airport is flat either way, so there is nothing to switch. */
export const WithAnAirportOpen: Story = { args: { projection: null } };

/** Someone signed in has their account where the way in was. */
export const SignedIn: Story = {
  decorators: [withAuth(rick)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Account: Rick Doe" })).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Sign in to mypreflight" })).toBeNull();
  },
};
