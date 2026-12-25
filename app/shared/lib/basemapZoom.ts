/** MapLibre draws tiles twice as wide as Leaflet's, so the same scale is one zoom less in it. */
const LEAFLET_ZOOM_OFFSET = 1;

export function toMapLibreZoom(leafletZoom: number): number {
  return leafletZoom - LEAFLET_ZOOM_OFFSET;
}

export function toLeafletZoom(mapLibreZoom: number): number {
  return mapLibreZoom + LEAFLET_ZOOM_OFFSET;
}
