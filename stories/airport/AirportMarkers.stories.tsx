import type { Meta, StoryObj } from "@storybook/react-vite";
import { MapContainer } from "react-leaflet";
import { expect, fn, userEvent, waitFor } from "storybook/test";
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

const meta = {
  title: "Airport/AirportMarkers",
  component: AirportMarkers,
  args: { airports: [dortmund, dusseldorf], drawnId: null, onOpen: fn() },
  decorators: [
    (Story, { parameters }) => (
      <MapContainer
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
