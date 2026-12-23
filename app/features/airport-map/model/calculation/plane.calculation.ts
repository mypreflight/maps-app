import type { LatLngTuple } from "leaflet";

export type PlanePoint = [x: number, y: number];

export type Plane = {
  toPoint: (position: LatLngTuple) => PlanePoint;
  toPosition: (point: PlanePoint) => LatLngTuple;
};

const METERS_PER_DEGREE = 111_195;

export function planeAt([latitude, longitude]: LatLngTuple): Plane {
  const eastward = METERS_PER_DEGREE * Math.cos((latitude * Math.PI) / 180);
  return {
    toPoint: ([lat, lng]) => [(lng - longitude) * eastward, (lat - latitude) * METERS_PER_DEGREE],
    toPosition: ([x, y]) => [latitude + y / METERS_PER_DEGREE, longitude + x / eastward],
  };
}

export function distanceToSegment([x, y]: PlanePoint, from: PlanePoint, to: PlanePoint): number {
  const [east, north] = [to[0] - from[0], to[1] - from[1]];
  const share = ((x - from[0]) * east + (y - from[1]) * north) / (east * east + north * north || 1);
  const along = Math.max(0, Math.min(1, share));
  return Math.hypot(x - from[0] - east * along, y - from[1] - north * along);
}
