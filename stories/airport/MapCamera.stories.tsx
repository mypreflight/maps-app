import type { Meta, StoryObj } from "@storybook/react-vite";
import L from "leaflet";
import { useState } from "react";
import { MapContainer } from "react-leaflet";
import { expect, fn, waitFor } from "storybook/test";
import { MapCamera } from "~/features/airport/components/Map/MapCamera";
import { airports, gdansk, warsaw } from "../support/airports";

const maps: { current: L.Map | null } = { current: null };
const drawing: { finish: () => void } = { finish: () => undefined };
const picking: { pick: (id: string) => void } = { pick: () => undefined };

const meta = {
  title: "Airport/MapCamera",
  component: MapCamera,
  args: {
    airports,
    isWide: false,
    bounds: null,
    openId: null,
    isAirportOpen: false,
    isDrawn: false,
    haveAirportsFailed: false,
    onAirportsInView: fn(),
    onAirportInView: fn(),
  },
  render: function Camera(args) {
    const [openId, setOpenId] = useState(args.openId);
    const [isDrawn, setIsDrawn] = useState(args.isDrawn);
    drawing.finish = () => setIsDrawn(true);
    picking.pick = setOpenId;
    return (
      <MapContainer
        ref={(map) => {
          maps.current = map;
        }}
        center={[50, 10]}
        zoom={4}
        zoomSnap={0}
        zoomControl={false}
        attributionControl={false}
        className="h-[480px] w-[720px] bg-gray-100 dark:bg-gray-950"
      >
        <MapCamera
          {...args}
          openId={openId}
          isAirportOpen={openId !== null}
          isDrawn={isDrawn}
          onAirportInView={(airport) => {
            args.onAirportInView(airport);
            setOpenId(airport?.id ?? null);
          }}
        />
      </MapContainer>
    );
  },
} satisfies Meta<typeof MapCamera>;

export default meta;
type Story = StoryObj<typeof meta>;

const settled = () => new Promise((resolve) => setTimeout(resolve, 100));

async function look(at: [number, number], zoom: number) {
  maps.current?.setView(at, zoom, { animate: false });
  await settled();
}

/** Zooming in on an airport opens it, moving to another opens that one, and zooming out closes it. The view stays put. */
export const OpensWhatItLooksAt: Story = {
  play: async ({ args }) => {
    await settled();
    const at = (airport: typeof warsaw): [number, number] => [airport.location.latitude, airport.location.longitude];

    await look(at(warsaw), 9.5);
    await expect(args.onAirportInView).not.toHaveBeenCalled();
    await look(at(warsaw), 10.5);
    await expect(args.onAirportInView).toHaveBeenLastCalledWith(warsaw);
    await expect(maps.current?.getZoom()).toBe(10.5);
    await look(at(warsaw), 9.8);
    await expect(args.onAirportInView).toHaveBeenCalledTimes(1);
    await look(at(gdansk), 12);
    await expect(args.onAirportInView).toHaveBeenLastCalledWith(gdansk);
    await look([53.2, 19.7], 12);
    await expect(args.onAirportInView).toHaveBeenLastCalledWith(null);
    await look(at(gdansk), 12);
    await look(at(gdansk), 9);
    await expect(args.onAirportInView).toHaveBeenLastCalledWith(null);
    await expect(maps.current?.getZoom()).toBe(9);
  },
};

const WARSAW_BOUNDS = L.latLngBounds([52.15, 20.94], [52.18, 20.99]);
const LINKED = { openId: warsaw.id, bounds: WARSAW_BOUNDS };
const zoom = () => maps.current?.getZoom() ?? Number.NaN;
const SLOW = { timeout: 8000 };

/** Where the airport's middle is on the screen: in the middle of what the phone's search and sheet leave free. */
async function expectLanded() {
  const map = maps.current;
  if (map === null) throw new Error("The map isn't there");
  const { x, y } = map.latLngToContainerPoint(WARSAW_BOUNDS.getCenter());
  await expect(x).toBeCloseTo(360, -0.5);
  await expect(y).toBeCloseTo((72 + 480 - 248) / 2, -0.5);
  await expect(zoom()).toBeCloseTo(map.getBoundsZoom(WARSAW_BOUNDS, false, L.point(32, 320)), 5);
}

/** A link comes down on its airport from high above, waits for the drawing far out, and never closes it on the way. */
export const DescendsOnALink: Story = {
  args: LINKED,
  play: async ({ args }) => {
    await expect(zoom()).toBeLessThan(5);
    await waitFor(() => expect(zoom()).toBeCloseTo(8.5, 1), SLOW);
    await settled();
    await expect(zoom()).toBeCloseTo(8.5, 1);
    drawing.finish();
    await waitFor(expectLanded, SLOW);
    await settled();
    await expect(args.onAirportInView).not.toHaveBeenCalled();
    await look([53.2, 19.7], 12);
    await expect(args.onAirportInView).toHaveBeenLastCalledWith(null);
  },
};

/** A hand on the map ends the descent there. The airport stays open until the map comes near another one. */
export const DescentTakenOver: Story = {
  args: { ...LINKED, isDrawn: true },
  play: async ({ args }) => {
    await waitFor(() => expect(zoom()).toBeGreaterThan(5), SLOW);
    maps.current?.getContainer().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    const stoppedAt = zoom();
    await settled();
    await expect(zoom()).toBe(stoppedAt);
    await look([50, 10], 5);
    await expect(args.onAirportInView).not.toHaveBeenCalled();
    await look([gdansk.location.latitude, gdansk.location.longitude], 12);
    await expect(args.onAirportInView).toHaveBeenLastCalledWith(gdansk);
  },
};

/** Only the link's own airport is descended on. One picked after the map closed that one is there at once. */
export const JumpsToALaterPick: Story = {
  args: { ...LINKED, isDrawn: true },
  play: async ({ args }) => {
    await waitFor(expectLanded, SLOW);
    await settled();
    await look([50, 10], 5);
    await expect(args.onAirportInView).toHaveBeenLastCalledWith(null);
    picking.pick(warsaw.id);
    await settled();
    await expectLanded();
  },
};

/** The map's own zoom, as from the zoom buttons, takes over too. */
export const DescentZoomedByHand: Story = {
  args: { ...LINKED, isDrawn: true },
  play: async () => {
    await waitFor(() => expect(zoom()).toBeGreaterThan(5), SLOW);
    maps.current?.setZoom(7);
    await waitFor(() => expect(zoom()).toBe(7), SLOW);
    await settled();
    await expect(zoom()).toBe(7);
  },
};

/** Someone who asked for less motion gets the airport at once. */
export const WithoutMotion: Story = {
  args: { ...LINKED, isDrawn: true },
  beforeEach: () => {
    const original = window.matchMedia;
    window.matchMedia = (query) =>
      query.includes("prefers-reduced-motion") ? ({ matches: true } as MediaQueryList) : original.call(window, query);
    return () => {
      window.matchMedia = original;
    };
  },
  play: async () => {
    await settled();
    await expectLanded();
  },
};
