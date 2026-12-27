import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AirportMapPage } from "~/features/airport/components/AirportMapPage.client";
import { WeatherSource } from "~/features/airport/model/airport.model";
import { type HeldAnswer, serveAirports, warsaw } from "./support/airports";
import { holdSession, rick, withAuth } from "./support/auth";

function RoutedPage() {
  const code = useLocation().pathname.slice(1);
  return <AirportMapPage code={code === "" ? null : code} />;
}

const PROJECTION_KEY = "map-projection";
const PATIENTLY = { timeout: 5000 };

const visited: string[] = [];

type Canvas = ReturnType<typeof within>;

/** The filters are there once the airport is drawn. */
function findFilters(canvas: Canvas) {
  return canvas.findByRole("button", { name: "Filters" });
}

async function openFilters(canvas: Canvas) {
  await userEvent.click(await findFilters(canvas));
}

/** A press during the landing takes the map over and stops it, so wait until the outline of the airport no longer moves or grows. */
async function waitUntilLanded(canvasElement: HTMLElement) {
  const shape = () => canvasElement.querySelector(".airport-shape-polygon");
  const measure = () => JSON.stringify(shape()?.getBoundingClientRect());
  const isLarge = () => (shape()?.getBoundingClientRect().width ?? 0) > 20;
  let [last, since] = [measure(), Date.now()];
  await waitFor(
    () => {
      const now = measure();
      if (now !== last) [last, since] = [now, Date.now()];
      if (!isLarge() || Date.now() - since < 700) throw new Error("The map still moves");
    },
    { timeout: 15_000 },
  );
}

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
  /** Flat unless a story is about the globe, which is slow to draw without a graphics card, as on CI. */
  beforeEach: ({ parameters }) => {
    if (parameters.opensOnGlobe !== true) window.localStorage.setItem(PROJECTION_KEY, "flat");
    const stopServing = serveAirports(
      parameters.failingOnce as string[] | undefined,
      parameters.held as HeldAnswer | undefined,
    );
    return () => {
      stopServing();
      window.localStorage.removeItem(PROJECTION_KEY);
    };
  },
} satisfies Meta<typeof RoutedPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Results are grouped by the kind of airport, hubs first. */
export const EveryAirport: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(await canvas.findByLabelText("Search airports"), "p");
    const headings = await canvas.findAllByRole("heading", { level: 2 });
    await expect(headings.map((heading) => heading.textContent)).toEqual(["International hubs", "Commercial airports"]);
  },
};

/** Enter opens the airport whose code was typed. In its filters, gates start switched off. */
export const OpenByCode: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.queryByText("Loading the airports")).toBeNull());
    await userEvent.type(canvas.getByLabelText("Search airports"), "waw{Enter}");
    await expect(await canvas.findByRole("heading", { name: "Warsaw Chopin" })).toBeInTheDocument();
    await openFilters(canvas);
    await expect(canvas.getByRole("checkbox", { name: /Stands/ })).toBeChecked();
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

/** The descent is on the flat map. The globe joins it after the landing, out of sight, for when someone zooms out. */
export const LinkBeforeTheGlobe: Story = {
  globals: { viewport: { value: "laptop" } },
  parameters: { opensOnGlobe: true },
  render: () => <LinkedPage />,
  play: async ({ canvasElement }) => {
    const globe = () => canvasElement.querySelector(".airport-globe");
    const isOnItsWay = () => canvasElement.querySelector(".airport-map-descending");
    await waitFor(() => expect(isOnItsWay()).not.toBeNull(), { timeout: 10_000 });
    await expect(globe()).toBeNull();
    await waitFor(() => expect(globe()).toHaveAttribute("data-shown", "false"), { timeout: 10_000 });
    await expect(isOnItsWay()).toBeNull();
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
    await expect(await findFilters(canvas)).toBeInTheDocument();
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
    const retry = await canvas.findByRole("button", { name: "Try again" });
    await expect(canvas.queryByRole("button", { name: "Filters" })).toBeNull();
    await userEvent.click(retry);
    await expect(await findFilters(canvas)).toBeInTheDocument();
    await expect(canvas.queryByRole("button", { name: "Try again" })).toBeNull();
  },
};

/** A terminal building that isn't in the airport's terminals is drawn like one, and goes with them. */
export const TerminalBuilding: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const buildings = () => canvasElement.querySelectorAll(".chart-buildings-layer path.terminal-polygon");
    await waitFor(() => expect(canvas.queryByText("Loading the airports")).toBeNull());
    await userEvent.type(canvas.getByLabelText("Search airports"), "waw{Enter}");
    await waitFor(() => expect(buildings()).toHaveLength(1));
    await openFilters(canvas);
    await userEvent.click(canvas.getByRole("checkbox", { name: /Terminals/ }));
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
    await waitFor(() => expect(canvas.getByRole("link", { name: /EPGD/ })).toBeVisible());
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(canvas.queryByRole("link", { name: /EPGD/ })).toBeNull());
    await expect(canvas.getByLabelText("Search airports")).toHaveValue("");
  },
};

/** On a phone the filters take the airport's place in the sheet. The half circle hides it, and Filters brings it back. */
export const PhoneSheet: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const name = () => canvas.queryByRole("heading", { name: "Warsaw Chopin" });
    await waitFor(() => expect(canvas.queryByText("Loading the airports")).toBeNull());
    await userEvent.type(canvas.getByLabelText("Search airports"), "waw{Enter}");
    await waitFor(() => expect(name()).toBeVisible());
    await openFilters(canvas);
    await waitFor(() => expect(canvas.getByRole("checkbox", { name: /Stands/ })).toBeVisible());
    await waitFor(() => expect(name()).toBeNull());
    await userEvent.click(canvas.getByRole("button", { name: "Done" }));
    await waitFor(() => expect(name()).toBeVisible());

    await userEvent.click(canvas.getByRole("button", { name: "Hide the airport" }));
    await waitFor(() => expect(name()).toBeNull());
    await openFilters(canvas);
    await waitFor(() => expect(canvas.getByRole("checkbox", { name: /Stands/ })).toBeVisible());
    await userEvent.click(canvas.getByRole("button", { name: "Hide the filters" }));
    await waitFor(() => expect(canvas.queryByRole("checkbox", { name: /Stands/ })).toBeNull());
    await userEvent.click(canvas.getByRole("button", { name: "Show the airport" }));
    await waitFor(() => expect(name()).toBeVisible());

    await userEvent.click(canvas.getByRole("button", { name: "Hide the airport" }));
    await waitFor(() => expect(name()).toBeNull());
    await userEvent.type(canvas.getByLabelText("Search airports"), "waw{Enter}");
    await waitFor(() => expect(name()).toBeVisible());
  },
};

/** The half circle, the theme and the filters stand in one line. */
export const PhoneButtonsInLine: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.queryByText("Loading the airports")).toBeNull());
    await userEvent.type(canvas.getByLabelText("Search airports"), "waw{Enter}");
    await findFilters(canvas);
    const middles = ["Filters", /Switch to/, "Hide the airport"].map((name) => {
      const { left, width } = canvas.getByRole("button", { name }).getBoundingClientRect();
      return left + width / 2;
    });
    await expect(new Set(middles).size).toBe(1);
  },
};

/** With no airport open a phone has no sheet, so the map has the whole screen. Zooming out closes one and takes it away. */
export const PhoneWithoutSheet: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const handle = () => canvas.queryByRole("button", { name: /the airport$/ });
    await expect(handle()).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Sign in to mypreflight" })).toBeNull();
    await userEvent.type(canvas.getByLabelText("Search airports"), "waw{Enter}");
    await waitFor(() => expect(handle()).toBeVisible());
    await expect(canvas.queryByRole("link", { name: "Close the airport" })).toBeNull();
    await findFilters(canvas);
    const map = canvasElement.querySelector(".leaflet-container");
    const wheel = { bubbles: true, cancelable: true, deltaY: 240, clientX: 195, clientY: 300 };
    await waitFor(
      () => {
        map?.dispatchEvent(new WheelEvent("wheel", wheel));
        expect(handle()).toBeNull();
      },
      { timeout: 10_000, interval: 100 },
    );
    await waitFor(() => expect(canvas.queryByRole("heading", { name: "Warsaw Chopin" })).toBeNull());
    await expect(canvas.queryByRole("button", { name: "Filters" })).toBeNull();
  },
};

/** The map stays until something is typed, with the way to MyPreflight under the search. Touching the map ends the search. */
export const PhoneSearchAtRest: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const search = canvas.getByLabelText("Search airports");
    await userEvent.click(search);
    await waitFor(() => expect(canvas.getByRole("button", { name: "Sign in to mypreflight" })).toBeVisible());
    await expect(canvas.queryByRole("heading", { level: 2 })).toBeNull();
    const map = canvasElement.querySelector(".leaflet-container");
    map?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await waitFor(() => expect(canvas.queryByRole("button", { name: "Cancel" })).toBeNull());

    await userEvent.type(search, "gda");
    await expect(canvas.queryByRole("button", { name: "Sign in to mypreflight" })).toBeNull();
    await userEvent.click(await canvas.findByRole("link", { name: /EPGD/ }));
    await waitFor(() => expect(canvas.queryByRole("button", { name: "Cancel" })).toBeNull());
    await expect(search).not.toHaveFocus();
    await userEvent.click(search);
    await expect(await canvas.findByRole("button", { name: "Cancel" })).toBeVisible();
  },
};

/** Airports that didn't load bring the sheet up, so a phone can try again too. */
export const PhoneWithoutAirports: Story = {
  globals: PHONE,
  parameters: { failingOnce: ["marker"] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const retry = await canvas.findByRole("button", { name: "Try again" });
    await waitFor(() => expect(retry).toBeVisible());
    await userEvent.click(retry);
    await waitFor(() => expect(canvas.queryByRole("button", { name: "Try again" })).toBeNull());
    await waitFor(() => expect(canvasElement.querySelector(".airport-marker")).not.toBeNull());
  },
};

const LAPTOP = { viewport: { value: "laptop" } };

/** The compass turns the map north up again, and leaves it under the controls. */
export const TurnedAndBack: Story = {
  globals: LAPTOP,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText("Search airports"), "waw{Enter}");
    await findFilters(canvas);
    const map = canvasElement.querySelector<HTMLElement>(".leaflet-container");
    if (map === null) throw new Error("There is no map");
    map.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, ctrlKey: true, clientX: 600 }));
    window.dispatchEvent(new MouseEvent("mousemove", { clientX: 680 }));
    window.dispatchEvent(new MouseEvent("mouseup"));
    await userEvent.click(await canvas.findByRole("button", { name: "Turn north up" }));
    await waitFor(() => expect(canvas.queryByRole("button", { name: "Turn north up" })).toBeNull());
    await expect(getComputedStyle(map).position).toBe("relative");
  },
};

/** The site opens on the globe. The flat map is one press away and remembered, and an open airport leaves nothing to switch. */
export const GlobeAndFlat: Story = {
  parameters: { opensOnGlobe: true },
  globals: LAPTOP,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const globe = () => canvasElement.querySelector(".airport-globe");
    await waitFor(() => expect(globe()?.querySelector("canvas")).toBeVisible(), PATIENTLY);
    await userEvent.click(canvas.getByRole("button", { name: "Show a flat map" }));
    await waitFor(() => expect(globe()).toBeNull());
    await expect(window.localStorage.getItem(PROJECTION_KEY)).toBe("flat");
    await userEvent.click(canvas.getByRole("button", { name: "Show the globe" }));
    await waitFor(() => expect(globe()).toHaveAttribute("data-shown", "true"), PATIENTLY);

    await userEvent.type(canvas.getByLabelText("Search airports"), "waw{Enter}");
    await waitFor(() => expect(globe()).toHaveAttribute("data-shown", "false"), PATIENTLY);
    await expect(canvas.queryByRole("button", { name: "Show a flat map" })).toBeNull();
    await userEvent.click(await canvas.findByRole("link", { name: "Close the airport" }));
    await waitFor(() => expect(globe()).toHaveAttribute("data-shown", "true"), PATIENTLY);
  },
};

/** A wide map has no list until something is typed. The results give way to the airport, and closing it clears the map. */
export const WideSearch: Story = {
  globals: LAPTOP,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("link", { name: /EPWA/ })).toBeNull();
    await userEvent.type(canvas.getByLabelText("Search airports"), "gda");
    await userEvent.click(await canvas.findByRole("link", { name: /EPGD/ }));
    await waitFor(() => expect(canvas.getByRole("heading", { name: "Gdańsk Lech Wałęsa" })).toBeVisible());
    await expect(canvas.queryByRole("link", { name: /EPGD/ })).toBeNull();
    await userEvent.click(canvas.getByRole("link", { name: "Close the airport" }));
    await waitFor(() => expect(canvas.queryByRole("heading", { name: "Gdańsk Lech Wałęsa" })).toBeNull());
  },
};

/** The filters stay open beside the map until their button or Escape closes them, and leave the airport its card. */
export const WideFilters: Story = {
  globals: LAPTOP,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText("Search airports"), "waw{Enter}");
    await openFilters(canvas);
    await expect(canvas.getAllByRole("checkbox")).toHaveLength(4);
    await expect(canvas.getByRole("heading", { name: "Warsaw Chopin" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(canvas.queryByRole("checkbox")).toBeNull());
    await userEvent.click(canvas.getByRole("link", { name: "Close the airport" }));
    await waitFor(() => expect(canvas.queryByRole("button", { name: "Filters" })).toBeNull());
  },
};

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
    /** The next story takes the map away, and Leaflet fails when that happens during the zoom a pinch ends with. */
    await waitFor(() => expect(map.querySelector(".leaflet-zoom-anim")).toBeNull());
  },
};

/** Someone signed in sees what is closed in red. A click on it names who closes it, which opens there in the card. */
export const SignedInWithClosures: Story = {
  globals: LAPTOP,
  decorators: [withAuth(rick)],
  beforeEach: holdSession,
  render: () => <LinkedPage />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const closed = () => canvasElement.querySelector(".chart-pavement--closed");
    await waitUntilLanded(canvasElement);
    await waitFor(() => expect(closed()).not.toBeNull());
    await expect(await canvas.findByRole("button", { name: "1 closure not on the map" })).toBeVisible();
    const hit = canvasElement.querySelector(".chart-closed-hit");
    if (hit === null) throw new Error("Nothing closed takes a click");
    const { left, top, width, height } = hit.getBoundingClientRect();
    const at = { bubbles: true, clientX: left + width / 2, clientY: top + height / 2 };
    for (const type of ["mousedown", "mouseup", "click"]) hit.dispatchEvent(new MouseEvent(type, at));
    await userEvent.click(await canvas.findByRole("button", { name: "Open NOTAM A5501/26" }));
    await expect(await canvas.findByRole("tab", { name: "NOTAMs", selected: true })).toBeInTheDocument();
    await waitFor(() => expect(canvas.getByRole("article", { name: "NOTAM A5501/26" })).toHaveFocus());
    await userEvent.click(canvas.getByRole("tab", { name: "Weather" }));
    await expect(canvas.queryByRole("article")).toBeNull();
    await userEvent.click(canvas.getByRole("tab", { name: "ATIS" }));
    await expect(canvas.getByRole("article", { name: "ATIS K" })).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "ATIS source: SayIntentions AI. Change" })).toBeInTheDocument();
  },
};

/** The map goes by the source chosen. The real ATIS is five hours old, so choosing it leaves the other one in use. */
export const SignedInWithoutRealAtis: Story = {
  globals: LAPTOP,
  decorators: [withAuth({ ...rick, defaultAtisSource: WeatherSource.FaaDatis })],
  beforeEach: holdSession,
  render: () => <LinkedPage />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitUntilLanded(canvasElement);
    await userEvent.click(canvas.getByRole("tab", { name: "ATIS" }));
    await expect(await canvas.findByRole("article", { name: "ATIS K" })).toBeInTheDocument();
    await expect(canvas.getAllByRole("article")).toHaveLength(1);
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("No recent ATIS from atis.guru and FAA");
    await expect(canvas.getByRole("button", { name: "ATIS source: SayIntentions AI. Change" })).toBeInTheDocument();
  },
};

/** With the NOTAMs' closures off, what the ATIS closes stays red. Every airport opens with them on, the same one again too. */
export const NotamClosuresOff: Story = {
  globals: LAPTOP,
  decorators: [withAuth(rick)],
  beforeEach: holdSession,
  render: () => <LinkedPage />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const subpaths = (path: Element) => path.getAttribute("d")?.match(/M/g)?.length ?? 0;
    const closed = () =>
      [...canvasElement.querySelectorAll(".chart-pavement--closed")].reduce((sum, path) => sum + subpaths(path), 0);
    const closures = () => canvas.getByRole("checkbox", { name: /NOTAM closures/ });
    await waitUntilLanded(canvasElement);
    await waitFor(() => expect(closed()).toBeGreaterThan(0));
    const both = closed();
    await openFilters(canvas);
    await expect(closures()).toBeChecked();
    await userEvent.click(closures());
    await expect(closures()).not.toBeChecked();
    await waitFor(() => expect(closed()).toBeLessThan(both));
    await expect(closed()).toBeGreaterThan(0);
    await userEvent.click(closures());
    await waitFor(() => expect(closed()).toBe(both));
    await userEvent.click(closures());
    await userEvent.type(canvas.getByLabelText("Search airports"), "EDDL{Enter}");
    await expect(await canvas.findByRole("heading", { name: "Düsseldorf" })).toBeInTheDocument();
    await waitUntilLanded(canvasElement);
    await waitFor(() => expect(closures()).toBeChecked());
    await userEvent.type(canvas.getByLabelText("Search airports"), "EPWA{Enter}");
    await expect(await canvas.findByRole("heading", { name: "Warsaw Chopin" })).toBeInTheDocument();
    await waitFor(() => expect(closures()).toBeChecked());
    await waitUntilLanded(canvasElement);
    await waitFor(() => expect(closed()).toBeGreaterThan(0));
  },
};

/** Another airport starts without the closures of the last one, even where both have a taxiway A1. */
export const SignedInAnotherAirport: Story = {
  globals: LAPTOP,
  decorators: [withAuth(rick)],
  beforeEach: holdSession,
  render: () => <LinkedPage />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const closed = () => canvasElement.querySelector(".chart-pavement--closed");
    await waitUntilLanded(canvasElement);
    await waitFor(() => expect(closed()).not.toBeNull());
    await userEvent.type(canvas.getByLabelText("Search airports"), "EDDL{Enter}");
    await expect(await canvas.findByRole("heading", { name: "Düsseldorf" })).toBeInTheDocument();
    let seen = 0;
    for (const until = Date.now() + 3000; Date.now() < until; ) {
      if (closed() !== null) seen += 1;
      await new Promise(requestAnimationFrame);
    }
    await expect(seen).toBe(0);
    await expect(canvas.queryByRole("button", { name: /not on the map/ })).toBeNull();
    await userEvent.click(canvas.getByRole("tab", { name: "NOTAMs" }));
    await expect(canvas.queryByRole("article")).toBeNull();
    await waitUntilLanded(canvasElement);
  },
};

/** A session ended on another device: the page becomes a visitor's instead of keeping what was closed. */
export const SessionOver: Story = {
  globals: LAPTOP,
  decorators: [withAuth(rick)],
  render: () => <LinkedPage />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitUntilLanded(canvasElement);
    await userEvent.click(canvas.getByRole("tab", { name: "NOTAMs" }));
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("NOTAMs are for signed-in users");
    await expect(canvasElement.querySelector(".chart-pavement--closed")).toBeNull();
    await expect(canvas.queryByRole("button", { name: /^Account: / })).toBeNull();
  },
};

/** A visitor's map says nothing of what is closed, and asks for none of it. */
export const VisitorWithoutClosures: Story = {
  globals: LAPTOP,
  render: () => <LinkedPage />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitUntilLanded(canvasElement);
    await findFilters(canvas);
    await expect(canvasElement.querySelector(".chart-pavement--closed")).toBeNull();
    await expect(canvas.queryByRole("button", { name: /not on the map/ })).toBeNull();
    await userEvent.click(canvas.getByRole("tab", { name: "Weather" }));
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("Weather is for signed-in users");
  },
};
