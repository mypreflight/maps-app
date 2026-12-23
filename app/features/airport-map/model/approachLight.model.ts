import type { LatLngTuple } from "leaflet";

export type ApproachLight = {
  id: string;
  position: LatLngTuple;
  color: "white" | "red";
};
