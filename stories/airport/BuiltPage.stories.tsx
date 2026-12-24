import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { BuiltPage } from "~/features/airport/components/BuiltPage";
import { airports, warsaw } from "../support/airports";

const meta = {
  title: "Built page",
  component: BuiltPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof BuiltPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** What a search engine reads on an airport's page before any script runs. */
export const Airport: Story = {
  args: {
    data: {
      airports: [],
      facts: {
        airport: warsaw,
        counts: { runways: 2, terminals: 1, stands: 132, gates: 0 },
        runways: ["11/29", "15/33"],
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 1, name: "Warsaw Chopin" })).toBeInTheDocument();
    await expect(canvas.getByText("runways 11/29 and 15/33, 1 terminal and 132 stands")).toBeInTheDocument();
  },
};

/** The start page links to every airport. */
export const EveryAirport: Story = {
  args: { data: { airports, facts: null } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("heading", { level: 1 })).toBeInTheDocument();
    const links = [...canvasElement.querySelectorAll("li a")].map((link) => link.getAttribute("href"));
    await expect(links.toSorted()).toEqual(["/EDDL", "/EPGD", "/EPWA", "/LPMA"]);
  },
};
