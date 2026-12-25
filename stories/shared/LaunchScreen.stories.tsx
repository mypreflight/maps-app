import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { LaunchScreen } from "~/routes/common/LaunchScreen";

const meta = {
  title: "Shared/Launch screen",
  component: LaunchScreen,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof LaunchScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A computer sees the search straight away, never the runway. */
export const Computer: Story = {
  globals: { viewport: { value: "laptop" } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByLabelText("Search airports")).toBeVisible();
    await expect(canvasElement.querySelector('img[src*="splash-light"]')).not.toBeVisible();
  },
};

/** A phone opens on the runway, the picture iOS shows first. */
export const Phone: Story = {
  globals: { viewport: { value: "iphone14" } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('img[src*="splash-light"]')).toBeVisible();
    await expect(canvasElement.querySelector("aside")).not.toBeVisible();
  },
};
