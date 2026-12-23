import type { LatLng } from "leaflet";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { distanceInNauticalMiles } from "~/shared/lib/greatCircle";

const OPENS_FROM_ZOOM = 10;
const CLOSES_BELOW_ZOOM = 9.7;
const NEAR_AIRPORT_NM = 12;

/** The airport the map is looking at. An open one stays open a little further out, so it doesn't flicker at the limit. */
export function airportInView(
  airports: AirportMarker[],
  center: LatLng,
  zoom: number,
  openId: string | null,
): AirportMarker | null {
  if (zoom < (openId === null ? OPENS_FROM_ZOOM : CLOSES_BELOW_ZOOM)) return null;
  const from = { latitude: center.lat, longitude: center.lng };
  const [nearest] = airports
    .map((airport) => ({ airport, distance: distanceInNauticalMiles(from, airport.location) }))
    .filter(({ distance }) => distance <= NEAR_AIRPORT_NM)
    .sort((a, b) => a.distance - b.distance);
  return nearest?.airport ?? null;
}
