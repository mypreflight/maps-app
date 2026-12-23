import type { LatLngTuple } from "leaflet";
import type { JetBridge } from "~/features/airport-map/model/jetBridge.model";

const METERS_PER_DEGREE = 111_195;
const CAB_LENGTH_M = 4.5;

export type JetBridgeShapes = {
  outlines: LatLngTuple[][];
  walkways: LatLngTuple[][];
  arms: LatLngTuple[][];
  cabs: LatLngTuple[][];
};

function isOutline({ path }: JetBridge): boolean {
  const last = path[path.length - 1];
  return path.length > 3 && path[0][0] === last[0] && path[0][1] === last[1];
}

function metersBetween(from: LatLngTuple, to: LatLngTuple): number {
  const east = (to[1] - from[1]) * Math.cos((from[0] * Math.PI) / 180);
  return Math.hypot(east, to[0] - from[0]) * METERS_PER_DEGREE;
}

function metersToSegment(point: LatLngTuple, from: LatLngTuple, to: LatLngTuple): number {
  const narrowing = Math.cos((point[0] * Math.PI) / 180);
  const east = (to[1] - from[1]) * narrowing;
  const north = to[0] - from[0];
  const squared = east * east + north * north;
  if (squared === 0) return metersBetween(point, from);
  const along = ((point[1] - from[1]) * narrowing * east + (point[0] - from[0]) * north) / squared;
  const share = Math.max(0, Math.min(1, along));
  return metersBetween(point, [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]);
}

function metersToPaths(point: LatLngTuple, paths: LatLngTuple[][]): number {
  return Math.min(
    ...paths.flatMap((path) => path.slice(1).map((to, index) => metersToSegment(point, path[index], to))),
  );
}

function cabOf(arm: LatLngTuple[], fixed: LatLngTuple[][]): LatLngTuple[] {
  const startsFree = metersToPaths(arm[0], fixed) > metersToPaths(arm[arm.length - 1], fixed);
  const [end, before] = startsFree ? [arm[0], arm[1]] : [arm[arm.length - 1], arm[arm.length - 2]];
  const share = Math.min(1, CAB_LENGTH_M / metersBetween(end, before));
  return [end, [end[0] + (before[0] - end[0]) * share, end[1] + (before[1] - end[1]) * share]];
}

export function jetBridgeShapes(bridges: JetBridge[]): JetBridgeShapes {
  const outlines = bridges.filter(isOutline).map(({ path }) => path);
  const lines = bridges.filter((bridge) => !isOutline(bridge));
  const walkways = lines.filter(({ movable }) => !movable).map(({ path }) => path);
  const arms = lines.filter(({ movable }) => movable).map(({ path }) => path);
  const fixed = [...outlines, ...walkways];
  return { outlines, walkways, arms, cabs: fixed.length === 0 ? [] : arms.map((arm) => cabOf(arm, fixed)) };
}
