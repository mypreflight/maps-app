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

/** Room the panel and the buttons take from the map on each kind of screen. */
export const WIDE_PADDING: MapPadding = { topLeft: [392, 84], bottomRight: [40, 48] };
export const PHONE_LIST_PADDING: MapPadding = { topLeft: [16, 84], bottomRight: [16, 150] };
export const PHONE_AIRPORT_PADDING: MapPadding = { topLeft: [16, 84], bottomRight: [16, 226] };
