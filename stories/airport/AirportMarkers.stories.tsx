import type { Meta, StoryObj } from "@storybook/react-vite";
import type L from "leaflet";
import { MapContainer } from "react-leaflet";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { AirportMarkers } from "~/features/airport/components/Map/AirportMarkers";
import { type AirportMarker, DataQuality } from "~/features/airport/model/airport.model";
import { dusseldorf } from "../support/airports";

const dortmund: AirportMarker = {
  ...dusseldorf,
  id: "airport-edlw",
  icaoCode: "EDLW",
  iataCode: "DTM",
  name: "Dortmund",
  location: { latitude: 51.3283, longitude: 7.2122 },
  dataQuality: DataQuality.Low,
};

const maps: { current: L.Map | null } = { current: null };

const meta = {
  title: "Airport/AirportMarkers",
  component: AirportMarkers,
  args: { airports: [dortmund, dusseldorf], drawnId: null, onOpen: fn() },
  decorators: [
    (Story, { parameters }) => (
      <MapContainer
        ref={(map) => {
          maps.current = map;
        }}
        center={[51.4, 7]}
        zoom={parameters.zoom ?? 6}
        zoomControl={false}
        attributionControl={false}
        className="airport-chart h-[480px] w-[720px] bg-gray-100 dark:bg-gray-950"
      >
        <Story />
      </MapContainer>
    ),
  ],
} satisfies Meta<typeof AirportMarkers>;

export default meta;
type Story = StoryObj<typeof meta>;

const codesOf = (map: HTMLElement) =>
  [...map.querySelectorAll(".chart-far-label__code")].map((code) => code.textContent);

/** Every airport has a dot of its own, however close. Where two codes have no room, the Flagship airport keeps its own. */
export const CloseTogether: Story = {
  play: async ({ args, canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll(".airport-marker-dot")).toHaveLength(2));
    await expect(codesOf(canvasElement)).toEqual(["EDDL"]);
    const code = canvasElement.querySelector(".chart-far-label__code");
    if (code) await userEvent.click(code);
    await expect(args.onOpen).toHaveBeenCalledWith(dusseldorf);
  },
};

/** On the bigger map there are only the dots. */
export const FurtherOut: Story = {
  parameters: { zoom: 5 },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll(".airport-marker-dot")).toHaveLength(2));
    await expect(codesOf(canvasElement)).toEqual([]);
  },
};

/** An airport far outside the view isn't on the page, and is back in its place once the map is dragged or zoomed to it. */
export const OutOfView: Story = {
  play: async ({ args, canvasElement }) => {
    const dots = () => canvasElement.querySelectorAll(".airport-marker-dot");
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
