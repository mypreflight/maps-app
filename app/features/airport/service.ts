import type { Airport, AirportMarker, AirportWeatherReport } from "~/features/airport/model/airport.model";
import type { AirportClosures } from "~/features/airport/model/closure.model";
import type { AirportRecords } from "~/features/airport-map/model/airportMap.model";
import type { Gate } from "~/features/gate";
import type { Notam } from "~/features/notam/model/notam.model";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import type { Terminal } from "~/features/terminal";
import { fetchPublic } from "~/shared/api/fetchPublic";
import { fetchSignedIn } from "~/shared/api/fetchSignedIn";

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

  /** The reports of every source. Which one shows first is the user's own choice, made in the app. */
  async fetchWeather(airportId: string): Promise<AirportWeatherReport[]> {
    const response = await fetchSignedIn(`/airport/${airportId}/weather?source=all`);
    return (await response.json()) as AirportWeatherReport[];
  }

  async fetchNotams(airportId: string): Promise<Notam[]> {
    const response = await fetchSignedIn(`/airport/${airportId}/notam`);
    return (await response.json()) as Notam[];
  }

  async fetchClosures(airportId: string): Promise<AirportClosures> {
    const response = await fetchSignedIn(`/airport/${airportId}/closure`);
    return (await response.json()) as AirportClosures;
  }
}
