import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { AirportListBody } from "~/features/airport/components/Panel/AirportListBody";
import { airports } from "../support/airports";

const meta = {
  title: "Panel/List",
  component: AirportListBody,
  args: { airports, known: airports, query: "", hasFailed: false, onRetry: fn(), onClear: fn() },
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

const linksIn = (canvasElement: HTMLElement) =>
  [...canvasElement.querySelectorAll("li a")].map((link) => link.getAttribute("href"));

/** A code one letter off offers the airports it may have meant, a key next to the typed one first. */
export const CodeOneLetterOff: Story = {
  args: { airports: [], query: "epea" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 2, name: "EPEA isn’t on the map" })).toBeVisible();
    await expect(linksIn(canvasElement)).toEqual(["/EPWA"]);
    await expect(canvas.getByText("W", { selector: "b" })).toBeVisible();
  },
};

/** Three letters are compared with IATA codes, and the list shows the code that was compared. */
export const IataCodeOneLetterOff: Story = {
  args: { airports: [], query: "GDM" },
  play: async ({ canvasElement }) => {
    await expect(linksIn(canvasElement)).toEqual(["/EPGD"]);
    await expect(canvasElement.querySelector("li a span")).toHaveTextContent("GDN");
  },
};

/** Two letters swapped, with the mark left out. */
export const NameMisspelled: Story = {
  args: { airports: [], query: "dusseldrof" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "No airport matches “dusseldrof”" })).toBeVisible();
    await expect(linksIn(canvasElement)).toEqual(["/EDDL"]);
  },
};

/** The suggestions are there before the name is finished. */
export const NameHalfTyped: Story = {
  args: { airports: [], query: "warsav" },
  play: async ({ canvasElement }) => {
    await expect(linksIn(canvasElement)).toEqual(["/EPWA"]);
  },
};

export const NothingClose: Story = {
  args: { airports: [], query: "zzzz" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/Maps has 4 airports so far/)).toBeVisible();
    await expect(canvas.queryByRole("list")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Clear search" }));
    await expect(args.onClear).toHaveBeenCalled();
  },
};

export const NothingInView: Story = { args: { airports: [] } };
