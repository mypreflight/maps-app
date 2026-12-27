import {
  distanceToSegment,
  type PlanePoint,
  planeAt,
} from "~/features/airport-map/model/calculation/plane.calculation";
import type { Pavement, RunwayStrip, Taxiway } from "~/features/airport-map/model/taxiway.model";

export const TAXIWAY_WIDTH_M = 23;
export const CONNECTOR_WIDTH_M = 15;

const CORNER_RADIUS_M = 18;
const CELL_M = 1.5;
const TILE_CELLS = 160;
const MARGIN_CELLS = Math.ceil(CORNER_RADIUS_M / CELL_M) + 2;
const GRID_CELLS = TILE_CELLS + 2 * MARGIN_CELLS + 1;
const TILE_M = TILE_CELLS * CELL_M;
const MARGIN_M = MARGIN_CELLS * CELL_M;
const LONGEST_PIECE_M = 45;
const FAR_M = 1000;
const EDGE_TOLERANCE_M = 0.12;
const OFFSET_TOLERANCE_M = 0.03;
const SMALLEST_AREA_M2 = 2;
const TOUCHES_TAXIWAY_M = 1.5;

type Strip = {
  from: PlanePoint;
  to: PlanePoint;
  half: number;
};

type Tile = {
  column: number;
  row: number;
  taxiways: Strip[];
};

type TileKey = Pick<Tile, "column" | "row">;

type Corner = {
  x: number;
  y: number;
};

function piecesOf(from: PlanePoint, to: PlanePoint): PlanePoint[] {
  const count = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / LONGEST_PIECE_M));
  return Array.from({ length: count + 1 }, (_, index) => [
    from[0] + ((to[0] - from[0]) * index) / count,
    from[1] + ((to[1] - from[1]) * index) / count,
  ]);
}

function stripsAlong(points: PlanePoint[], half: number): Strip[] {
  return points.slice(1).flatMap((to, index) => {
    const pieces = piecesOf(points[index], to);
    return pieces.slice(1).map((end, piece) => ({ from: pieces[piece], to: end, half }));
  });
}

function keyOf({ column, row }: TileKey): string {
  return `${column},${row}`;
}

function tilesCovering(taxiways: Strip[]): Tile[] {
  const tiles = new Map<string, Tile>();
  const reach = MARGIN_M + CORNER_RADIUS_M + TAXIWAY_WIDTH_M / 2;
  for (const strip of taxiways) {
    const [left, right] = [Math.min(strip.from[0], strip.to[0]), Math.max(strip.from[0], strip.to[0])];
    const [bottom, top] = [Math.min(strip.from[1], strip.to[1]), Math.max(strip.from[1], strip.to[1])];
    for (let column = Math.floor((left - reach) / TILE_M); column <= Math.floor((right + reach) / TILE_M); column++) {
      for (let row = Math.floor((bottom - reach) / TILE_M); row <= Math.floor((top + reach) / TILE_M); row++) {
        const key = keyOf({ column, row });
        const tile = tiles.get(key) ?? { column, row, taxiways: [] };
        tile.taxiways.push(strip);
        tiles.set(key, tile);
      }
    }
  }
  return [...tiles.values()];
}

function stamp(grid: Float32Array, { x, y }: Corner, { from, to, half }: Strip, reach: number, only?: Float32Array) {
  const spread = reach + half;
  const cell = (value: number, origin: number) => (value - origin) / CELL_M;
  const first = Math.max(0, Math.floor(cell(Math.min(from[0], to[0]) - spread, x)));
  const last = Math.min(GRID_CELLS - 1, Math.ceil(cell(Math.max(from[0], to[0]) + spread, x)));
  const low = Math.max(0, Math.floor(cell(Math.min(from[1], to[1]) - spread, y)));
  const high = Math.min(GRID_CELLS - 1, Math.ceil(cell(Math.max(from[1], to[1]) + spread, y)));
  const [east, north] = [to[0] - from[0], to[1] - from[1]];
  const squared = east * east + north * north || 1;
  for (let row = low; row <= high; row++) {
    const up = y + row * CELL_M - from[1];
    for (let column = first; column <= last; column++) {
      const index = row * GRID_CELLS + column;
      if (only !== undefined && (only[index] <= 0 || only[index] >= CORNER_RADIUS_M)) continue;
      const across = x + column * CELL_M - from[0];
      const share = Math.max(0, Math.min(1, (across * east + up * north) / squared));
      const [dx, dy] = [across - east * share, up - north * share];
      const distance = Math.sqrt(dx * dx + dy * dy) - half;
      if (distance < grid[index]) grid[index] = distance;
    }
  }
}

function distanceToBox(beyond: number, beside: number): number {
  if (beyond <= 0) return Math.max(beyond, beside);
  return beside <= 0 ? beyond : Math.sqrt(beyond * beyond + beside * beside);
}

function distanceToRunway([x, y]: PlanePoint, { from, to, half }: Strip): number {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [east, north] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const along = (x - from[0]) * east + (y - from[1]) * north;
  const beyond = Math.max(-along, along - length);
  const beside = Math.abs((y - from[1]) * east - (x - from[0]) * north) - half;
  return distanceToBox(beyond, beside);
}

function runwayGrid({ x, y }: Corner, runways: Strip[]): Float32Array {
  const grid = new Float32Array(GRID_CELLS * GRID_CELLS).fill(FAR_M);
  const size = GRID_CELLS * CELL_M;
  const middle: PlanePoint = [x + size / 2, y + size / 2];
  for (const runway of runways.filter((each) => distanceToRunway(middle, each) < size)) {
    const { from, to, half } = runway;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [east, north] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    for (let row = 0; row < GRID_CELLS; row++) {
      const up = y + row * CELL_M - from[1];
      for (let column = 0; column < GRID_CELLS; column++) {
        const right = x + column * CELL_M - from[0];
        const along = right * east + up * north;
        const distance = distanceToBox(Math.max(-along, along - length), Math.abs(up * east - right * north) - half);
        const index = row * GRID_CELLS + column;
        if (distance < grid[index]) grid[index] = distance;
      }
    }
  }
  return grid;
}

function outlinesOf(grid: Float32Array, level: number, { x, y }: Corner): PlanePoint[][] {
  const next = new Map<number, number[]>();
  const link = (from: number, to: number) => {
    const others = next.get(from);
    if (others === undefined) next.set(from, [to]);
    else others.push(to);
  };
  const connect = (from: number, to: number) => {
    link(from, to);
    link(to, from);
  };
  for (let row = 0; row < GRID_CELLS - 1; row++) {
    for (let column = 0; column < GRID_CELLS - 1; column++) {
      const index = row * GRID_CELLS + column;
      const [a, b] = [grid[index] < level, grid[index + 1] < level];
      const [d, c] = [grid[index + GRID_CELLS] < level, grid[index + GRID_CELLS + 1] < level];
      if (a === b && b === c && c === d) continue;
      const crossed: number[] = [];
      if (a !== b) crossed.push(index * 2);
      if (b !== c) crossed.push((index + 1) * 2 + 1);
      if (c !== d) crossed.push((index + GRID_CELLS) * 2);
      if (d !== a) crossed.push(index * 2 + 1);
      if (crossed.length === 2) connect(crossed[0], crossed[1]);
      else {
        connect(crossed[0], crossed[a ? 3 : 1]);
        connect(crossed[2], crossed[a ? 1 : 3]);
      }
    }
  }
  const pointOn = (edge: number): PlanePoint => {
    const index = edge >> 1;
    const isUpward = (edge & 1) === 1;
    const [start, end] = [grid[index], grid[index + (isUpward ? GRID_CELLS : 1)]];
    const share = (level - start) / (end - start);
    const [column, row] = [index % GRID_CELLS, Math.floor(index / GRID_CELLS)];
    return [x + (column + (isUpward ? 0 : share)) * CELL_M, y + (row + (isUpward ? share : 0)) * CELL_M];
  };
  const seen = new Set<number>();
  const lines: PlanePoint[][] = [];
  const starts = [...next.keys()].sort(
    (first, second) => (next.get(first) ?? []).length - (next.get(second) ?? []).length,
  );
  for (const start of starts) {
    if (seen.has(start)) continue;
    const line: PlanePoint[] = [];
    let current: number | undefined = start;
    while (current !== undefined) {
      seen.add(current);
      line.push(pointOn(current));
      current = next.get(current)?.find((edge) => !seen.has(edge));
    }
    lines.push(line);
  }
  return lines;
}

function simplified(points: PlanePoint[], tolerance: number): PlanePoint[] {
  let [farthest, at] = [0, 0];
  for (let index = 1; index < points.length - 1; index++) {
    const offset = distanceToSegment(points[index], points[0], points[points.length - 1]);
    if (offset > farthest) [farthest, at] = [offset, index];
  }
  if (farthest <= tolerance) return [points[0], points[points.length - 1]];
  return [...simplified(points.slice(0, at + 1), tolerance).slice(0, -1), ...simplified(points.slice(at), tolerance)];
}

function areaOf(ring: PlanePoint[]): number {
  return Math.abs(
    ring.reduce((sum, [x, y], index) => {
      const [nextX, nextY] = ring[(index + 1) % ring.length];
      return sum + x * nextY - nextX * y;
    }, 0) / 2,
  );
}

function simplifiedRing(ring: PlanePoint[]): PlanePoint[] {
  const half = ring.length >> 1;
  return [
    ...simplified(ring.slice(0, half + 1), EDGE_TOLERANCE_M).slice(0, -1),
    ...simplified([...ring.slice(half), ring[0]], EDGE_TOLERANCE_M).slice(0, -1),
  ];
}

function cornerOf({ column, row }: Tile): Corner {
  return { x: column * TILE_M - MARGIN_M, y: row * TILE_M - MARGIN_M };
}

function distancesTo(strips: Strip[], corner: Corner): Float32Array {
  const grid = new Float32Array(GRID_CELLS * GRID_CELLS).fill(FAR_M);
  for (const strip of strips) stamp(grid, corner, strip, CORNER_RADIUS_M + 2 * CELL_M);
  return grid;
}

function pavementGrid(tile: Tile, runways: Strip[]): Float32Array {
  const corner = cornerOf(tile);
  const taxiways = distancesTo(tile.taxiways, corner);
  const runway = runwayGrid(corner, runways);
  const strips = taxiways.map((distance, index) => Math.min(distance, runway[index]));
  const offset = new Float32Array(GRID_CELLS * GRID_CELLS).fill(FAR_M);
  for (const line of outlinesOf(strips, CORNER_RADIUS_M, corner)) {
    const points = simplified(line, OFFSET_TOLERANCE_M);
    for (const strip of stripsAlong(points, 0)) stamp(offset, corner, strip, CORNER_RADIUS_M + CELL_M, strips);
  }
  const isOutside = (cell: number) => cell < MARGIN_CELLS - 1 || cell > GRID_CELLS - MARGIN_CELLS;
  return strips.map((distance, index) => {
    if (isOutside(index % GRID_CELLS) || isOutside(Math.floor(index / GRID_CELLS))) return FAR_M;
    const rounded = distance > 0 && distance < CORNER_RADIUS_M ? CORNER_RADIUS_M - offset[index] : distance;
    return Math.max(rounded, -runway[index]);
  });
}

function pavementIn(tile: Tile, runways: Strip[]): PlanePoint[][] {
  const isByTaxiway = (ring: PlanePoint[]) =>
    ring.some((point) =>
      tile.taxiways.some(({ from, to, half }) => distanceToSegment(point, from, to) - half < TOUCHES_TAXIWAY_M),
    );
  return outlinesOf(pavementGrid(tile, runways), 0, cornerOf(tile))
    .filter((ring) => ring.length > 3 && areaOf(ring) > SMALLEST_AREA_M2 && isByTaxiway(ring))
    .map(simplifiedRing);
}

function halfWidthOf({ ref }: Taxiway): number {
  return (ref === null ? CONNECTOR_WIDTH_M : TAXIWAY_WIDTH_M) / 2;
}

type Line = {
  points: PlanePoint[];
  half: number;
  taxiway: Taxiway;
};

type FlatEnd = {
  at: PlanePoint;
  outward: PlanePoint;
};

const STEP_M = 1.5;
const JOINS_M = 1;
const STRAIGHT_TOLERANCE_M = 0.01;
const BESIDE_AN_EDGE_M = 5;

function stepped(points: PlanePoint[]): PlanePoint[] {
  return [
    points[0],
    ...points.slice(1).flatMap((to, index) => {
      const from = points[index];
      const count = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / STEP_M));
      return Array.from({ length: count }, (_, part): PlanePoint => {
        const share = (part + 1) / count;
        return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
      });
    }),
  ];
}

function runsOutside(line: Line, runways: Strip[]): Line[] {
  const runs: PlanePoint[][] = [[]];
  for (const point of line.points) {
    if (runways.every((runway) => distanceToRunway(point, runway) > 0)) runs[runs.length - 1].push(point);
    else if (runs[runs.length - 1].length > 0) runs.push([]);
  }
  return runs
    .filter((run) => run.length > 1)
    .map((points) => ({ ...line, points: simplified(points, STRAIGHT_TOLERANCE_M) }));
}

function isOn(point: PlanePoint, { points, half }: Line): boolean {
  return points.slice(1).some((to, index) => distanceToSegment(point, points[index], to) < half);
}

/** An open taxiway that only ends on a closed one stops at its edge, so it takes nothing from it. */
function withoutEndsOn(line: Line, closed: Line[]): Line {
  const points = stepped(line.points);
  const isClear = (point: PlanePoint) => !closed.some((other) => isOn(point, other));
  const first = points.findIndex(isClear);
  return {
    ...line,
    points:
      first === -1 ? [] : simplified(points.slice(first, points.findLastIndex(isClear) + 1), STRAIGHT_TOLERANCE_M),
  };
}

function lengthOf(points: PlanePoint[]): number {
  return points
    .slice(1)
    .reduce((sum, to, index) => sum + Math.hypot(to[0] - points[index][0], to[1] - points[index][1]), 0);
}

function stripsByTile(strips: Strip[]): Map<string, Strip[]> {
  return new Map(tilesCovering(strips).map((tile) => [keyOf(tile), tile.taxiways]));
}

function flatEndsOf(closed: Line[], runways: Strip[]): FlatEnd[] {
  return closed.flatMap((line) =>
    [line.points, [...line.points].reverse()].flatMap((points): FlatEnd[] => {
      const [at, before] = [points[0], points[1]];
      const meetsRunway = runways.some((runway) => distanceToRunway(at, runway) < 2 * STEP_M);
      const continues = closed.some((other) => other !== line && isOn(at, { ...other, half: JOINS_M }));
      if (meetsRunway || continues) return [];
      const length = Math.hypot(at[0] - before[0], at[1] - before[1]) || 1;
      return [{ at, outward: [(at[0] - before[0]) / length, (at[1] - before[1]) / length] }];
    }),
  );
}

function pastEnd([x, y]: PlanePoint, ends: FlatEnd[]): number {
  return ends.reduce((farthest, { at, outward }) => {
    const [east, north] = [x - at[0], y - at[1]];
    if (Math.hypot(east, north) > CORNER_RADIUS_M + TAXIWAY_WIDTH_M / 2) return farthest;
    return Math.max(farthest, east * outward[0] + north * outward[1]);
  }, -FAR_M);
}

/**
 * The part of the pavement that belongs to closed taxiways: their own width with their share of each rounded corner,
 * cut square where the closure ends and giving way to an open taxiway that passes through.
 */
export function closedPavement(closed: Taxiway[], open: Taxiway[], runways: RunwayStrip[]): Pavement[] {
  if (closed.length === 0) return [];
  const { toPoint, toPosition } = planeAt(closed[0].path[0]);
  const runwayStrips = runways.map(({ from, to, width }) => ({
    from: toPoint(from),
    to: toPoint(to),
    half: width / 2,
  }));
  const lineOf = (taxiway: Taxiway): Line => ({
    points: stepped(taxiway.path.map(toPoint)),
    half: halfWidthOf(taxiway),
    taxiway,
  });
  const stripsOf = (lines: Line[]) => lines.flatMap(({ points, half }) => stripsAlong(points, half));
  const pathStrips = (taxiway: Taxiway) => stripsAlong(taxiway.path.map(toPoint), halfWidthOf(taxiway));
  const closedLines = closed.map(lineOf).flatMap((line) => runsOutside(line, runwayStrips));
  const closedIn = stripsByTile(stripsOf(closedLines));
  const isNearClosed = (tile: TileKey) => closedIn.has(keyOf(tile));
  const openNear = open.filter((taxiway) => tilesCovering(pathStrips(taxiway)).some(isNearClosed));
  const openLines = openNear
    .map(lineOf)
    .flatMap((line) => runsOutside(line, runwayStrips))
    .map((line) => withoutEndsOn(line, closedLines))
    .filter(({ points }) => lengthOf(points) > TAXIWAY_WIDTH_M);
  const openIn = stripsByTile(stripsOf(openLines));
  const letteredIn = stripsByTile(stripsOf(openLines.filter(({ taxiway }) => taxiway.ref !== null)));
  const ends = flatEndsOf(closedLines, runwayStrips);
  return tilesCovering([...closed, ...openNear].flatMap(pathStrips))
    .filter(isNearClosed)
    .map((tile) => {
      const corner = cornerOf(tile);
      const toClosed = distancesTo(closedIn.get(keyOf(tile)) ?? [], corner);
      const toOpen = distancesTo(openIn.get(keyOf(tile)) ?? [], corner);
      const toLettered = distancesTo(letteredIn.get(keyOf(tile)) ?? [], corner);
      const grid = pavementGrid(tile, runwayStrips).map((pavement, index) => {
        const own = Math.max(toClosed[index] - Math.max(0, toOpen[index]), toClosed[index] - CORNER_RADIUS_M);
        const inside = Math.max(pavement, own, -toLettered[index]);
        if (inside > BESIDE_AN_EDGE_M) return inside;
        const point: PlanePoint = [
          corner.x + (index % GRID_CELLS) * CELL_M,
          corner.y + Math.floor(index / GRID_CELLS) * CELL_M,
        ];
        return Math.max(inside, pastEnd(point, ends));
      });
      return {
        id: keyOf(tile),
        rings: outlinesOf(grid, 0, corner)
          .filter((ring) => ring.length > 3 && areaOf(ring) > SMALLEST_AREA_M2)
          .map((ring) => simplifiedRing(ring).map(toPosition)),
      };
    })
    .filter(({ rings }) => rings.length > 0);
}

export function taxiwayPavement(taxiways: Taxiway[], runways: RunwayStrip[]): Pavement[] {
  if (taxiways.length === 0) return [];
  const { toPoint, toPosition } = planeAt(taxiways[0].path[0]);
  const strips = taxiways.flatMap((taxiway) => stripsAlong(taxiway.path.map(toPoint), halfWidthOf(taxiway)));
  const runwayStrips = runways.map(({ from, to, width }) => ({
    from: toPoint(from),
    to: toPoint(to),
    half: width / 2,
  }));
  return tilesCovering(strips)
    .map((tile) => ({
      id: `${tile.column},${tile.row}`,
      rings: pavementIn(tile, runwayStrips).map((ring) => ring.map(toPosition)),
    }))
    .filter(({ rings }) => rings.length > 0);
}
