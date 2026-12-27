import { useCallback } from "react";
import { useAuth } from "~/app-state/useAuth";
import type { AirportWeatherReport } from "~/features/airport/model/airport.model";
import type { AirportClosures } from "~/features/airport/model/closure.model";
import { AirportService } from "~/features/airport/service";
import { SessionEndedError } from "~/features/auth/model/auth.model";
import type { Notam } from "~/features/notam/model/notam.model";
import { useRefreshed } from "~/shared/hooks/useRefreshed";
import { MINUTE_MS } from "~/shared/lib/time";
import type { Refreshed } from "~/shared/models/refreshed";

export type AirportWeather =
  { status: "loading" } | { status: "failed" } | { status: "ready"; reports: AirportWeatherReport[] };

export type AirportNotams = { status: "loading" } | { status: "ready"; notams: Notam[] | null };

export type AirportReports = {
  weather: AirportWeather;
  notams: AirportNotams;
  closures: Refreshed<AirportClosures>;
};

const NOTAMS_EVERY_MS = 10 * MINUTE_MS;

const service = new AirportService();

/**
 * Reads for one airport, or for none: then nothing is asked and it stays loading. A session that ended meanwhile signs
 * the page out, so the map never keeps what was closed when it did.
 */
function useReport<T>(
  airportId: string | null,
  fetchReport: (airportId: string) => Promise<T>,
  everyMs: number,
): Refreshed<T> {
  const { endSession } = useAuth();
  const read = useCallback(async () => {
    if (airportId === null) return new Promise<T>(() => undefined);
    try {
      return await fetchReport(airportId);
    } catch (error) {
      if (error instanceof SessionEndedError) endSession();
      throw error;
    }
  }, [airportId, fetchReport, endSession]);

  return useRefreshed(read, everyMs);
}

/** What is reported about an airport now, for someone signed in. Many NOTAMs close only for some hours, so it is asked again. */
export function useAirportReports(airportId: string | null): AirportReports {
  const weather = useReport(airportId, service.fetchWeather, MINUTE_MS);
  const closures = useReport(airportId, service.fetchClosures, MINUTE_MS);
  const notams = useReport(airportId, service.fetchNotams, NOTAMS_EVERY_MS);

  return {
    weather: weather.status === "ready" ? { status: "ready", reports: weather.value } : weather,
    closures,
    notams:
      notams.status === "loading"
        ? notams
        : { status: "ready", notams: notams.status === "ready" ? notams.value : null },
  };
}
