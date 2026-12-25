import type { Map as MapLibreMap } from "maplibre-gl";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import { createWheelGlide } from "~/shared/lib/wheelGlide";
import { TRACKPAD_ZOOM_RATE, trackpadPixels, WHEEL_ZOOM_RATE } from "~/shared/lib/wheelZoom";

const CERTAINLY_TRACKPAD_PIXELS = 3;

export function glideGlobeZoom(map: MapLibreMap): () => void {
  map.scrollZoom.setWheelZoomRate(WHEEL_ZOOM_RATE);
  map.scrollZoom.setZoomRate(TRACKPAD_ZOOM_RATE);

  const smoothed = new WeakSet<Event>();
  let pointer: Pick<WheelEvent, "clientX" | "clientY"> = { clientX: 0, clientY: 0 };

  const scroll = (deltaY: number) => {
    const event = new WheelEvent("wheel", { ...pointer, deltaY, bubbles: true, cancelable: true });
    smoothed.add(event);
    map.getCanvas().dispatchEvent(event);
  };

  const { remove } = createWheelGlide({
    container: map.getCanvasContainer(),
    beforeOtherListeners: true,
    accepts: (event) => !smoothed.has(event) && map.scrollZoom.isEnabled() && !prefersReducedMotion(),
    onWheel: (event) => {
      event.stopImmediatePropagation();
      pointer = { clientX: event.clientX, clientY: event.clientY };
    },
    room: () => ({
      levelsIn: Math.max(0, map.getMaxZoom() - map.getZoom()),
      levelsOut: Math.max(0, map.getZoom() - map.getMinZoom()),
    }),
    zoomBy: (levels) => {
      const pixels = trackpadPixels(levels);
      const lead = Math.sign(pixels) * Math.min(Math.abs(pixels), CERTAINLY_TRACKPAD_PIXELS);
      scroll(lead);
      if (pixels !== lead) scroll(pixels - lead);
    },
  });

  return remove;
}
