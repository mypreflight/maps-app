import type { Meta, StoryObj } from "@storybook/react-vite";
import type L from "leaflet";
import type { Map as GlMap } from "maplibre-gl";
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

function lastShown(onShownChange: Args["onShownChange"]): GlMap | null {
  const calls = (onShownChange as ReturnType<typeof fn>).mock.calls;
  return (calls.at(-1)?.[0] as GlMap | null | undefined) ?? null;
}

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

/** One notch of the wheel glides to rest as one gesture, which `joinMaps` counts on: it hands over once the globe rests. */
export const WheelGlidesToRest: Story = {
  play: async ({ canvasElement, args }) => {
    let shown: GlMap | null = null;
    await waitFor(() => {
      shown = lastShown(args.onShownChange);
      expect(shown?.isStyleLoaded()).toBe(true);
    }, PATIENTLY);
    const globe = shown as unknown as GlMap;
    await waitFor(() => expect(globe.isMoving()).toBe(false), PATIENTLY);
    const start = globe.getZoom();
    const onRest = fn();
    globe.on("moveend", onRest);

    const { left, top, width, height } = globe.getCanvas().getBoundingClientRect();
    const middle = { clientX: left + width / 2, clientY: top + height / 2 };
    globe
      .getCanvas()
      .dispatchEvent(new WheelEvent("wheel", { ...middle, deltaY: -300, bubbles: true, cancelable: true }));

    await waitFor(() => expect(globe.getZoom()).toBeGreaterThan(start), PATIENTLY);
    const underWay = globe.getZoom();
    await waitFor(() => expect(onRest).toHaveBeenCalled(), PATIENTLY);
    await expect(globe.getZoom()).toBeGreaterThan(underWay);
    await expect(globe.getZoom() - start).toBeCloseTo(0.28, 1);
    await expect(onRest).toHaveBeenCalledTimes(1);
  },
};
