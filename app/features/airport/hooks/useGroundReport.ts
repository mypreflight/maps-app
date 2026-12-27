import { useMemo } from "react";
import { useAuth } from "~/app-state/useAuth";
import type { AirportDrawing } from "~/features/airport/hooks/useAirportDrawing";
import {
  type AirportReports,
  type AirportWeather,
  useAirportReports,
} from "~/features/airport/hooks/useAirportReports";
import { type AtisChoice, useAtisChoice } from "~/features/airport/hooks/useAtisChoice";
import { withoutOldAtis } from "~/features/airport/model/calculation/recentAtis.calculation";
import type { ReportedClosures } from "~/features/airport/model/closure.model";
import type { GroundReport } from "~/features/airport/model/groundReport.model";
import { toReportedClosures } from "~/features/airport/model/mapper/reportedClosures.mapper";
import { useClosedGround } from "~/features/airport-map/hooks/useClosedGround";
import type { Runway } from "~/features/runway";
import { useNow } from "~/shared/hooks/useNow";
import { MINUTE_MS } from "~/shared/lib/time";

export type SignedInReports = {
  reports: AirportReports;
  atis: AtisChoice;
  closures: ReportedClosures;
  ground: GroundReport;
};

const NO_RUNWAYS: Runway[] = [];

/** The open airport's weather, NOTAMs and closures, and what the map makes of them. Null for a visitor, who has none. */
export function useGroundReport(airportId: string | null, drawing: AirportDrawing | null): SignedInReports | null {
  const { user } = useAuth();
  const now = useNow(MINUTE_MS);
  const read = useAirportReports(user === null ? null : airportId);
  const weather: AirportWeather =
    read.weather.status === "ready"
      ? { status: "ready", reports: withoutOldAtis(read.weather.reports, now) }
      : read.weather;
  const reports = { ...read, weather };
  const atis = useAtisChoice(reports.weather, null);
  const closures = toReportedClosures(atis.current, reports.closures);
  const closed = useClosedGround(drawing?.chart ?? null, drawing?.records.runways ?? NO_RUNWAYS, closures.closures);
  const inUse = JSON.stringify({
    arrival: atis.current.flatMap(({ arrivalRunways }) => arrivalRunways),
    departure: atis.current.flatMap(({ departureRunways }) => departureRunways),
  });
  const runwaysInUse = useMemo(() => JSON.parse(inUse), [inUse]);

  return user === null
    ? null
    : {
        reports,
        atis,
        closures,
        ground: { closed, closures: closures.closures, runwaysInUse, hasAtis: atis.current.length > 0 },
      };
}
