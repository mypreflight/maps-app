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
export const WIDE_PADDING: MapPadding = { topLeft: [392, 84], bottomRight: [40, 48] };
export const PHONE_LIST_PADDING: MapPadding = { topLeft: [16, 72], bottomRight: [16, 136] };
export const PHONE_AIRPORT_PADDING: MapPadding = { topLeft: [16, 72], bottomRight: [16, 248] };
