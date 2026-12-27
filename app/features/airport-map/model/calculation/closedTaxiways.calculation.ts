import { closureName } from "~/features/airport/model/mapper/closureName.mapper";
import {
  distanceToSegment,
  type Plane,
  type PlanePoint,
  planeAt,
} from "~/features/airport-map/model/calculation/plane.calculation";
import type { RunwayStrip, Taxiway } from "~/features/airport-map/model/taxiway.model";

export type SplitTaxiways = {
  closed: Taxiway[];
  open: Taxiway[];
};

export type Ground = {
  taxiways: Taxiway[];
  runways: RunwayStrip[];
};

export type Stretch = {
  taxiway: string;
  from: string;
  to: string;
};

export type ClosedStretches = SplitTaxiways & {
  placed: Stretch[];
};

type Node = {
  piece: number;
  index: number;
  point: PlanePoint;
};

type Step = {
  to: number;
  meters: number;
};

const STEP_M = 3;
const REACHES_M = 150;
const MEETS_M = 25;
const JOINS_M = 2.5;
const LONGEST_GAP_M = 120;
const GAP_COST = 4;
const LONGEST_BRANCH_M = 200;

function stepped(points: PlanePoint[]): PlanePoint[] {
  return [
    points[0],
    ...points.slice(1).flatMap((to, index) => {
      const from = points[index];
      const count = Math.max(1, Math.ceil(metersBetween(from, to) / STEP_M));
      return Array.from({ length: count }, (_, part): PlanePoint => {
        const share = (part + 1) / count;
        return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
      });
    }),
  ];
}

function metersBetween([ax, ay]: PlanePoint, [bx, by]: PlanePoint): number {
  return Math.hypot(bx - ax, by - ay);
}

function metersToPath(point: PlanePoint, path: PlanePoint[]): number {
  return path
    .slice(1)
    .reduce((least, to, index) => Math.min(least, distanceToSegment(point, path[index], to)), Number.POSITIVE_INFINITY);
}

/** The places where the taxiway meets the named taxiway or runway, or the one nearest to it; none when it is far away. */
function meetingPlaces(pieces: PlanePoint[][], name: string, ground: Ground, { toPoint }: Plane): number[] {
  const named = [
    ...ground.taxiways.filter(({ ref }) => ref === name).map(({ path }) => path.map(toPoint)),
    ...ground.runways
      .filter(({ designators }) => designators.some((designator) => closureName(designator) === name))
      .map(({ from, to }) => [toPoint(from), toPoint(to)]),
  ];
  if (named.length === 0) return [];
  const distances = pieces.map((points) =>
    points.map((point) => Math.min(...named.map((path) => metersToPath(point, path)))),
  );
  const all = distances.flat();
  const nearest = Math.min(...all);
  if (nearest > REACHES_M) return [];
  if (nearest > MEETS_M) return [all.indexOf(nearest)];
  const isClosestAround = (own: number[], index: number) =>
    own[index] <= MEETS_M &&
    own[index] <= (own[index - 1] ?? own[index]) &&
    own[index] <= (own[index + 1] ?? own[index]);
  return distances
    .flatMap((own) => own.map((_, index) => isClosestAround(own, index)))
    .flatMap((is, at) => (is ? [at] : []));
}

function nodesOf(pieces: PlanePoint[][]): Node[] {
  return pieces.flatMap((points, piece) => points.map((point, index) => ({ piece, index, point })));
}

/** Along each piece, and from the end of one to another it touches, or to the nearest across a short gap. */
function stepsBetween(nodes: Node[], pieces: PlanePoint[][]): Step[][] {
  const steps: Step[][] = nodes.map(() => []);
  const link = (from: number, to: number, meters: number) => {
    steps[from].push({ to, meters });
    steps[to].push({ to: from, meters });
  };
  nodes.forEach((node, at) => {
    if (node.index > 0) link(at - 1, at, metersBetween(nodes[at - 1].point, node.point));
    if (node.index > 0 && node.index < pieces[node.piece].length - 1) return;
    const nearest = new Map<number, Step>();
    nodes.forEach((other, to) => {
      const meters = metersBetween(node.point, other.point);
      const known = nearest.get(other.piece);
      if (
        other.piece !== node.piece &&
        meters <= LONGEST_GAP_M &&
        meters < (known?.meters ?? Number.POSITIVE_INFINITY)
      ) {
        nearest.set(other.piece, { to, meters });
      }
    });
    for (const { to, meters } of nearest.values()) link(at, to, meters <= JOINS_M ? meters : meters * GAP_COST);
  });
  return steps;
}

function shortestWay(steps: Step[][], from: number[], to: number[]): number[] {
  const cost = steps.map(() => Number.POSITIVE_INFINITY);
  const before = steps.map((): number | null => null);
  const waiting = new Set(from);
  const goals = new Set(to);
  for (const start of from) cost[start] = 0;
  while (waiting.size > 0) {
    let at = -1;
    for (const candidate of waiting) if (at === -1 || cost[candidate] < cost[at]) at = candidate;
    waiting.delete(at);
    if (goals.has(at)) {
      const way: number[] = [];
      for (let step: number | null = at; step !== null; step = before[step]) way.push(step);
      return way;
    }
    for (const { to: next, meters } of steps[at]) {
      if (cost[at] + meters < cost[next]) {
        cost[next] = cost[at] + meters;
        before[next] = at;
        waiting.add(next);
      }
    }
  }
  return [];
}

function lengthOf(points: PlanePoint[]): number {
  return points.slice(1).reduce((sum, point, index) => sum + metersBetween(points[index], point), 0);
}

/** A short piece that leaves the closed stretch between its ends, such as the other curve onto a runway. */
function isBranch(points: PlanePoint[], way: Node[]): boolean {
  if (way.length === 0 || lengthOf(points) > LONGEST_BRANCH_M) return false;
  const inner = way.filter(({ point }) =>
    [way[0], way[way.length - 1]].every((end) => metersBetween(end.point, point) > MEETS_M),
  );
  return [points[0], points[points.length - 1]].some((end) =>
    inner.some(({ point }) => metersBetween(end, point) <= JOINS_M),
  );
}

function runsOf(isIn: boolean[], wanted: boolean): [number, number][] {
  const runs: [number, number][] = [];
  isIn.forEach((is, index) => {
    if (is !== wanted) return;
    const last = runs[runs.length - 1];
    if (last !== undefined && last[1] === index) last[1] = index + 1;
    else runs.push([index, index + 1]);
  });
  return runs;
}

function piecesOf(taxiways: Taxiway[], name: string): Taxiway[] {
  return taxiways.filter(({ ref, path }) => ref === name && path.length > 1);
}

function steppedPieces(own: Taxiway[], { toPoint }: Plane): PlanePoint[][] {
  return own.map(({ path }) => stepped(path.map(toPoint)));
}

/** Which steps of each piece the closed stretch covers, or null when the map can't tell where it begins or ends. */
function closedSteps({ taxiway, from, to }: Stretch, ground: Ground): boolean[][] | null {
  const own = piecesOf(ground.taxiways, taxiway);
  if (own.length === 0) return null;
  const plane = planeAt(own[0].path[0]);
  const pieces = steppedPieces(own, plane);
  const nodes = nodesOf(pieces);
  const starts = meetingPlaces(pieces, from, ground, plane);
  const ends = meetingPlaces(pieces, to, ground, plane);
  const way = shortestWay(stepsBetween(nodes, pieces), starts, ends).map((at) => nodes[at]);
  if (way.length < 2) return null;
  const isClosed = pieces.map((points) => points.slice(1).map(() => isBranch(points, way)));
  way.slice(1).forEach((node, index) => {
    const previous = way[index];
    if (previous.piece === node.piece && Math.abs(previous.index - node.index) === 1) {
      isClosed[node.piece][Math.min(previous.index, node.index)] = true;
    }
  });
  return isClosed.flat().includes(true) ? isClosed : null;
}

function cut(own: Taxiway[], isClosed: boolean[][]): SplitTaxiways {
  const plane = planeAt(own[0].path[0]);
  const pieces = steppedPieces(own, plane);
  const parts = (wanted: boolean) =>
    own.flatMap((piece, at) =>
      runsOf(isClosed[at], wanted).map(([first, last]) => ({
        ...piece,
        id: `${piece.id}#${wanted ? "closed" : "open"}-${first}`,
        path: pieces[at].slice(first, last + 1).map(plane.toPosition),
      })),
    );
  return { closed: parts(true), open: parts(false) };
}

/** The taxiway cut where its closed stretches begin and end; the stretches the map can't place are left out. */
export function closeStretches(name: string, stretches: Stretch[], ground: Ground): ClosedStretches {
  const own = piecesOf(ground.taxiways, name);
  const placed = stretches.flatMap((stretch) => {
    const steps = closedSteps(stretch, ground);
    return steps === null ? [] : [{ stretch, steps }];
  });
  if (placed.length === 0) return { closed: [], open: own, placed: [] };
  const isClosed = placed[0].steps.map((steps, piece) =>
    steps.map((_, index) => placed.some((each) => each.steps[piece][index])),
  );
  return { ...cut(own, isClosed), placed: placed.map(({ stretch }) => stretch) };
}
