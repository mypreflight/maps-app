import type { Meta, StoryObj } from "@storybook/react-vite";
import type L from "leaflet";
import { MapContainer } from "react-leaflet";
import { expect, waitFor } from "storybook/test";
import { TrafficArrows } from "~/features/airport/components/Map/TrafficArrows";
import { ChartRunways } from "~/features/airport-map/components/ChartRunways";
import { ChartSheets } from "~/features/airport-map/components/ChartSheets";
import { LightingType, type Runway, SurfaceType } from "~/features/runway";
import { distanceInNauticalMiles } from "~/shared/lib/greatCircle";
import { warsaw } from "../support/airports";

function endOf(designator: string, heading: number, latitude: number, longitude: number): Runway {
  return {
    id: designator,
    airportId: warsaw.id,
    designator,
    length: designator === "11" || designator === "29" ? 2800 : 3690,
    width: 60,
    displace: 0,
    trueHeading: heading,
    magneticHeading: heading - 7,
    elevation: null,
    surfaceType: SurfaceType.Asphalt,
    lightingType: LightingType.Unknown,
    coordinates: { latitude, longitude },
  };
}

const RUNWAYS: Runway[] = [
  endOf("11", 115, 52.1714546, 20.9467203),
  endOf("15", 152, 52.1785665, 20.9559148),
  endOf("29", 295, 52.161011, 20.9839375),
  endOf("33", 332, 52.149373, 20.9814133),
];

const maps: { current: L.Map | null } = { current: null };

const meta = {
  title: "Airport/TrafficArrows",
  component: TrafficArrows,
  args: { runways: RUNWAYS, runwaysInUse: { arrival: ["33"], departure: ["29"] }, closedRunwayIds: [] },
  decorators: [
    (Story, { args }) => (
      <div className="relative h-[640px] w-[720px] overflow-hidden">
        <MapContainer
          ref={(map) => {
            maps.current = map;
          }}
          center={[52.165, 20.967]}
          zoom={11}
          zoomControl={false}
          attributionControl={false}
          className="airport-chart size-full bg-gray-100 dark:bg-gray-950"
        >
          <ChartSheets>
            <ChartRunways
              runways={args.runways}
              closedRunwayIds={args.closedRunwayIds}
              confirmedRunwayIds={[]}
              flightRunwayIds={[]}
              inUseRunwayIds={[...args.runwaysInUse.arrival, ...args.runwaysInUse.departure]}
            />
            <Story />
          </ChartSheets>
        </MapContainer>
      </div>
    ),
  ],
} satisfies Meta<typeof TrafficArrows>;

export default meta;
type Story = StoryObj<typeof meta>;

type Arrow = { course: number; tip: L.LatLng };

/** Every chevron drawn, with the way it points. Its tip is the middle one of its three corners. */
function arrowsOn(canvasElement: HTMLElement): Arrow[] {
  const map = maps.current;
  const path = canvasElement.querySelector(".chart-traffic")?.getAttribute("d") ?? "";
  if (map === null) return [];
  return path
    .split("M")
    .filter((ring) => ring.trim() !== "")
    .map((ring) => {
      const corners = (ring.match(/-?[\d.]+/g) ?? []).map(Number);
      const [x, y] = [corners[2], corners[3]];
      const tail = [(corners[0] + corners[4]) / 2, (corners[1] + corners[5]) / 2];
      const course = (Math.atan2(x - tail[0], tail[1] - y) * 180) / Math.PI;
      return { course: Math.round((course + 360) % 360), tip: map.layerPointToLatLng([x, y]) };
    });
}

const farthestFrom = (designator: string, arrows: Arrow[]) => {
  const end = RUNWAYS.find((runway) => runway.designator === designator);
  if (end === undefined) throw new Error("No such runway");
  return Math.max(
    ...arrows.map(({ tip }) => distanceInNauticalMiles(end.coordinates, { latitude: tip.lat, longitude: tip.lng })),
  );
};

const isAbout = (course: number, wanted: number) => Math.abs(course - wanted) <= 2;

/** Landing on 33 comes in before its own end, taking off from 29 goes out over the far one. */
export const LandingAndTakingOff: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(arrowsOn(canvasElement).length).toBeGreaterThan(6));
    const arrows = arrowsOn(canvasElement);
    const landing = arrows.filter(({ course }) => isAbout(course, 332));
    const takingOff = arrows.filter(({ course }) => isAbout(course, 295));
    await expect(landing.length + takingOff.length).toBe(arrows.length);
    for (const { tip } of landing) await expect(tip.lat).toBeLessThan(52.149373);
    for (const { tip } of takingOff) await expect(tip.lng).toBeLessThan(20.9467203);
    await expect(farthestFrom("33", landing)).toBeGreaterThan(4.3);
    await expect(farthestFrom("33", landing)).toBeLessThanOrEqual(5.05);
    await expect(farthestFrom("11", takingOff)).toBeCloseTo(5, 1);
  },
};

/** One runway for both: in at one end, out at the other. */
export const OneRunwayForBoth: Story = {
  args: { runwaysInUse: { arrival: ["33"], departure: ["33"] } },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(arrowsOn(canvasElement).length).toBeGreaterThan(6));
    const arrows = arrowsOn(canvasElement);
    await expect(arrows.every(({ course }) => isAbout(course, 332))).toBe(true);
    await expect(arrows.some(({ tip }) => tip.lat < 52.149373)).toBe(true);
    await expect(arrows.some(({ tip }) => tip.lat > 52.1785665)).toBe(true);
  },
};

/** Landing on 33 and taking off from 15 share an end, so the two rows stand side by side. */
export const BothWaysAtOneEnd: Story = {
  args: { runwaysInUse: { arrival: ["33"], departure: ["15"] } },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(arrowsOn(canvasElement).length).toBeGreaterThan(6));
    const arrows = arrowsOn(canvasElement);
    const inbound = arrows.filter(({ course }) => isAbout(course, 332));
    const outbound = arrows.filter(({ course }) => isAbout(course, 152));
    await expect(inbound.length).toBe(outbound.length);
    await expect(inbound.length + outbound.length).toBe(arrows.length);
    for (const { tip } of arrows) await expect(tip.lat).toBeLessThan(52.149373);
  },
};

/** Closed wins: a runway the ATIS has in use while something closes it is red, so nothing leads to it. */
export const ClosedRunway: Story = {
  args: { closedRunwayIds: ["33", "15"] },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(arrowsOn(canvasElement).length).toBeGreaterThan(3));
    await expect(arrowsOn(canvasElement).every(({ course }) => isAbout(course, 295))).toBe(true);
  },
};

export const NothingInUse: Story = {
  args: { runwaysInUse: { arrival: [], departure: [] } },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector(".rw-casing")).not.toBeNull());
    await expect(canvasElement.querySelector(".chart-traffic")).toBeNull();
  },
};
