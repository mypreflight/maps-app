import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { FiltersDrawer } from "~/features/airport/components/Panel/FiltersDrawer";
import { DEFAULT_LAYERS } from "~/features/airport/model/mapLayer.model";

const meta = {
  title: "Panel/Filters drawer",
  component: FiltersDrawer,
  args: {
    counts: { runways: 5, terminals: 22, stands: 270, gates: 201 },
    layers: DEFAULT_LAYERS,
    onChange: fn(),
    onDone: fn(),
  },
  decorators: [
    (Story) => (
      <div className="h-[269px] w-[390px] bg-white dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FiltersDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The tiles share the height the airport left. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("checkbox", { name: /Gates/ }));
    await expect(args.onChange).toHaveBeenCalledWith(["runways", "terminals", "stands", "gates"]);
    await userEvent.click(canvas.getByRole("button", { name: "Done" }));
    await expect(args.onDone).toHaveBeenCalledOnce();
  },
};
