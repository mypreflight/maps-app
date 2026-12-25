import L from "leaflet";
import { PHONE_START_PADDING, WIDE_PADDING } from "~/features/airport/model/mapView.model";
import { SHELL_BARS_QUERY } from "~/shared/hooks/useMediaQuery";
import { frameSize } from "~/shared/lib/mapTurn";
import { readSafeArea } from "~/shared/lib/safeArea";

/** The part of the screen the panel leaves free, as frame points. */
export function freeFrame(map: L.Map, isWide = window.matchMedia(SHELL_BARS_QUERY).matches): L.Bounds {
  const { x, y } = frameSize(map);
  const left = isWide ? WIDE_PADDING.topLeft[0] : 0;
  const bottom = isWide ? y : y - PHONE_START_PADDING.bottomRight[1] - readSafeArea().bottom;
  return L.bounds([left, 0], [x, bottom]);
}
