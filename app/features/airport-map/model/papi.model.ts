import type { LatLngTuple } from "leaflet";

export type Papi = {
  id: string;
  designator: string;
  position: LatLngTuple;
  outward: number;
};
