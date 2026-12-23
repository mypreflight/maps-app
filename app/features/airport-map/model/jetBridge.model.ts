import type { LatLngTuple } from "leaflet";

export type JetBridge = {
  id: string;
  movable: boolean;
  path: LatLngTuple[];
};
