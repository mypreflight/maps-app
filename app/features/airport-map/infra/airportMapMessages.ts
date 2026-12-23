import type { AirportMap, AirportRecords } from "~/features/airport-map/model/airportMap.model";
import type { GroundDetail } from "~/features/ground-detail/model/groundDetail.model";

export type AirportMapRequest = {
  id: number;
  ground: GroundDetail;
  records: AirportRecords;
};

export type AirportMapAnswer = { id: number; map: AirportMap } | { id: number; error: string };
