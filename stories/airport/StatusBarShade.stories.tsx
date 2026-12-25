import type { Meta, StoryObj } from "@storybook/react-vite";
import { StatusBarShade } from "~/features/airport/components/Map/StatusBarShade";

const meta = {
  title: "Map/Status bar shade",
  component: StatusBarShade,
  globals: { viewport: { value: "iphone14" } },
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="relative h-60 bg-gray-400 dark:bg-gray-700">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof StatusBarShade>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The map fades into the bar above it, on a phone only. */
export const Default: Story = {};
