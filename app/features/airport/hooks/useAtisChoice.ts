import { useState } from "react";
import { useAuth } from "~/app-state/useAuth";
import type { AirportWeather } from "~/features/airport/hooks/useAirportReports";
import type { AirportWeatherReport, AtisSource } from "~/features/airport/model/airport.model";
import type { AtisEnd } from "~/features/airport/model/atis.model";
import {
  atisReports,
  atisSources,
  isCurrentAtis,
  preferredAtisSource,
} from "~/features/airport/model/calculation/atis.calculation";
import { resolveAtisSource } from "~/features/airport/model/mapper/airport.mapper";
import { useNow } from "~/shared/hooks/useNow";
import { MINUTE_MS } from "~/shared/lib/time";

export type AtisChoice = {
  sources: AtisSource[];
  source: AtisSource | null;
  select: (source: AtisSource) => void;
  /** The chosen source's ATIS, however old. */
  reports: AirportWeatherReport[];
  /** Those recent enough to say which runways are in use and what is closed. */
  current: AirportWeatherReport[];
};

export function useAtisChoice(
  weather: AirportWeather,
  end: AtisEnd | null,
  initial: AtisSource | null = null,
): AtisChoice {
  const { user } = useAuth();
  const now = useNow(MINUTE_MS);
  const [chosen, setChosen] = useState<AtisSource | null>(initial);
  const all = weather.status === "ready" ? weather.reports : [];
  const sources = atisSources(all, end);
  const source =
    chosen !== null && sources.includes(chosen)
      ? chosen
      : preferredAtisSource(sources, resolveAtisSource(user?.defaultAtisSource));

  const reports = source === null ? [] : atisReports(all, source, end);

  return {
    sources,
    source,
    select: setChosen,
    reports,
    current: reports.filter((report) => isCurrentAtis(report, now)),
  };
}
