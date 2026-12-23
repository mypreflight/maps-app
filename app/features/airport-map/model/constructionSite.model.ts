import type { LatLngTuple } from "leaflet";
import type { ConstructionType } from "~/features/ground-detail/model/groundDetail.model";

export type ConstructionSite = {
  id: string;
  kind: ConstructionType;
  path: LatLngTuple[];
};
