import type { Meta, StoryObj } from "@storybook/react-vite";
import type L from "leaflet";
import { MapContainer } from "react-leaflet";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { AirportMarkers } from "~/features/airport/components/Map/AirportMarkers";
import { AerodromeType, type AirportMarker } from "~/features/airport/model/airport.model";
import { LABEL_TURN, makeTurnable, turnMap } from "~/shared/lib/mapTurn";
import { dusseldorf } from "../support/airports";

const dortmund: AirportMarker = {
  ...dusseldorf,
  id: "airport-edlw",
  icaoCode: "EDLW",
  iataCode: "DTM",
  name: "Dortmund",
  location: { latitude: 51.3283, longitude: 7.2122 },
  aerodromeType: AerodromeType.Commercial,
  annualPassengers: { count: 3_237_621, year: 2025, source: "Eurostat" },
};

const maps: { current: L.Map | null } = { current: null };

const meta = {
  title: "Airport/AirportMarkers",
  component: AirportMarkers,
  args: { airports: [dortmund, dusseldorf], drawnId: null, onOpen: fn() },
  decorators: [
    (Story, { parameters }) => (
      <div className="relative h-[480px] w-[720px] overflow-hidden">
        <MapContainer
          ref={(map) => {
            maps.current = map;
          }}
          center={[51.4, 7]}
          zoom={parameters.zoom ?? 6}
          zoomControl={false}
          attributionControl={false}
          className="airport-chart size-full bg-gray-100 dark:bg-gray-950"
        >
          <Story />
        </MapContainer>
      </div>
    ),
  ],
} satisfies Meta<typeof AirportMarkers>;

export default meta;
type Story = StoryObj<typeof meta>;

const codesOf = (map: HTMLElement) =>
  [...map.querySelectorAll(".chart-far-label__code")].map((code) => code.textContent);

const besideDusseldorf = (east: number, north: number, changes: Partial<AirportMarker>): AirportMarker => {
  const { latitude, longitude } = dusseldorf.location;
  return { ...dortmund, location: { latitude: latitude + north, longitude: longitude + east }, ...changes };
};

const KINDS: [string, AerodromeType | null, number | null][] = [
  ["HUBL", AerodromeType.InternationalHub, 60_000_000],
  ["HUBM", AerodromeType.InternationalHub, 25_000_000],
  ["COML", AerodromeType.Commercial, 20_000_000],
  ["COMM", AerodromeType.Commercial, 2_000_000],
  ["LOCL", AerodromeType.Local, 80_000],
  ["BIZJ", AerodromeType.Business, null],
  ["NONE", null, null],
];

const widthOf = (element: Element) => Math.round(element.getBoundingClientRect().width * 2) / 2;

/** The shape says what an airport is, and the width how many passengers it has. One nobody has sorted looks local. */
export const Kinds: Story = {
  args: {
    airports: KINDS.map(([code, aerodromeType, count], place) =>
      besideDusseldorf(place * 1.6 - 4.8, 0, {
        id: code,
        icaoCode: code,
        aerodromeType,
        annualPassengers: count === null ? null : { count, year: 2025, source: "Eurostat" },
      }),
    ),
  },
  play: async ({ canvasElement }) => {
    const icons = () => [...canvasElement.querySelectorAll(".airport-marker-icon")];
    await waitFor(() => expect(icons()).toHaveLength(KINDS.length));
    const shapes = icons().map((icon) => [...icon.children].map((part) => part.getAttribute("class")).join(" "));
    await expect(shapes).toEqual([
      "airport-icon-ring airport-icon-core",
      "airport-icon-ring airport-icon-core",
      "airport-icon-disc",
      "airport-icon-disc",
      "airport-icon-ring",
      "airport-icon-diamond",
      "airport-icon-ring",
    ]);
    const widths = () => icons().map((icon) => widthOf(icon.children[0]));
    const near = widths();
    await expect(near[0]).toBeGreaterThan(near[1]);
    await expect(near[2]).toBeGreaterThan(near[3]);
    maps.current?.setZoom(3, { animate: false });
    await waitFor(() => expect(widths()[0]).toBeLessThan(near[0]));
    await expect(widths()[4]).toBeLessThan(near[4]);
  },
};

/** A code with no room under its icon stands on another side of it. */
export const CloseTogether: Story = {
  play: async ({ args, canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll(".airport-marker-icon")).toHaveLength(2));
    await expect(codesOf(canvasElement).toSorted()).toEqual(["EDDL", "EDLW"]);
    const labels = [...canvasElement.querySelectorAll(".airport-marker-label")].map((label) =>
      label.getBoundingClientRect(),
    );
    const [a, b] = labels;
    await expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
    await userEvent.click(within(canvasElement).getByText("EDDL"));
    await expect(args.onOpen).toHaveBeenCalledWith(dusseldorf);
  },
};

/** Where there is no room on any side, the more significant airport keeps its code. */
export const Crowded: Story = {
  args: {
    airports: [
      besideDusseldorf(0.1, 0, { id: "local", icaoCode: "AAAA", aerodromeType: AerodromeType.Local }),
      besideDusseldorf(0.05, 0.05, { id: "business", icaoCode: "BBBB", aerodromeType: AerodromeType.Business }),
      besideDusseldorf(-0.05, 0.05, { id: "first", icaoCode: "CCCC" }),
      besideDusseldorf(-0.05, -0.05, { id: "second", icaoCode: "DDDD" }),
      besideDusseldorf(0.05, -0.05, { id: "third", icaoCode: "EEEE" }),
      dusseldorf,
    ],
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll(".airport-marker-icon")).toHaveLength(6));
    const codes = codesOf(canvasElement);
    await expect(codes).toContain("EDDL");
    await expect(codes).not.toContain("BBBB");
  },
};

/** On the bigger map there are only the icons. */
export const FurtherOut: Story = {
  parameters: { zoom: 5 },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll(".airport-marker-icon")).toHaveLength(2));
    await expect(codesOf(canvasElement)).toEqual([]);
  },
};

/** An airport far outside the view isn't on the page, and is back in its place once the map is dragged or zoomed to it. */
export const OutOfView: Story = {
  play: async ({ args, canvasElement }) => {
    const dots = () => canvasElement.querySelectorAll(".airport-marker-icon");
    const { latitude, longitude } = dusseldorf.location;
    const offCentre = () => {
      const map = maps.current?.getContainer().getBoundingClientRect() ?? new DOMRect();
      const dot = [...dots()].map((element) => element.getBoundingClientRect());
      return dot.map(({ x, y, width, height }) =>
        Math.round(Math.hypot(x + width / 2 - map.x - map.width / 2, y + height / 2 - map.y - map.height / 2)),
      );
    };
    await waitFor(() => expect(dots()).toHaveLength(2));

    maps.current?.setView([latitude, longitude + 40], 7, { animate: false });
    await waitFor(() => expect(dots()).toHaveLength(0));
    const point = maps.current?.latLngToContainerPoint([latitude, longitude]);
    maps.current?.panBy([(point?.x ?? 0) - 360, (point?.y ?? 0) - 240], { animate: false });
    await waitFor(() => expect(dots()).toHaveLength(2));
    await expect(Math.min(...offCentre())).toBeLessThanOrEqual(1);

    maps.current?.setView([latitude, longitude + 40], 7, { animate: false });
    await waitFor(() => expect(dots()).toHaveLength(0));
    maps.current?.setView([latitude, longitude + 40], 3, { animate: false });
    await waitFor(() => expect(dots()).toHaveLength(2));
    await waitFor(() => expect(codesOf(canvasElement)).toEqual([]));
    maps.current?.setView([latitude, longitude], 7, { animate: false });
    await waitFor(() => expect(codesOf(canvasElement)).toContain("EDDL"));
    await expect(Math.min(...offCentre())).toBeLessThanOrEqual(1);
    await userEvent.click(within(canvasElement).getByText("EDDL"));
    await expect(args.onOpen).toHaveBeenCalledWith(dusseldorf);
  },
};

/** A label that was out of view while the map turned comes back level, and the dot of a drawn airport stays away. */
export const TurnedOutOfView: Story = {
  args: { drawnId: dusseldorf.id },
  play: async ({ canvasElement }) => {
    const map = maps.current;
    const frame = map?.getContainer().parentElement;
    if (map === null || frame == null) throw new Error("The map isn't there");
    const release = makeTurnable(map, frame);
    const { latitude, longitude } = dusseldorf.location;
    const markers = () => [...canvasElement.querySelectorAll<HTMLElement>(".airport-marker")];
    const drawn = () => canvasElement.querySelector(".airport-marker-drawn");
    await waitFor(() => expect(drawn()).not.toBeNull());

    map.setView([latitude, longitude + 40], 6, { animate: false });
    await waitFor(() => expect(markers()).toHaveLength(0));
    turnMap(map, 90);
    map.setView([latitude, longitude], 6, { animate: false });
    await waitFor(() => expect(markers()).toHaveLength(2));
    await expect(markers().map(({ style }) => style.getPropertyValue(LABEL_TURN))).toEqual(["90deg", "90deg"]);
    const dot = drawn();
    if (dot) await expect(getComputedStyle(dot).opacity).toBe("0");
    release();
  },
};
