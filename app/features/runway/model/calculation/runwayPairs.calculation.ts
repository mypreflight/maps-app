import { DEFAULT_RUNWAY_WIDTH_M, type Runway } from "~/features/runway/model/runway.model";
import type { RunwayLine, RunwayPair, RunwayRibbon } from "~/features/runway/model/runwayPairs.model";
import { initialBearing, pointAtDistance } from "~/shared/lib/greatCircle";
import { padZero } from "~/shared/lib/time";

export function reciprocalDesignator(designator: string): string {
  const numMatch = designator.match(/^(\d+)/);
  if (!numMatch) return designator;
  const num = Number.parseInt(numMatch[1], 10);
  const suffix = designator.match(/[LCR]$/)?.[0] ?? "";
  const recipNum = num <= 18 ? num + 18 : num - 18;
  const recipSuffix = suffix === "L" ? "R" : suffix === "R" ? "L" : suffix;
  return `${padZero(recipNum)}${recipSuffix}`;
}

function pairKey(designator: string): string {
  const reciprocal = reciprocalDesignator(designator);
  const dNum = Number.parseInt(designator, 10);
  const rNum = Number.parseInt(reciprocal, 10);
  return dNum <= rNum ? `${designator}|${reciprocal}` : `${reciprocal}|${designator}`;
}

function designatorOrder(d: string): number {
  return Number.parseInt(d, 10);
}

export function groupRunwaysByPair(runways: Runway[]): RunwayPair[] {
  const groups = new Map<string, Runway[]>();
  for (const runway of runways) {
    const key = pairKey(runway.designator);
    const existing = groups.get(key) ?? [];
    existing.push(runway);
    groups.set(key, existing);
  }
  return Array.from(groups.entries())
    .map(([key, ends]) => ({
      key,
      ends: ends.sort((a, b) => designatorOrder(a.designator) - designatorOrder(b.designator)),
    }))
    .sort((a, b) => designatorOrder(a.ends[0].designator) - designatorOrder(b.ends[0].designator));
}

export function runwayBearing(runway: Runway): number {
  return runway.trueHeading ?? runway.magneticHeading;
}

export function drawnRunwayWidth(ends: Pick<Runway, "width">[]): number {
  return ends.find(({ width }) => width !== null)?.width ?? DEFAULT_RUNWAY_WIDTH_M;
}

export function computeRunwayRibbons(runways: Runway[]): RunwayRibbon[] {
  const pairs = groupRunwaysByPair(runways);
  return pairs.map((pair) => {
    let start: [number, number];
    let end: [number, number];

    if (pair.ends.length === 2) {
      start = [pair.ends[0].coordinates.latitude, pair.ends[0].coordinates.longitude];
      end = [pair.ends[1].coordinates.latitude, pair.ends[1].coordinates.longitude];
    } else {
      const only = pair.ends[0];
      start = [only.coordinates.latitude, only.coordinates.longitude];
      end = pointAtDistance(start, runwayBearing(only), only.length);
    }

    const bearing = initialBearing(start[0], start[1], end[0], end[1]);
    const width = drawnRunwayWidth(pair.ends);
    const half = width / 2;
    const polygon: [number, number][] = [
      pointAtDistance(start, bearing + 90, half),
      pointAtDistance(end, bearing + 90, half),
      pointAtDistance(end, bearing - 90, half),
      pointAtDistance(start, bearing - 90, half),
    ];

    return { key: pair.key, polygon, centerline: [start, end], width, ends: pair.ends };
  });
}

export function computeRunwayLines(runways: Runway[]): RunwayLine[] {
  const pairs = groupRunwaysByPair(runways);
  return pairs.flatMap((pair) => {
    if (pair.ends.length === 2) {
      const positions: [number, number][] = pair.ends.map((end) => [
        end.coordinates.latitude,
        end.coordinates.longitude,
      ]);
      return [{ key: pair.key, positions, ends: pair.ends }];
    }
    const end = pair.ends[0];
    const otherEnd = pointAtDistance(
      [end.coordinates.latitude, end.coordinates.longitude],
      runwayBearing(end),
      end.length,
    );
    const positions: [number, number][] = [[end.coordinates.latitude, end.coordinates.longitude], otherEnd];
    return [{ key: pair.key, positions, ends: pair.ends }];
  });
}

export function ribbonOutline(ribbon: RunwayRibbon, margin: number): [number, number][] {
  const [start, end] = ribbon.centerline;
  const bearing = initialBearing(start[0], start[1], end[0], end[1]);
  const half = ribbon.width / 2 + margin;
  const before = pointAtDistance(start, bearing + 180, margin);
  const beyond = pointAtDistance(end, bearing, margin);

  return [
    pointAtDistance(before, bearing + 90, half),
    pointAtDistance(beyond, bearing + 90, half),
    pointAtDistance(beyond, bearing - 90, half),
    pointAtDistance(before, bearing - 90, half),
  ];
}
