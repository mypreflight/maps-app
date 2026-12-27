import type { LatLngTuple } from "leaflet";
import type { HoldingPointType } from "~/features/ground-detail/model/groundDetail.model";

export type TaxiwayColor = "yellow" | "blue" | "orange" | "green" | "red";

export type Taxiway = {
  id: string;
  ref: string | null;
  color: TaxiwayColor;
  maxWingspan: number | null;
  oneWay: boolean;
  path: LatLngTuple[];
};

export type Pavement = {
  id: string;
  rings: LatLngTuple[][];
};

export type HoldingPoint = {
  id: string;
  kind: HoldingPointType;
  ref: string | null;
  position: LatLngTuple;
  bearing: number;
  left: number;
  right: number;
};

export type RunwayStrip = {
  designators: string[];
  from: LatLngTuple;
  to: LatLngTuple;
  width: number;
};
