import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { ProjectionButton } from "~/features/airport/components/Map/ProjectionButton";
import { ROUND_BUTTON } from "~/features/airport/components/Map/roundButton";

const meta = {
  title: "Map/Projection button",
  component: ProjectionButton,
  args: { projection: "globe", onChange: fn(), className: ROUND_BUTTON },
} satisfies Meta<typeof ProjectionButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OnTheGlobe: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Show a flat map" }));
    await expect(args.onChange).toHaveBeenCalledWith("flat");
  },
};

export const OnTheFlatMap: Story = {
  args: { projection: "flat" },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Show the globe" }));
    await expect(args.onChange).toHaveBeenCalledWith("globe");
  },
};
