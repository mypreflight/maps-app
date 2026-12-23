import type { LatLngTuple } from "leaflet";
import type { NavaidType } from "~/features/ground-detail/model/groundDetail.model";

export type Navaid = {
  id: string;
  kind: NavaidType;
  code: string | null;
  frequency: string | null;
  runway: string | null;
  bearing: number | null;
  position: LatLngTuple;
};
