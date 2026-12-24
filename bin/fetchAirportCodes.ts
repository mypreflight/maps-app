import { loadEnv } from "vite";
import type { AirportMarker } from "../app/features/airport/model/airport.model";

const ATTEMPTS = 4;

/** A build without airports would take every airport's page off the site, so it fails instead. */
export async function fetchAirportCodes(): Promise<string[]> {
  const host = loadEnv("production", process.cwd()).VITE_FLIGHT_TRACKER_API_HOST;
  let failure = "";
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const response = await fetch(`${host}/api/v1/airport/marker`);
      const airports: AirportMarker[] = response.ok ? await response.json() : [];
      if (airports.length > 0) return airports.flatMap(({ icaoCode, iataCode }) => [icaoCode, iataCode]).filter(Boolean);
      failure = response.ok ? "holds no airports" : `answered ${response.status}`;
    } catch (error) {
      failure = `failed: ${String(error)}`;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
  }
  throw new Error(`${host} ${failure}`);
}
