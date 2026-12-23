import { prepareAirportMap } from "~/features/airport-map/infra/prepareAirportMap";
import type { AirportMap, AirportRecords } from "~/features/airport-map/model/airportMap.model";
import { hasTaxiways } from "~/features/airport-map/model/mapper/airportMap.mapper";
import { type GroundDetail, NO_GROUND_DETAIL } from "~/features/ground-detail/model/groundDetail.model";
import { PublicGroundDetailService } from "~/features/ground-detail/service";

function withoutGroundDetail(error: unknown): GroundDetail {
  console.error("Cannot fetch the airport ground detail", error);
  return NO_GROUND_DETAIL;
}

export async function loadAirportMap(
  airportId: string,
  records: Promise<AirportRecords>,
  needsTaxiways = false,
): Promise<AirportMap | null> {
  const [ground, loaded] = await Promise.all([
    new PublicGroundDetailService().fetchMap(airportId).catch(withoutGroundDetail),
    records,
  ]);
  return !needsTaxiways || hasTaxiways(ground) ? prepareAirportMap(ground, loaded) : null;
}
