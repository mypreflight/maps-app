import type { LatLngTuple } from "leaflet";

export type StandLine = {
  id: string;
  ref: string | null;
  path: LatLngTuple[];
  parkingEnd: LatLngTuple | null;
};
