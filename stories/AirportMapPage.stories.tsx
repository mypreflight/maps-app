import type { Meta, StoryObj } from "@storybook/react-vite";
import { useLocation } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AirportMapPage } from "~/features/airport/components/AirportMapPage.client";
import { type HeldAnswer, serveAirports } from "./support/airports";

function RoutedPage() {
  const code = useLocation().pathname.slice(1);
  return <AirportMapPage code={code === "" ? null : code} />;
}

const meta = {
  title: "Page",
  component: RoutedPage,
  parameters: { layout: "fullscreen" },
  beforeEach: ({ parameters }) =>
    serveAirports(parameters.failingOnce as string[] | undefined, parameters.held as HeldAnswer | undefined),
} satisfies Meta<typeof RoutedPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Flagship airports come first, whatever the alphabet says. */
export const EveryAirport: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(await canvas.findByLabelText("Search airports"), "p");
    const headings = await canvas.findAllByRole("heading", { level: 2 });
    await expect(headings.map((heading) => heading.textContent)).toEqual(["Flagship airports", "More airports"]);
  },
};

/** Enter opens the airport whose code was typed. Gates start switched off. */
export const OpenByCode: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.queryByText("Loading the airports")).toBeNull());
    await userEvent.type(canvas.getByLabelText("Search airports"), "waw{Enter}");
    await expect(await canvas.findByRole("heading", { name: "Warsaw Chopin" })).toBeInTheDocument();
    await expect(await canvas.findByRole("checkbox", { name: /Stands/ })).toBeChecked();
    await expect(canvas.getByRole("checkbox", { name: /Gates/ })).not.toBeChecked();
    await expect(canvas.queryByText(/Taxiways aren’t in yet/)).toBeNull();
  },
};

const markers = Promise.withResolvers<void>();

/** Enter pressed before the airports are in opens the airport once they are. */
export const EnterBeforeTheAirports: Story = {
  parameters: { held: { part: "marker", released: markers.promise } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText("Search airports"), "waw{Enter}");
    await expect(canvas.getByText("Loading the airports")).toBeInTheDocument();
    markers.resolve();
    await expect(await canvas.findByRole("heading", { name: "Warsaw Chopin" })).toBeInTheDocument();
  },
};

/** Letters with marks are found without typing the mark. */
export const WithoutTaxiways: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.queryByText("Loading the airports")).toBeNull());
    const search = canvas.getByLabelText("Search airports");
    await userEvent.type(search, "dusseldorf");
    await expect(await canvas.findByText("EDDL", { selector: "a span" })).toBeInTheDocument();
    await userEvent.clear(search);
    await userEvent.type(search, "walesa");
    await expect(await canvas.findByText("EPGD", { selector: "a span" })).toBeInTheDocument();
    await userEvent.clear(search);
    await userEvent.type(search, "FNC{Enter}");
    await expect(await canvas.findByText(/Taxiways aren’t in yet/)).toBeInTheDocument();
  },
};

/** A failed airport can be tried again where it is. */
export const FailedThenRetried: Story = {
  parameters: { failingOnce: ["runway"] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.queryByText("Loading the airports")).toBeNull());
    await userEvent.type(canvas.getByLabelText("Search airports"), "EPWA{Enter}");
    await userEvent.click(await canvas.findByRole("button", { name: "Try again" }));
    await expect(await canvas.findByRole("checkbox", { name: /Runways/ })).toBeInTheDocument();
  },
};

/** A terminal building that isn't in the airport's terminals is drawn like one, and goes with them. */
export const TerminalBuilding: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const buildings = () => canvasElement.querySelectorAll(".chart-buildings-layer path.terminal-polygon");
    await waitFor(() => expect(canvas.queryByText("Loading the airports")).toBeNull());
    await userEvent.type(canvas.getByLabelText("Search airports"), "waw{Enter}");
    const terminals = await canvas.findByRole("checkbox", { name: /Terminals/ });
    await waitFor(() => expect(buildings()).toHaveLength(1));
    await userEvent.click(terminals);
    await waitFor(() => expect(buildings()).toHaveLength(0));
  },
};

const PHONE = { viewport: { value: "iphone14" } };

/** On a phone the search takes the whole screen, and Cancel brings the map back. */
export const PhoneSearch: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(await canvas.findByLabelText("Search airports"), "gda");
    await expect(await canvas.findByRole("link", { name: /EPGD/ })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(canvas.queryByRole("link", { name: /EPGD/ })).toBeNull());
    await expect(canvas.getByLabelText("Search airports")).toHaveValue("");
  },
};

/** On a phone the sheet unfolds for an airport someone picks, and a tap on its handle folds it. */
export const PhoneSheet: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.queryByText("Loading the airports")).toBeNull());
    await userEvent.type(canvas.getByLabelText("Search airports"), "waw{Enter}");
    await expect(await canvas.findByRole("checkbox", { name: /Stands/ })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Fold the sheet" }));
    await waitFor(() => expect(canvas.queryByRole("checkbox", { name: /Stands/ })).toBeNull());
    await expect(canvas.getByRole("heading", { name: "Warsaw Chopin" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Unfold the sheet" }));
    await expect(await canvas.findByRole("checkbox", { name: /Stands/ })).toBeVisible();
  },
};
