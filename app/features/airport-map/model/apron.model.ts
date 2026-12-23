import type { LatLngTuple } from "leaflet";

export type Apron = {
  id: string;
  ref: string | null;
  path: LatLngTuple[];
};
