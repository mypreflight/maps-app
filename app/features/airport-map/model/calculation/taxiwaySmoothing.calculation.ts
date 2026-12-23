import type { LatLngTuple } from "leaflet";
import type { Taxiway } from "~/features/airport-map/model/taxiway.model";

type NamedPath = Pick<Taxiway, "id" | "ref" | "path">;

type Point = [number, number];

const METERS_PER_DEGREE = 111_195;
const SIMPLIFY_TOLERANCE_M = 0.8;
const CURVE_TOLERANCE_M = 0.08;
const MAX_ROUNDING_REACH_M = 60;
const MAX_CORNER_CUT_M = 2.5;
const MAX_JUNCTION_CUT_M = 0.5;
const MIN_TURN = Math.PI / 180;
const CONNECTOR_MAX_LENGTH_M = 150;
const MAX_CONNECTOR_SHIFT_M = 6;
const CONNECTOR_HANDLE = 0.4;
const CURVE_STEPS = 16;
const MAX_CONTINUATION_TURN = Math.PI / 3;

type Corner = {
  point: Point;
  isJunction: boolean;
};

function distance([ax, ay]: Point, [bx, by]: Point): number {
  return Math.hypot(bx - ax, by - ay);
}

function between(from: Point, to: Point, fraction: number): Point {
  return [from[0] + (to[0] - from[0]) * fraction, from[1] + (to[1] - from[1]) * fraction];
}

function offsetFromLine(point: Point, from: Point, to: Point): number {
  const length = distance(from, to);
  if (length === 0) return distance(point, from);
  return Math.abs((to[0] - from[0]) * (from[1] - point[1]) - (from[0] - point[0]) * (to[1] - from[1])) / length;
}

function offsetFromSegment(point: Point, from: Point, to: Point): number {
  const length = distance(from, to);
  if (length === 0) return distance(point, from);
  const along = ((point[0] - from[0]) * (to[0] - from[0]) + (point[1] - from[1]) * (to[1] - from[1])) / length ** 2;
  return distance(point, between(from, to, Math.max(0, Math.min(1, along))));
}

function simplify(points: Point[], tolerance = SIMPLIFY_TOLERANCE_M): Point[] {
  let farthest = 0;
  let index = 0;
  for (let candidate = 1; candidate < points.length - 1; candidate++) {
    const offset = offsetFromLine(points[candidate], points[0], points[points.length - 1]);
    if (offset > farthest) [farthest, index] = [offset, candidate];
  }
  if (farthest <= tolerance) return [points[0], points[points.length - 1]];
  return [...simplify(points.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(points.slice(index), tolerance)];
}

function simplifyBetweenJunctions(corners: Corner[]): Corner[] {
  const kept: Corner[] = [corners[0]];
  let start = 0;
  for (let index = 1; index < corners.length; index++) {
    if (index < corners.length - 1 && !corners[index].isJunction) continue;
    const inner = simplify(corners.slice(start, index + 1).map(({ point }) => point)).slice(1, -1);
    kept.push(...inner.map((point) => ({ point, isJunction: false })), corners[index]);
    start = index;
  }
  return kept;
}

function headingFrom(from: Point, to: Point): number {
  return Math.atan2(to[1] - from[1], to[0] - from[0]);
}

function turnBetween(first: number, second: number): number {
  return Math.abs(((second - first + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
}

function curve(controls: Point[]): Point[] {
  return Array.from({ length: CURVE_STEPS + 1 }, (_, step) => {
    let points = controls;
    while (points.length > 1) {
      points = points.slice(1).map((point, index) => between(points[index], point, step / CURVE_STEPS));
    }
    return points[0];
  });
}

function roundCorners(corners: Corner[]): Point[] {
  return corners.flatMap(({ point, isJunction }, index) => {
    const before = corners[index - 1]?.point;
    const after = corners[index + 1]?.point;
    if (before === undefined || after === undefined) return [point];
    const turn = turnBetween(headingFrom(before, point), headingFrom(point, after));
    if (turn < MIN_TURN) return [point];
    const cut = isJunction ? MAX_JUNCTION_CUT_M : MAX_CORNER_CUT_M;
    const reach = Math.min(
      MAX_ROUNDING_REACH_M,
      distance(before, point) / 2,
      distance(point, after) / 2,
      (2 * cut) / Math.sin(turn / 2),
    );
    return curve([
      between(point, before, reach / distance(point, before)),
      point,
      between(point, after, reach / distance(point, after)),
    ]);
  });
}

function continuedHeading(end: Point, inside: Point, neighbours: Point[]): number | null {
  const heading = headingFrom(inside, end);
  let best: number | null = null;
  let smallestTurn = MAX_CONTINUATION_TURN;
  for (const neighbour of neighbours) {
    const candidate = headingFrom(end, neighbour);
    const turn = turnBetween(heading, candidate);
    if (turn < smallestTurn) [smallestTurn, best] = [turn, candidate];
  }
  return best;
}

function connectorCurve(points: Point[], startNeighbours: Point[], endNeighbours: Point[]): Point[] | null {
  const start = points[0];
  const end = points[points.length - 1];
  const length = points.slice(1).reduce((sum, point, index) => sum + distance(points[index], point), 0);
  if (length > CONNECTOR_MAX_LENGTH_M) return null;
  const intoStart = continuedHeading(start, points[1], startNeighbours);
  const intoEnd = continuedHeading(end, points[points.length - 2], endNeighbours);
  if (intoStart === null || intoEnd === null) return null;
  const handle = distance(start, end) * CONNECTOR_HANDLE;
  const arc = curve([
    start,
    [start[0] - Math.cos(intoStart) * handle, start[1] - Math.sin(intoStart) * handle],
    [end[0] - Math.cos(intoEnd) * handle, end[1] - Math.sin(intoEnd) * handle],
    end,
  ]);
  const shift = Math.max(
    ...points.map((point) => Math.min(...arc.slice(1).map((to, index) => offsetFromSegment(point, arc[index], to)))),
  );
  return shift <= MAX_CONNECTOR_SHIFT_M ? arc : null;
}

export function smoothTaxiways<T extends NamedPath>(taxiways: T[]): T[] {
  if (taxiways.length === 0) return taxiways;
  const longitudeScale = METERS_PER_DEGREE * Math.cos((taxiways[0].path[0][0] * Math.PI) / 180);
  const toPoint = ([latitude, longitude]: LatLngTuple): Point => [
    longitude * longitudeScale,
    latitude * METERS_PER_DEGREE,
  ];
  const toLatLng = ([x, y]: Point): LatLngTuple => [y / METERS_PER_DEGREE, x / longitudeScale];

  const neighbours = new Map<string, { id: string; point: Point }[]>();
  const visits = new Map<string, number>();
  for (const { id, path } of taxiways) {
    path.forEach((position, index) => {
      const key = position.join();
      visits.set(key, (visits.get(key) ?? 0) + 1);
      const adjacent = [path[index - 1], path[index + 1]].filter((other) => other !== undefined);
      neighbours.set(key, [
        ...(neighbours.get(key) ?? []),
        ...adjacent.map((other) => ({ id, point: toPoint(other) })),
      ]);
    });
  }

  return taxiways.map((taxiway) => {
    const { id, ref, path } = taxiway;
    if (path.length < 2) return taxiway;
    const points = path.map(toPoint);
    const others = (position: LatLngTuple) =>
      (neighbours.get(position.join()) ?? []).filter((neighbour) => neighbour.id !== id).map(({ point }) => point);
    const arc = ref === null ? connectorCurve(points, others(path[0]), others(path[path.length - 1])) : null;
    const corners = points.map((point, index) => ({
      point,
      isJunction: (visits.get(path[index].join()) ?? 0) > 1,
    }));
    return {
      ...taxiway,
      path: simplify(arc ?? roundCorners(simplifyBetweenJunctions(corners)), CURVE_TOLERANCE_M).map(toLatLng),
    };
  });
}
