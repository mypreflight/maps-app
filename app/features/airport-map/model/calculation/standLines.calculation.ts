import type { LatLngTuple } from "leaflet";
import type { StandLine } from "~/features/airport-map/model/standLine.model";
import type { Taxiway } from "~/features/airport-map/model/taxiway.model";
import type { ParkingPosition } from "~/features/parking-position";

type NamedPath = Pick<Taxiway, "id" | "ref" | "path">;

type NearestPoint = {
  point: LatLngTuple;
  distance: number;
};

const METERS_PER_DEGREE = 111_195;
const JOIN_WITHIN_M = 7;
const PLACED_WITHIN_M = 5;
const REACH_DEGREES = 0.0003;

function nearestOnTaxiways([latitude, longitude]: LatLngTuple, taxiways: NamedPath[]): NearestPoint {
  const shrink = Math.cos((latitude * Math.PI) / 180);
  let nearest: NearestPoint = { point: [latitude, longitude], distance: Number.POSITIVE_INFINITY };
  for (const { path } of taxiways) {
    for (let index = 1; index < path.length; index++) {
      const [from, to] = [path[index - 1], path[index]];
      const dx = (to[1] - from[1]) * shrink;
      const dy = to[0] - from[0];
      const along = ((longitude - from[1]) * shrink * dx + (latitude - from[0]) * dy) / (dx * dx + dy * dy || 1);
      const share = Math.max(0, Math.min(1, along));
      const point: LatLngTuple = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
      const distance = Math.hypot((longitude - point[1]) * shrink, latitude - point[0]) * METERS_PER_DEGREE;
      if (distance < nearest.distance) nearest = { point, distance };
    }
  }
  return nearest;
}

function metersBetween(from: LatLngTuple, to: LatLngTuple): number {
  const shrink = Math.cos((from[0] * Math.PI) / 180);
  return Math.hypot((to[1] - from[1]) * shrink, to[0] - from[0]) * METERS_PER_DEGREE;
}

function extentOf(path: LatLngTuple[]): LatLngTuple[] {
  const latitudes = path.map(([latitude]) => latitude);
  const longitudes = path.map(([, longitude]) => longitude);
  return [
    [Math.min(...latitudes) - REACH_DEGREES, Math.min(...longitudes) - REACH_DEGREES],
    [Math.max(...latitudes) + REACH_DEGREES, Math.max(...longitudes) + REACH_DEGREES],
  ];
}

function isInside([latitude, longitude]: LatLngTuple, [low, high]: LatLngTuple[]): boolean {
  return latitude >= low[0] && latitude <= high[0] && longitude >= low[1] && longitude <= high[1];
}

export function joinStandLines(lines: NamedPath[], taxiways: NamedPath[]): StandLine[] {
  const extents = taxiways.map(({ path }) => extentOf(path));
  return lines.map((line) => {
    const { id, ref, path } = line;
    const siblings = lines.filter((other) => other !== line && other.ref === ref);
    const ends = [path[0], path[path.length - 1]].map((end) => {
      const nearest = nearestOnTaxiways(end, [
        ...taxiways.filter((_, index) => isInside(end, extents[index])),
        ...siblings,
      ]);
      return nearest.distance <= JOIN_WITHIN_M ? { point: nearest.point, isFree: false } : { point: end, isFree: true };
    });
    return {
      id,
      ref,
      path: [ends[0].point, ...path.slice(1, -1), ends[1].point],
      parkingEnd: [...ends].reverse().find(({ isFree }) => isFree)?.point ?? null,
    };
  });
}

export function placeStandsAtLineEnds(stands: ParkingPosition[], lines: StandLine[]): ParkingPosition[] {
  return stands.map((stand) => {
    const { coordinates } = stand;
    if (coordinates === null) return stand;
    const current: LatLngTuple = [coordinates.latitude, coordinates.longitude];
    const parkingEnds = lines.flatMap(({ ref, parkingEnd }) =>
      ref === stand.name && parkingEnd !== null ? [parkingEnd] : [],
    );
    if (parkingEnds.length === 0 || parkingEnds.some((end) => metersBetween(end, current) <= PLACED_WITHIN_M)) {
      return stand;
    }
    const [latitude, longitude] = parkingEnds[0];
    return { ...stand, coordinates: { latitude, longitude } };
  });
}
