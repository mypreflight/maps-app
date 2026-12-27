import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { LayerSwitches } from "~/features/airport/components/Panel/LayerSwitches";
import { DEFAULT_LAYERS } from "~/features/airport/model/mapLayer.model";

const meta = {
  title: "Panel/Layer switches",
  component: LayerSwitches,
  args: {
    counts: { runways: 4, terminals: 17, stands: 283, gates: 122 },
    layers: DEFAULT_LAYERS,
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-53">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof LayerSwitches>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Gates start switched off, so stand numbers have the room. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("checkbox", { name: /Gates/ }));
    await expect(args.onChange).toHaveBeenLastCalledWith(["runways", "terminals", "stands", "gates"]);
    await userEvent.click(canvas.getByRole("checkbox", { name: /Stands/ }));
    await expect(args.onChange).toHaveBeenLastCalledWith(["runways", "terminals"]);
    await expect(canvas.queryByRole("checkbox", { name: /NOTAM closures/ })).toBeNull();
  },
};

/** Closures are for someone signed in. */
export const WithNotamClosures: Story = {
  args: { notamClosures: { count: 3, isShown: true, onChange: fn() } },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("checkbox", { name: /NOTAM closures/ }));
    await expect(args.notamClosures?.onChange).toHaveBeenLastCalledWith(false);
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const NotamsNotRead: Story = {
  args: { notamClosures: { count: null, isShown: true, onChange: fn() } },
};
