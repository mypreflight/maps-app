import type { Airport, AirportMarker } from "~/features/airport/model/airport.model";
import type { AirportRecords } from "~/features/airport-map/model/airportMap.model";
import type { Gate } from "~/features/gate";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import type { Terminal } from "~/features/terminal";
import { fetchPublic } from "~/shared/api/fetchPublic";

export class AirportService {
  async fetchMarkers(): Promise<AirportMarker[]> {
    return fetchPublic<AirportMarker[]>("/airport/marker");
  }

  async fetchById(airportId: string): Promise<Airport> {
    return fetchPublic<Airport>(`/airport/${airportId}`);
  }

  async fetchRecords(airportId: string): Promise<AirportRecords> {
    const [runways, terminals, parkingPositions, gates] = await Promise.all([
      fetchPublic<Runway[]>(`/airport/${airportId}/runway`),
      fetchPublic<Terminal[]>(`/airport/${airportId}/terminal`),
      fetchPublic<ParkingPosition[]>(`/airport/${airportId}/parking-position`),
      fetchPublic<Gate[]>(`/airport/${airportId}/gate`),
    ]);
    return { runways, terminals, parkingPositions, gates };
  }
}
