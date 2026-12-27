import type { RunwaysInUse } from "~/features/airport/model/atis.model";
import type { Point } from "~/features/runway/model/runwayMarkings.model";
import type { RunwayRibbon } from "~/features/runway/model/runwayPairs.model";
import { initialBearing, pointAtDistance } from "~/shared/lib/greatCircle";

const REACH_M = 5 * 1852;
/** Up close a chevron keeps the size it has at this many metres a pixel, so it grows with the runway. */
const FINEST_SCALE_M = 3;
const DEPTH_PX = 6;
const HALF_WIDTH_PX = 6.5;
const STEP_PX = 15;
/** How far each of two rows stands off the centreline at an end that has both landings and takeoffs. */
const ASIDE_PX = 11;

type Row = {
  /** The pavement's end the row starts at. */
  from: Point;
  outward: number;
  pointsAt: "runway" | "sky";
  isShared: boolean;
};

/** Landings come in at the runway's own end, takeoffs leave over the opposite one. */
function rowsOf({ centerline, ends }: RunwayRibbon, { arrival, departure }: RunwaysInUse): Row[] {
  return [0, 1].flatMap((index) => {
    const [from, opposite] = [centerline[index], centerline[1 - index]];
    const outward = initialBearing(opposite[0], opposite[1], from[0], from[1]);
    const [own, other] = [ends[index], ends[1 - index]];
    const hasLandings = own !== undefined && arrival.includes(own.id);
    const hasTakeoffs = other !== undefined && departure.includes(other.id);
    const isShared = hasLandings && hasTakeoffs;
    const rows: Row[] = [];
    if (hasLandings) rows.push({ from, outward, pointsAt: "runway", isShared });
    if (hasTakeoffs) rows.push({ from, outward, pointsAt: "sky", isShared });
    return rows;
  });
}

/** How many metres one pixel of a chevron's size is on the ground. */
export function chevronScale(metresPerPx: number): number {
  return Math.max(FINEST_SCALE_M, metresPerPx);
}

function chevron(tip: Point, course: number, scale: number): Point[] {
  const back = pointAtDistance(tip, course + 180, DEPTH_PX * scale);
  const wing = (side: number) => pointAtDistance(back, course + side, HALF_WIDTH_PX * scale);
  return [wing(-90), tip, wing(90)];
}

/** A straight row of chevrons to 5 NM beyond the end, the first one `gap` metres from the pavement. */
function chevronsOf({ from, outward, pointsAt, isShared }: Row, scale: number, gap: number): Point[][] {
  const depth = DEPTH_PX * scale;
  const room = REACH_M - gap - depth;
  if (room < 0) return [];
  const steps = Math.max(1, Math.round(room / (STEP_PX * scale)));
  const course = pointsAt === "runway" ? outward + 180 : outward;
  const start = pointAtDistance(from, course + 90, isShared ? ASIDE_PX * scale : 0);
  return Array.from({ length: steps + 1 }, (_, index) => {
    const near = gap + (index * room) / steps;
    return chevron(pointAtDistance(start, outward, pointsAt === "runway" ? near : near + depth), course, scale);
  });
}

export function trafficArrows(
  ribbon: RunwayRibbon,
  runwaysInUse: RunwaysInUse,
  metresPerPx: number,
  gap: number,
): Point[][] {
  return rowsOf(ribbon, runwaysInUse).flatMap((row) => chevronsOf(row, chevronScale(metresPerPx), gap));
}
