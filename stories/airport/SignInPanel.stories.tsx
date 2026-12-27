import type { Meta, StoryObj } from "@storybook/react-vite";
import { SignInPanel } from "~/features/airport/components/Panel/SignInPanel";
import { warsaw } from "../support/airports";

const meta = {
  title: "Panel/Sign-in panel",
  component: SignInPanel,
  args: { airportId: warsaw.id, tab: "weather" },
  decorators: [
    (Story) => (
      <div className="w-[358px] bg-white dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SignInPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Weather: Story = {};

export const Notams: Story = { args: { tab: "notams" } };

export const WeatherAtNight: Story = { globals: { theme: "dark" } };

export const NotamsAtNight: Story = { args: { tab: "notams" }, globals: { theme: "dark" } };
