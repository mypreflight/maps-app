import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AirportTimes } from "~/features/airport/components/Panel/AirportTimes";
import { warsaw } from "../support/airports";

const meta = {
  title: "Panel/Airport times",
  component: AirportTimes,
  args: { airport: warsaw, now: Date.UTC(2026, 11, 26, 15, 6) },
  decorators: [
    (Story) => (
      <div className="w-[358px] bg-white p-4 dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AirportTimes>;

export default meta;
type Story = StoryObj<typeof meta>;

function facts(canvasElement: HTMLElement): (string | null)[] {
  return [...canvasElement.querySelectorAll("p")].map((line) => line.textContent);
}

/** The sun is worked out here. For this day sunrise-sunset.org has 07:44:31 and 15:28:46, less than a minute away. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(facts(canvasElement)).toEqual(["Local time", "16:06 · UTC+1", "Sunrise", "07:45", "Sunset", "15:28"]);
  },
};

/** Not every zone is a whole number of hours from UTC. There it is already the next day. */
export const Kathmandu: Story = {
  args: {
    airport: { ...warsaw, timezone: "Asia/Kathmandu", location: { latitude: 27.6966, longitude: 85.3591 } },
    now: Date.UTC(2026, 11, 26, 18, 30),
  },
  play: async ({ canvasElement }) => {
    await expect(facts(canvasElement)[1]).toBe("00:15 · UTC+5:45");
  },
};

const tromso = { ...warsaw, timezone: "Europe/Oslo", location: { latitude: 69.6833, longitude: 18.9189 } };

export const PolarNight: Story = {
  args: { airport: tromso },
  play: async ({ canvasElement }) => {
    await expect(facts(canvasElement).slice(2)).toEqual(["Sun", "Down all day"]);
  },
};

export const MidnightSun: Story = {
  args: { airport: tromso, now: Date.UTC(2026, 5, 21, 10) },
  play: async ({ canvasElement }) => {
    await expect(facts(canvasElement).slice(2)).toEqual(["Sun", "Up all day"]);
  },
};

/** On the day the midnight sun begins or ends, the sun does only one of the two. */
export const SetsWithoutRising: Story = {
  args: {
    airport: { ...warsaw, timezone: "Europe/Helsinki", location: { latitude: 67.701, longitude: 24.8468 } },
    now: Date.UTC(2026, 6, 16, 10),
  },
  play: async ({ canvasElement }) => {
    await expect(facts(canvasElement)).toContain("None today");
  },
};

/** A browser older than the airport's time zone shows no times rather than none of the site. */
export const UnknownTimezone: Story = {
  args: { airport: { ...warsaw, timezone: "Europe/Nowhere" } },
  play: async ({ canvasElement }) => {
    await expect(facts(canvasElement)).toEqual([]);
  },
};
