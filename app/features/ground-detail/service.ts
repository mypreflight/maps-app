import type { GroundDetail } from "~/features/ground-detail/model/groundDetail.model";
import { fetchPublic } from "~/shared/api/fetchPublic";

export class PublicGroundDetailService {
  async fetchMap(airportId: string): Promise<GroundDetail> {
    return fetchPublic<GroundDetail>(`/airport/${airportId}/ground-map`);
  }
}
