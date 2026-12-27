import type { AirportWeatherReport } from "~/features/airport/model/airport.model";
import { allAtisInformationTypes } from "~/features/airport/model/calculation/airport.calculation";
import { HOUR_MS } from "~/shared/lib/time";

const SHOWN_FOR_MS = 4 * HOUR_MS;

/** The weather without any ATIS more than 4 hours old, which this site shows nowhere. A METAR or TAF stays, with its age. */
export function withoutOldAtis(reports: AirportWeatherReport[], now: Date): AirportWeatherReport[] {
  return reports.filter(({ informationType, publishedAt, lastFetched }) => {
    const age = now.getTime() - new Date(publishedAt ?? lastFetched).getTime();
    return !allAtisInformationTypes().includes(informationType) || age <= SHOWN_FOR_MS;
  });
}
