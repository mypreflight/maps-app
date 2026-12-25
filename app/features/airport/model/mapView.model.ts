import type { LatLngBoundsLiteral, PointTuple } from "leaflet";

export type MapPadding = {
  topLeft: PointTuple;
  bottomRight: PointTuple;
};

/** Where the map opens, before anyone has moved it. */
export const START_BOUNDS: LatLngBoundsLiteral = [
  [36, -11],
  [61, 30],
];

/** Room the panel and the buttons take from the map on each kind of screen, besides what the screen itself covers. */
export const WIDE_PADDING: MapPadding = { topLeft: [440, 84], bottomRight: [40, 48] };
export const WIDE_START_PADDING: MapPadding = { topLeft: [40, 84], bottomRight: [40, 48] };
export const PHONE_START_PADDING: MapPadding = { topLeft: [16, 72], bottomRight: [16, 72] };
export const PHONE_AIRPORT_PADDING: MapPadding = { topLeft: [16, 72], bottomRight: [16, 320] };

/** Further out an airport's lines run together. No airport's ground has started to fade in at this height. */
export const DRAWN_FROM_ZOOM = 8.5;

export type GlobeStart = {
  center: [number, number];
  /** How much of the screen's height the globe's radius takes. */
  radiusPerHeight: number;
};

/** Where the globe opens: Europe in the middle, and enough of the edge to see that it is round. */
export const GLOBE_START: Record<"landscape" | "portrait", GlobeStart> = {
  landscape: { center: [12, 42], radiusPerHeight: 0.6 },
  portrait: { center: [12, 42], radiusPerHeight: 0.43 },
};
