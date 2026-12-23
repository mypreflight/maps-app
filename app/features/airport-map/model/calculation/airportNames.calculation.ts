import type { LatLngTuple } from "leaflet";
import type { AirportBuilding } from "~/features/airport-map/model/airportBuilding.model";
import type { Apron } from "~/features/airport-map/model/apron.model";
import { placeApronName } from "~/features/airport-map/model/calculation/apronNamePlace.calculation";
import { centerOf } from "~/features/airport-map/model/calculation/areaCenter.calculation";
import type { TaxiwayLabel } from "~/features/airport-map/model/calculation/taxiwayLabels.calculation";
import type { Taxiway } from "~/features/airport-map/model/taxiway.model";
import type { BuildingType } from "~/features/ground-detail/model/groundDetail.model";

const KIND_NAMES: Record<BuildingType, string | null> = {
  hangar: null,
  cargo: null,
  "fire-station": "Fire station",
  terminal: null,
  other: null,
};

export type AreaName = TaxiwayLabel & {
  clearance: number;
};

export function apronNames(aprons: Apron[], taxiways: Taxiway[], buildings: LatLngTuple[][]): AreaName[] {
  return aprons.flatMap(({ id, ref, path }) =>
    ref === null
      ? []
      : [
          {
            key: id,
            ref: ref.toUpperCase(),
            length: path.length,
            ...placeApronName(ref, path, taxiways, buildings),
          },
        ],
  );
}

export function buildingNames(buildings: AirportBuilding[]): AreaName[] {
  return buildings.flatMap(({ id, kind, path }) => {
    const label = KIND_NAMES[kind];
    return label === null
      ? []
      : [
          {
            key: id,
            ref: label,
            length: path.length,
            position: centerOf(path),
            clearance: Number.POSITIVE_INFINITY,
          },
        ];
  });
}
