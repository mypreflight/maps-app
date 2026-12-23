import type { LatLngTuple } from "leaflet";

export type Stopway = {
  id: string;
  width: number;
  path: [LatLngTuple, LatLngTuple];
};
