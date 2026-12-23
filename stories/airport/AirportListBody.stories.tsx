import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { AirportListBody } from "~/features/airport/components/Panel/AirportListBody";
import { airports } from "../support/airports";

const meta = {
  title: "Panel/List",
  component: AirportListBody,
  args: { airports, query: "", hasFailed: false, onRetry: fn() },
  decorators: [
    (Story) => (
      <div className="w-[344px] bg-white px-2 pb-3 dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AirportListBody>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Flagship airports first, then the rest, each group by city. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const links = within(canvasElement).getAllByRole("link");
    await expect(links.map((link) => link.getAttribute("href"))).toEqual(["/EDDL", "/EPWA", "/LPMA", "/EPGD"]);
  },
};

export const Loading: Story = { args: { airports: null } };

export const Failed: Story = { args: { airports: null, hasFailed: true } };

export const NothingFound: Story = { args: { airports: [], query: "EPXX" } };

export const NothingInView: Story = { args: { airports: [] } };
