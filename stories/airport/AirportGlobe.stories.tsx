import type { Meta, StoryObj } from "@storybook/react-vite";
import type L from "leaflet";
import { useState } from "react";
import { MapContainer } from "react-leaflet";
import { expect, fn, waitFor } from "storybook/test";
import { AirportGlobe } from "~/features/airport/components/Map/AirportGlobe";
import { airports } from "../support/airports";

type Args = Pick<Parameters<typeof AirportGlobe>[0], "onOpen" | "onShownChange" | "onFail">;

/** Over a flat map of its own, because the two always come together. */
function GlobeOverMap(args: Args) {
  const [map, setMap] = useState<L.Map | null>(null);
  return (
    <div className="airport-chart relative h-screen overflow-hidden">
      <MapContainer ref={setMap} center={[50, 10]} zoom={4} zoomControl={false} className="z-0 h-full w-full" />
      {map !== null && <AirportGlobe {...args} map={map} airports={airports} isFirstView />}
    </div>
  );
}

const PATIENTLY = { timeout: 5000 };

const meta = {
  title: "Map/Globe",
  component: GlobeOverMap,
  args: { onOpen: fn(), onShownChange: fn(), onFail: fn() },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof GlobeOverMap>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await waitFor(() => expect(canvasElement.querySelector(".airport-globe canvas")).toBeVisible(), PATIENTLY);
    await waitFor(() => expect(args.onShownChange).toHaveBeenCalledWith(expect.anything()), PATIENTLY);
    await expect(args.onFail).not.toHaveBeenCalled();
  },
};
