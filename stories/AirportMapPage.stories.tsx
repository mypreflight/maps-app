import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AirportMapPage } from "~/features/airport/components/AirportMapPage.client";
import { type HeldAnswer, serveAirports, warsaw } from "./support/airports";

function RoutedPage() {
  const code = useLocation().pathname.slice(1);
  return <AirportMapPage code={code === "" ? null : code} />;
}

const visited: string[] = [];

/** The page as a link opens it: built for its airport, and with the airports still to load. */
function LinkedPage() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [isThere, setIsThere] = useState(false);
  useEffect(() => {
    visited.length = 0;
    navigate("/EPWA", { replace: true })?.then(() => setIsThere(true));
  }, [navigate]);
  useEffect(() => {
    if (isThere) visited.push(pathname);
  }, [isThere, pathname]);
  return isThere ? <AirportMapPage code={pathname.slice(1) || null} builtAirport={warsaw} /> : null;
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

/** A link draws its airport before the list of airports is in, and stays on it all the way down. */
export const OpenByLink: Story = {
  globals: { viewport: { value: "laptop" } },
  parameters: { held: { part: "marker", released: new Promise<void>(() => undefined) } },
  render: () => <LinkedPage />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("heading", { name: "Warsaw Chopin" })).toBeInTheDocument();
    await waitFor(() => expect(canvasElement.querySelector(".airport-map-hidden")).toBeNull());
    const shape = () => canvasElement.querySelector(".chart-buildings-layer path.terminal-polygon");
    await waitFor(() => expect(shape()?.getBoundingClientRect().width).toBeGreaterThan(20), { timeout: 10_000 });
    await expect(visited).toEqual(["/EPWA"]);
  },
};

/** Far out an airport stays a dot, because its lines would run together. It is drawn once the map is near enough. */
export const DrawnOnlyNearby: Story = {
  globals: { viewport: { value: "laptop" } },
  render: () => <LinkedPage />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const buildings = () => canvasElement.querySelectorAll(".chart-buildings-layer path.terminal-polygon");
    await expect(await canvas.findByRole("checkbox", { name: /Stands/ })).toBeInTheDocument();
    const map = canvasElement.querySelector<HTMLElement>(".leaflet-container");
    if (map === null) throw new Error("The map isn't there");
    map.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await waitFor(() => expect(buildings()).toHaveLength(0));
    for (let step = 0; step < 9; step++) {
      await userEvent.click(canvas.getByRole("button", { name: "Zoom in" }));
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
    await waitFor(() => expect(buildings()).toHaveLength(1));
  },
};

/** A search that finds nothing leads on: to the airport it meant, or back to an empty search. */
export const NotFound: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.queryByText("Loading the airports")).toBeNull());
    const search = canvas.getByLabelText("Search airports");
    await userEvent.type(search, "zzzz");
    await userEvent.click((await canvas.findAllByRole("button", { name: "Clear search" }))[1]);
    await expect(search).toHaveValue("");
    await expect(search).toHaveFocus();
    await userEvent.type(search, "epwq");
    await userEvent.click(await canvas.findByRole("link", { name: /Warsaw Chopin/ }));
    await expect(await canvas.findByRole("heading", { name: "Warsaw Chopin" })).toBeInTheDocument();
    await expect(search).toHaveValue("");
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

const LAPTOP = { viewport: { value: "laptop" } };

/** Dragging sideways with Ctrl held turns the map, and the compass turns it back. */
export const TurnedWithCtrl: Story = {
  globals: LAPTOP,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.queryByText("Loading the airports")).toBeNull());
    const map = canvasElement.querySelector<HTMLElement>(".leaflet-container");
    if (map === null) throw new Error("The map isn't there");
    const turn = () => map.style.transform;
    const mouse = { bubbles: true, cancelable: true, clientY: 300 };

    map.dispatchEvent(new MouseEvent("mousedown", { ...mouse, clientX: 600, ctrlKey: true }));
    window.dispatchEvent(new MouseEvent("mousemove", { ...mouse, clientX: 700 }));
    window.dispatchEvent(new MouseEvent("mouseup", { ...mouse, clientX: 700 }));
    await expect(turn()).toBe("rotate(50deg)");
    await expect(map.offsetWidth).toBeGreaterThan(canvasElement.offsetWidth);

    await userEvent.click(await canvas.findByRole("button", { name: "Turn north up" }));
    await waitFor(() => expect(turn()).toBe(""));
    await expect(canvas.queryByRole("button", { name: "Turn north up" })).toBeNull();
    await expect(map.offsetWidth).toBe(canvasElement.querySelector("main")?.clientWidth);
  },
};

function twoFingers(target: Element, type: string, degrees: number | null) {
  const at = (identifier: number, angle: number) => {
    const radians = (angle * Math.PI) / 180;
    const [clientX, clientY] = [195 + 90 * Math.cos(radians), 380 + 90 * Math.sin(radians)];
    return new Touch({ identifier, target, clientX, clientY });
  };
  const touches = degrees === null ? [] : [at(0, degrees), at(1, degrees + 180)];
  target.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches }));
}

/** Two fingers turn the map once they have twisted far enough that it isn't just a pinch. */
export const TurnedWithTwoFingers: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.queryByText("Loading the airports")).toBeNull());
    const map = canvasElement.querySelector<HTMLElement>(".leaflet-container");
    if (map === null) throw new Error("The map isn't there");
    const twist = (to: number) => {
      twoFingers(map, "touchstart", 0);
      for (let degrees = 5; degrees <= to; degrees += 5) twoFingers(map, "touchmove", degrees);
      twoFingers(map, "touchend", null);
    };

    twist(10);
    await expect(canvas.queryByRole("button", { name: "Turn north up" })).toBeNull();
    twist(60);
    await waitFor(() => expect(canvas.getByRole("button", { name: "Turn north up" })).toBeVisible());
    await expect(Number.parseFloat(map.style.transform.replace("rotate(", ""))).toBeCloseTo(45);
  },
};
