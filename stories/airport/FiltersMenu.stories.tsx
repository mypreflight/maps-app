import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { FiltersButton } from "~/features/airport/components/Map/FiltersButton";
import { FiltersMenu } from "~/features/airport/components/Map/FiltersMenu";
import { ZoomControl } from "~/features/airport/components/Map/ZoomControl";
import { DEFAULT_LAYERS } from "~/features/airport/model/mapLayer.model";

const meta = {
  title: "Map/Filters menu",
  component: FiltersMenu,
  args: {
    counts: { runways: 5, terminals: 22, stands: 270, gates: 201 },
    layers: DEFAULT_LAYERS,
    onChange: fn(),
  },
  globals: { viewport: { value: "laptop" } },
  decorators: [
    (Story) => (
      <div className="relative h-72 bg-gray-300 dark:bg-gray-800">
        <ZoomControl map={null}>
          <FiltersButton isLoading={false} isOpen onClick={fn()} />
          <Story />
        </ZoomControl>
      </div>
    ),
  ],
} satisfies Meta<typeof FiltersMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Beside its button, level with the bottom of the zoom buttons. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Filters" })).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getAllByRole("checkbox")).toHaveLength(4);
  },
};
