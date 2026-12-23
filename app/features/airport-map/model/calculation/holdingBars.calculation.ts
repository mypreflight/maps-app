import { type PlanePoint, planeAt } from "~/features/airport-map/model/calculation/plane.calculation";
import type { HoldingPoint } from "~/features/airport-map/model/taxiway.model";

export const FULL_REACH_M = 14;

const SHORTEST_REACH_M = 3;
const CLEAR_GAP_M = 2.5;
const NEARBY_M = 32;
const HALF_DEPTH_M = 3;

type Reach = {
  left: number;
  right: number;
};

type Bar = Reach & {
  center: PlanePoint;
  along: PlanePoint;
};

type Spot = {
  across: number;
  at: PlanePoint;
};

function spotsOf({ center: [x, y], along: [east, north], left, right }: Bar): Spot[] {
  return Array.from({ length: left + right + 1 }, (_, index) => index - left).flatMap((across) =>
    [-HALF_DEPTH_M, 0, HALF_DEPTH_M].map((depth) => ({
      across,
      at: [x + north * across + east * depth, y - east * across + north * depth] as PlanePoint,
    })),
  );
}

function shorten(bar: Bar, across: number) {
  const side = across > 0 ? "right" : "left";
  if (bar[side] > SHORTEST_REACH_M) bar[side] -= 1;
}

function isShort({ left, right }: Bar): boolean {
  return Math.min(left, right) <= SHORTEST_REACH_M;
}

function separate(first: Bar, second: Bar) {
  while (true) {
    let nearest = Number.POSITIVE_INFINITY;
    let [firstAcross, secondAcross] = [0, 0];
    for (const from of spotsOf(first)) {
      for (const to of spotsOf(second)) {
        const gap = Math.hypot(from.at[0] - to.at[0], from.at[1] - to.at[1]);
        if (gap < nearest) [nearest, firstAcross, secondAcross] = [gap, from.across, to.across];
      }
    }
    if (nearest >= CLEAR_GAP_M) return;
    shorten(first, firstAcross);
    shorten(second, secondAcross);
    if (isShort(first) || isShort(second)) return;
  }
}

export function withBarReach(points: Omit<HoldingPoint, keyof Reach>[]): HoldingPoint[] {
  if (points.length === 0) return [];
  const { toPoint } = planeAt(points[0].position);
  const bars = points.map(({ position, bearing }): Bar => {
    const heading = (bearing * Math.PI) / 180;
    return {
      center: toPoint(position),
      along: [Math.sin(heading), Math.cos(heading)],
      left: FULL_REACH_M,
      right: FULL_REACH_M,
    };
  });
  const stops = bars.filter((_, index) => points[index].kind !== "intermediate");
  stops.forEach((first, index) => {
    for (const second of stops.slice(index + 1)) {
      const apart = Math.hypot(first.center[0] - second.center[0], first.center[1] - second.center[1]);
      if (apart <= NEARBY_M) separate(first, second);
    }
  });
  return points.map((point, index) => ({ ...point, left: bars[index].left, right: bars[index].right }));
}
