import type { Meta, StoryObj } from "@storybook/react-vite";
import type L from "leaflet";
import { useState } from "react";
import { MapContainer } from "react-leaflet";
import { expect, fn } from "storybook/test";
import { MapCamera } from "~/features/airport/components/Map/MapCamera";
import { airports, gdansk, warsaw } from "../support/airports";

const maps: { current: L.Map | null } = { current: null };

const meta = {
  title: "Airport/MapCamera",
  component: MapCamera,
  args: {
    airports,
    isWide: false,
    bounds: null,
    openId: null,
    isAirportOpen: false,
    onAirportsInView: fn(),
    onAirportInView: fn(),
  },
  render: function Camera(args) {
    const [openId, setOpenId] = useState<string | null>(null);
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
