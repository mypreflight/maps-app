import type { LatLngTuple } from "leaflet";

export type DeicingPad = {
  id: string;
  name: string;
  path: LatLngTuple[];
  center: LatLngTuple;
};
