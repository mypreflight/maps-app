import type { LatLngTuple } from "leaflet";
import type { HoldingPoint, RunwayStrip, Taxiway } from "~/features/airport-map/model/taxiway.model";
import {
  BADGE_OFFSET_PX,
  BADGE_RADIUS_PX,
  badgeScale,
} from "~/features/runway/model/calculation/runwayBadge.calculation";

type Point = [number, number];

type Box = {
  center: Point;
  halfWidth: number;
  halfHeight: number;
};

export type ReservedName = {
  name: string;
  position: LatLngTuple;
};

type Obstacle = {
  box: Box;
  cost: number;
  group: number;
};

type ObstacleGrid = Map<number, Obstacle[]>;

export type TaxiwayLabel = {
  key: string;
  ref: string;
  length: number;
  isOnClosed?: boolean;
  position: LatLngTuple;
};

const METERS_PER_DEGREE = 111_195;
const CANDIDATE_STEP_M = 8;
const MIN_CANDIDATE_STEP_PX = 5;
const REPEAT_PX = 320;
const MIN_REPEAT_PIECE_PX = 60;
const CELL_PX = 64;
const CELLS_PER_COLUMN = 2 ** 26;
const HALF_HEIGHT_PX = 9;
const CHARACTER_HALF_WIDTH_PX = 4.2;
const PADDING_PX = 5;
const BAR_CLEARANCE_PX = 9;
const NAME_GAP_PX = 10;
const RUNWAY_STOP_COST = 1000;
const STOP_NAME_COST = 400;
const RUNWAY_BADGE_COST = 350;
const RUNWAY_LENGTH_FITS_PX = 17;
const RUNWAY_LENGTH_BESIDE_PX = 19;
const LABEL_COST = 300;
const RUNWAY_COST = 200;
const INTERMEDIATE_COST = 100;

function halfWidth(text: string): number {
  return text.length * CHARACTER_HALF_WIDTH_PX + PADDING_PX;
}

function between(from: Point, to: Point, fraction: number): Point {
  return [from[0] + (to[0] - from[0]) * fraction, from[1] + (to[1] - from[1]) * fraction];
}

function distance(from: Point, to: Point): number {
  const across = to[0] - from[0];
  const down = to[1] - from[1];
  return Math.sqrt(across * across + down * down);
}

function offsetFromSegment([x, y]: Point, from: Point, to: Point): number {
  const across = to[0] - from[0];
  const down = to[1] - from[1];
  const squaredLength = across * across + down * down || 1;
  const along = ((x - from[0]) * across + (y - from[1]) * down) / squaredLength;
  const fraction = Math.max(0, Math.min(1, along));
  const offsetAcross = from[0] + across * fraction - x;
  const offsetDown = from[1] + down * fraction - y;
  return Math.sqrt(offsetAcross * offsetAcross + offsetDown * offsetDown);
}

function overlaps(first: Box, second: Box): boolean {
  return (
    Math.abs(first.center[0] - second.center[0]) < first.halfWidth + second.halfWidth &&
    Math.abs(first.center[1] - second.center[1]) < first.halfHeight + second.halfHeight
  );
}

function cellsOf({ center: [x, y], halfWidth: across, halfHeight: down }: Box): number[] {
  const cells: number[] = [];
  const lastColumn = Math.floor((x + across) / CELL_PX);
  const lastRow = Math.floor((y + down) / CELL_PX);
  for (let column = Math.floor((x - across) / CELL_PX); column <= lastColumn; column++) {
    for (let row = Math.floor((y - down) / CELL_PX); row <= lastRow; row++) {
      cells.push(column * CELLS_PER_COLUMN + row);
    }
  }
  return cells;
}

function addObstacle(grid: ObstacleGrid, obstacle: Obstacle) {
  for (const cell of cellsOf(obstacle.box)) {
    const others = grid.get(cell);
    if (others === undefined) grid.set(cell, [obstacle]);
    else others.push(obstacle);
  }
}

function costAt(grid: ObstacleGrid, box: Box): number {
  const counted: number[] = [];
  let sum = 0;
  for (const cell of cellsOf(box)) {
    for (const { box: other, cost, group } of grid.get(cell) ?? []) {
      if (counted.includes(group) || !overlaps(box, other)) continue;
      counted.push(group);
      sum += cost;
    }
  }
  return sum;
}

function isFree(grid: ObstacleGrid, box: Box): boolean {
  return cellsOf(box).every((cell) => !(grid.get(cell) ?? []).some((obstacle) => overlaps(box, obstacle.box)));
}

function pathLength(points: Point[]): number {
  return points.slice(1).reduce((sum, point, index) => sum + distance(points[index], point), 0);
}

function middleOf(points: Point[]): Point {
  let remaining = pathLength(points) / 2;
  for (let index = 1; index < points.length; index++) {
    const step = distance(points[index - 1], points[index]);
    if (step > 0 && step >= remaining) return between(points[index - 1], points[index], remaining / step);
    remaining -= step;
  }
  return points[0];
}

function pointsAlong(points: Point[], step: number): Point[] {
  return points.slice(1).flatMap((to, index) => {
    const from = points[index];
    const count = Math.max(1, Math.ceil(distance(from, to) / step));
    return Array.from({ length: count }, (_, part) => between(from, to, (part + 0.5) / count));
  });
}

function piecesByRef(taxiways: Taxiway[], toPixel: (position: LatLngTuple) => Point): Map<string, Point[][]> {
  const pieces = new Map<string, Point[][]>();
  for (const { ref, path } of taxiways) {
    if (ref !== null) pieces.set(ref, [...(pieces.get(ref) ?? []), path.map(toPixel)]);
  }
  return pieces;
}

/** The first letter of a taxiway closed in part goes on the closed part, so the red says which taxiway it is. */
export function placeTaxiwayLabels(
  taxiways: Taxiway[],
  holdingPoints: HoldingPoint[],
  runways: RunwayStrip[],
  zoom: number,
  scale: number,
  hasStopNames: boolean,
  reserved: ReservedName[],
  closed: Taxiway[],
): TaxiwayLabel[] {
  const longitudeScale = METERS_PER_DEGREE * Math.cos((taxiways[0].path[0][0] * Math.PI) / 180);
  const toPixel = ([latitude, longitude]: LatLngTuple): Point => [
    (longitude * longitudeScale) / scale,
    (-latitude * METERS_PER_DEGREE) / scale,
  ];
  const toLatLng = ([x, y]: Point): LatLngTuple => [(-y * scale) / METERS_PER_DEGREE, (x * scale) / longitudeScale];

  const stopObstacles = holdingPoints.flatMap(({ kind, ref, position, bearing, left, right }) => {
    const [x, y] = toPixel(position);
    const across = ((bearing + 90) * Math.PI) / 180;
    const at = (metres: number, pixels = 0): Point => {
      const reach = metres / scale + pixels;
      return [x + Math.sin(across) * reach, y - Math.cos(across) * reach];
    };
    const isRunwayStop = kind !== "intermediate";
    const bar = [-left, -left / 2, 0, right / 2, right].map((metres) => ({
      center: at(metres),
      halfWidth: BAR_CLEARANCE_PX,
      halfHeight: BAR_CLEARANCE_PX,
    }));
    const isNameLeft = left > right;
    const name = {
      center: isNameLeft ? at(-left, -NAME_GAP_PX) : at(right, NAME_GAP_PX),
      halfWidth: halfWidth(ref ?? ""),
      halfHeight: HALF_HEIGHT_PX,
    };
    return [
      { boxes: bar, cost: isRunwayStop ? RUNWAY_STOP_COST : INTERMEDIATE_COST },
      { boxes: isRunwayStop && hasStopNames && ref !== null ? [name] : [], cost: STOP_NAME_COST },
    ];
  });
  const badgeObstacles = runways.map(({ from, to, width }) => {
    const [start, end] = [toPixel(from), toPixel(to)];
    const badge = badgeScale(zoom, width / scale);
    const beyond = (BADGE_OFFSET_PX * badge) / (distance(start, end) || 1);
    return {
      boxes: [between(start, end, -beyond), between(start, end, 1 + beyond)].map((center) => ({
        center,
        halfWidth: BADGE_RADIUS_PX * badge,
        halfHeight: BADGE_RADIUS_PX * badge,
      })),
      cost: RUNWAY_BADGE_COST,
    };
  });
  const reservedObstacles = reserved.map(({ name, position }) => ({
    boxes: [{ center: toPixel(position), halfWidth: halfWidth(name), halfHeight: HALF_HEIGHT_PX }],
    cost: STOP_NAME_COST,
  }));
  const grid: ObstacleGrid = new Map();
  [...stopObstacles, ...badgeObstacles, ...reservedObstacles].forEach(({ boxes, cost }, group) => {
    for (const box of boxes) addObstacle(grid, { box, cost, group });
  });
  const strips = runways.map(({ from, to, width }) => ({
    from: toPixel(from),
    to: toPixel(to),
    half: width / 2 / scale + (width / scale < RUNWAY_LENGTH_FITS_PX ? RUNWAY_LENGTH_BESIDE_PX : 0),
  }));

  const paths = piecesByRef(taxiways, toPixel);
  const closedPaths = piecesByRef(closed, toPixel);
  const candidateStep = Math.max(MIN_CANDIDATE_STEP_PX, CANDIDATE_STEP_M / scale);
  const shortestFirst = [...paths]
    .map(([ref, pieces]) => {
      const measured = pieces.map((piece) => ({ piece, length: pathLength(piece) }));
      const closedPieces = closedPaths.get(ref) ?? [];
      const longest = (closedPieces.length > 0 ? closedPieces : pieces).reduce((best, other) =>
        pathLength(other) > pathLength(best) ? other : best,
      );
      return {
        ref,
        middle: middleOf(longest),
        closedCenters: closedPieces.flatMap((piece) => pointsAlong(piece, candidateStep)),
        length: measured.reduce((sum, { length }) => sum + length, 0),
        candidates: measured.flatMap(({ piece, length }) =>
          pointsAlong(piece, candidateStep).map((center) => ({
            center,
            canRepeat: length >= MIN_REPEAT_PIECE_PX,
          })),
        ),
      };
    })
    .sort((a, b) => a.length - b.length);

  const boxOf = (ref: string, center: Point): Box => ({
    center,
    halfWidth: halfWidth(ref),
    halfHeight: HALF_HEIGHT_PX,
  });
  const isOnRunway = (ref: string, center: Point) =>
    strips.some(({ from, to, half }) => offsetFromSegment(center, from, to) < half + halfWidth(ref));
  let group = grid.size + holdingPoints.length * 2 + runways.length + reserved.length;
  const place = (ref: string, center: Point) => {
    addObstacle(grid, { box: boxOf(ref, center), cost: LABEL_COST, group: group++ });
  };

  const first = shortestFirst.map((taxiway) => {
    const { ref, middle, length, candidates, closedCenters } = taxiway;
    const possible = closedCenters.length > 0 ? closedCenters : candidates.map((candidate) => candidate.center);
    let [center, lowest] = [possible[0], Number.POSITIVE_INFINITY];
    for (const candidate of possible) {
      const remoteness = distance(candidate, middle) / (length || 1);
      if (remoteness >= lowest) continue;
      const runwayCost = isOnRunway(ref, candidate) ? RUNWAY_COST : 0;
      if (runwayCost + remoteness >= lowest) continue;
      const cost = costAt(grid, boxOf(ref, candidate)) + runwayCost + remoteness;
      if (cost < lowest) [center, lowest] = [candidate, cost];
    }
    place(ref, center);
    return { ...taxiway, centers: [center] };
  });
  return first.reverse().flatMap(({ ref, length, candidates, closedCenters, centers }) => {
    for (const { center, canRepeat } of candidates) {
      if (!canRepeat || centers.some((other) => distance(center, other) < REPEAT_PX)) continue;
      if (isOnRunway(ref, center) || !isFree(grid, boxOf(ref, center))) continue;
      place(ref, center);
      centers.push(center);
    }
    return centers.map((center, index) => ({
      key: `${ref}-${index}`,
      ref,
      length: length * scale,
      isOnClosed: index === 0 && closedCenters.length > 0,
      position: toLatLng(center),
    }));
  });
}

/** The letters of closed taxiways take their room first, then the longest taxiways. */
export function labelsWithRoom(labels: TaxiwayLabel[], scale: number): TaxiwayLabel[] {
  const placed: TaxiwayLabel[] = [];
  for (const label of [...labels].sort(
    (a, b) => Number(b.isOnClosed ?? false) - Number(a.isOnClosed ?? false) || b.length - a.length,
  )) {
    const shrink = Math.cos((label.position[0] * Math.PI) / 180);
    const hasRoom = placed.every(({ ref, position }) => {
      const across = (Math.abs(label.position[1] - position[1]) * shrink * METERS_PER_DEGREE) / scale;
      const down = (Math.abs(label.position[0] - position[0]) * METERS_PER_DEGREE) / scale;
      return across > halfWidth(ref) + halfWidth(label.ref) || down > 2 * HALF_HEIGHT_PX;
    });
    if (hasRoom) placed.push(label);
  }
  return placed;
}
