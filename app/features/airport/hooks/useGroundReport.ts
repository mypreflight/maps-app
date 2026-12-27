import { useMemo } from "react";
import { useAuth } from "~/app-state/useAuth";
import type { AirportDrawing } from "~/features/airport/hooks/useAirportDrawing";
import {
  type AirportReports,
  type AirportWeather,
  useAirportReports,
} from "~/features/airport/hooks/useAirportReports";
import { type AtisChoice, useAtisChoice } from "~/features/airport/hooks/useAtisChoice";
import {
  countNotamClosures,
  withoutClosedRunways,
  withoutNotamClosures,
} from "~/features/airport/model/calculation/groundClosures.calculation";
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
  /** Null while the NOTAMs could not be read. */
  notamClosureCount: number | null;
  ground: GroundReport;
};

const NO_RUNWAYS: Runway[] = [];

/**
 * The open airport's weather, NOTAMs and closures, and what the map makes of them. Null for a visitor, who has none.
 * Without the NOTAMs' closures, what the ATIS closes stays.
 */
export function useGroundReport(
  airportId: string | null,
  drawing: AirportDrawing | null,
  showsNotamClosures: boolean,
): SignedInReports | null {
  const { user } = useAuth();
  const now = useNow(MINUTE_MS);
  const read = useAirportReports(user === null ? null : airportId);
  const weather: AirportWeather =
    read.weather.status === "ready"
      ? { status: "ready", reports: withoutOldAtis(read.weather.reports, now) }
      : read.weather;
  const reports = { ...read, weather };
  const atis = useAtisChoice(reports.weather, null);
  const reported = toReportedClosures(atis.current, reports.closures);
  const closures = showsNotamClosures ? reported : withoutNotamClosures(reported);
  const closed = useClosedGround(drawing?.chart ?? null, drawing?.records.runways ?? NO_RUNWAYS, closures.closures);
  const inUse = JSON.stringify({
    arrival: atis.current.flatMap(({ arrivalRunways }) => arrivalRunways),
    departure: atis.current.flatMap(({ departureRunways }) => departureRunways),
  });
  const closedRunwayIds = useClosedGround(null, drawing?.records.runways ?? NO_RUNWAYS, reported.closures).runwayIds;
  const runwaysInUse = useMemo(() => {
    const said = JSON.parse(inUse);

    return showsNotamClosures ? said : withoutClosedRunways(said, closedRunwayIds);
  }, [inUse, closedRunwayIds, showsNotamClosures]);

  return user === null
    ? null
    : {
        reports,
        atis,
        closures,
        notamClosureCount: reported.isMissingNotams ? null : countNotamClosures(reported),
        ground: { closed, closures: closures.closures, runwaysInUse, hasAtis: atis.current.length > 0 },
      };
}
