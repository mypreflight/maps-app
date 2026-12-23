import type { Point, Ring, Segment } from "~/features/runway/model/runwayMarkings.model";
import type { RunwayRibbon } from "~/features/runway/model/runwayPairs.model";

function lengthOf({ centerline: [start, end] }: RunwayRibbon): number {
  const narrowing = Math.cos((start[0] * Math.PI) / 180);
  return Math.hypot(end[0] - start[0], (end[1] - start[1]) * narrowing);
}

function contains(polygon: Ring, [latitude, longitude]: Point): boolean {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const [y1, x1] = polygon[index];
    const [y2, x2] = polygon[previous];
    if (y1 > latitude !== y2 > latitude && longitude < ((x2 - x1) * (latitude - y1)) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

function crossingShares([from, to]: Segment, polygon: Ring): number[] {
  const [rise, run] = [to[0] - from[0], to[1] - from[1]];
  return polygon.flatMap((start, index) => {
    const end = polygon[(index + 1) % polygon.length];
    const [edgeRise, edgeRun] = [end[0] - start[0], end[1] - start[1]];
    const determinant = rise * edgeRun - run * edgeRise;
    if (determinant === 0) return [];
    const [up, along] = [start[0] - from[0], start[1] - from[1]];
    const share = (up * edgeRun - along * edgeRise) / determinant;
    const edgeShare = (up * run - along * rise) / determinant;
    return share > 0 && share < 1 && edgeShare >= 0 && edgeShare <= 1 ? [share] : [];
  });
}

export function runwaysPaintedOver(ribbon: RunwayRibbon, ribbons: RunwayRibbon[]): Ring[] {
  const length = lengthOf(ribbon);
  return ribbons
    .filter((other) => {
      const difference = lengthOf(other) - length;
      return other.key !== ribbon.key && (difference > 0 || (difference === 0 && other.key < ribbon.key));
    })
    .map(({ polygon }) => polygon);
}

export function segmentsOutside(segment: Segment, polygons: Ring[]): Segment[] {
  const [from, to] = segment;
  const at = (share: number): Point => [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
  const stops = [0, ...polygons.flatMap((polygon) => crossingShares(segment, polygon)), 1].sort((a, b) => a - b);
  return stops.slice(1).flatMap((end, index): Segment[] => {
    const start = stops[index];
    const middle = at((start + end) / 2);
    return polygons.some((polygon) => contains(polygon, middle)) ? [] : [[at(start), at(end)]];
  });
}

export function ringsOutside(rings: Ring[], polygons: Ring[]): Ring[] {
  return rings.filter((ring) => !ring.some((point) => polygons.some((polygon) => contains(polygon, point))));
}
