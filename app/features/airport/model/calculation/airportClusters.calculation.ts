import type { AirportMarker } from "~/features/airport/model/airport.model";

const CLUSTER_RADIUS = 36;

export type PlacedAirport = {
  airport: AirportMarker;
  x: number;
  y: number;
};

export type AirportCluster = {
  airports: AirportMarker[];
  x: number;
  y: number;
};

function areClose(a: PlacedAirport, b: PlacedAirport): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) < CLUSTER_RADIUS;
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Airports that would overlap become one circle, the most crowded place first. */
export function clusterAirports(placed: PlacedAirport[]): AirportCluster[] {
  const crowding = new Map(placed.map((point) => [point, placed.filter((other) => areClose(point, other)).length]));
  let left = placed.toSorted((a, b) => (crowding.get(b) ?? 0) - (crowding.get(a) ?? 0));
  const clusters: AirportCluster[] = [];

  while (left.length > 0) {
    const [first] = left;
    const together = left.filter((point) => areClose(first, point));
    left = left.filter((point) => !areClose(first, point));
    clusters.push({
      airports: together.map(({ airport }) => airport),
      x: average(together.map(({ x }) => x)),
      y: average(together.map(({ y }) => y)),
    });
  }

  return clusters;
}
