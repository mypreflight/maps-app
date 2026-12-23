import L from "leaflet";
import type { Airport } from "~/features/airport/model/airport.model";
import type { AirportRecords } from "~/features/airport-map/model/airportMap.model";
import { computeRunwayLines } from "~/features/runway";

const NO_LOCATION_EXTENT_METERS = 4000;

export function airportBounds({ shape, location }: Airport, { runways, terminals }: AirportRecords): L.LatLngBounds {
  const points: L.LatLngTuple[] = [
    ...(shape ?? []).map(({ latitude, longitude }): L.LatLngTuple => [latitude, longitude]),
    ...computeRunwayLines(runways).flatMap((line) => line.positions),
    ...terminals.flatMap((terminal) =>
      (terminal.shape ?? []).map(({ latitude, longitude }): L.LatLngTuple => [latitude, longitude]),
    ),
  ];

  return points.length === 0
    ? L.latLng(location.latitude, location.longitude).toBounds(NO_LOCATION_EXTENT_METERS)
    : L.latLngBounds(points);
}
