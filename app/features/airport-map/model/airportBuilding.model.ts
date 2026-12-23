import type { LatLngTuple } from "leaflet";
import type { BuildingType } from "~/features/ground-detail/model/groundDetail.model";

export type AirportBuilding = {
  id: string;
  kind: BuildingType;
  path: LatLngTuple[];
};

export type ControlTower = {
  id: string;
  position: LatLngTuple;
};
