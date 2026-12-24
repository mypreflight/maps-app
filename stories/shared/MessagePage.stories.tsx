import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "flowbite-react";
import { expect, within } from "storybook/test";
import { MessagePage } from "~/routes/common/MessagePage";

const meta = {
  title: "Shared/Message page",
  component: MessagePage,
  parameters: { layout: "fullscreen" },
  args: {
    title: "Page not found",
    message: "No page in MyPreflight Maps matches this address. Check the link, or go to the map.",
    children: (
      <Button color="indigo" className="mt-2">
        Go to the map
      </Button>
    ),
  },
} satisfies Meta<typeof MessagePage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Go to the map" })).toBeVisible();
  },
};
