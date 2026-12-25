import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AirportTypeIcon } from "~/features/airport/components/Panel/AirportTypeIcon";
import { AerodromeType } from "~/features/airport/model/airport.model";

const meta = {
  title: "Panel/Airport type icon",
  component: AirportTypeIcon,
  args: { type: AerodromeType.InternationalHub },
} satisfies Meta<typeof AirportTypeIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every kind of airport looks different from the others: a hub, a commercial, a local and a business jet airport. */
export const Kinds: Story = {
  render: () => (
    <div className="flex gap-4 text-gray-600 dark:text-gray-400">
      {Object.values(AerodromeType).map((type) => (
        <AirportTypeIcon key={type} type={type} />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const icons = [...canvasElement.querySelectorAll("svg")].map((icon) => icon.innerHTML);
    await expect(icons).toHaveLength(4);
    await expect(new Set(icons).size).toBe(4);
  },
};
