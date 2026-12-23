import type { LatLngTuple } from "leaflet";
import type { Taxiway } from "~/features/airport-map/model/taxiway.model";

const METERS_PER_DEGREE = 111_195;
const GRID_STEPS = 40;
const CHARACTER_WIDTH_PX = 11.5;
const NAME_HEIGHT_PX = 16;
const NAME_PADDING_PX = 3;
const TAXIWAY_HALF_WIDTH_M = 14;

export type ApronNamePlace = {
  position: LatLngTuple;
  clearance: number;
};

type Point = [number, number];
type Edge = { from: Point; to: Point; margin: number };

export function hasRoomForName(clearance: number, scale: number): boolean {
  return clearance / scale >= NAME_HEIGHT_PX / 2 + NAME_PADDING_PX;
}

function contains(ring: Point[], [x, y]: Point): boolean {
  let inside = false;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const [x1, y1] = ring[index];
    const [x2, y2] = ring[previous];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

function edgesOf(points: Point[], margin: number, squeeze: number): Edge[] {
  return points.slice(1).map((to, index) => {
    const from = points[index];
    const [east, north] = [(to[0] - from[0]) / squeeze, to[1] - from[1]];
    const length = Math.hypot(east, north) || 1;
    return { from, to, margin: margin / Math.hypot(north / length / squeeze, east / length) };
  });
}

function distanceTo({ from, to, margin }: Edge, [x, y]: Point): number {
  const [east, north] = [to[0] - from[0], to[1] - from[1]];
  const squared = east * east + north * north;
  const along = squared === 0 ? 0 : ((x - from[0]) * east + (y - from[1]) * north) / squared;
  const share = Math.max(0, Math.min(1, along));
  return Math.hypot(x - from[0] - east * share, y - from[1] - north * share) - margin;
}

export function placeApronName(
  name: string,
  path: LatLngTuple[],
  taxiways: Taxiway[],
  buildings: LatLngTuple[][],
): ApronNamePlace {
  const [latitude, longitude] = path[0];
  const squeeze = NAME_HEIGHT_PX / (name.length * CHARACTER_WIDTH_PX);
  const eastward = Math.cos((latitude * Math.PI) / 180) * METERS_PER_DEGREE * squeeze;
  const toPoint = ([lat, lng]: LatLngTuple): Point => [
    (lng - longitude) * eastward,
    (lat - latitude) * METERS_PER_DEGREE,
  ];
  const ring = path.map(toPoint);
  const [xs, ys] = [ring.map(([x]) => x), ring.map(([, y]) => y)];
  const [left, right, bottom, top] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const isNear = ({ from, to, margin }: Edge) =>
    Math.max(from[0], to[0]) > left - margin &&
    Math.min(from[0], to[0]) < right + margin &&
    Math.max(from[1], to[1]) > bottom - margin &&
    Math.min(from[1], to[1]) < top + margin;
  const blocked = buildings.map((building) => building.map(toPoint));
  const edges = [
    ...edgesOf(ring, 0, squeeze),
    ...taxiways.flatMap((taxiway) => edgesOf(taxiway.path.map(toPoint), TAXIWAY_HALF_WIDTH_M, squeeze)),
    ...blocked.flatMap((building) => edgesOf(building, 0, squeeze)),
  ].filter(isNear);

  let best: Point = ring[0];
  let clearance = 0;
  for (let row = 0; row < GRID_STEPS; row++) {
    for (let column = 0; column < GRID_STEPS; column++) {
      const point: Point = [
        left + ((right - left) * (column + 0.5)) / GRID_STEPS,
        bottom + ((top - bottom) * (row + 0.5)) / GRID_STEPS,
      ];
      if (!contains(ring, point) || blocked.some((building) => contains(building, point))) continue;
      const room = Math.min(...edges.map((edge) => distanceTo(edge, point)));
      if (room > clearance) [best, clearance] = [point, room];
    }
  }
  return { position: [latitude + best[1] / METERS_PER_DEGREE, longitude + best[0] / eastward], clearance };
}
