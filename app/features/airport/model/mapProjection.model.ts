export const MapProjection = {
  Globe: "globe",
  Flat: "flat",
} as const;

export type MapProjection = (typeof MapProjection)[keyof typeof MapProjection];

/** The zoom, in Leaflet's count, from which an airport's code stands beside its icon. */
export const AIRPORT_CODES_FROM_ZOOM = 6;

/**
 * Leaflet zooms. The globe flattens between the first two, so from there on both maps draw the same picture. It gives
 * way to the flat map, which draws the airports, at the third, and comes back below the second.
 */
export const GLOBE_FLATTENS_FROM_ZOOM = 6.5;
export const GLOBE_IS_FLAT_FROM_ZOOM = 8.2;
export const GLOBE_ENDS_AT_ZOOM = 9;
