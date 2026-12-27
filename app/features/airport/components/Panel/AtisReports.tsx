import { AirportAtisNow, type AskedAtis } from "~/features/airport/components/Briefing/AirportAtisNow";
import { WeatherNote } from "~/features/airport/components/Briefing/AirportWeatherNow";
import type { AirportReports } from "~/features/airport/hooks/useAirportReports";
import type { AtisChoice } from "~/features/airport/hooks/useAtisChoice";
import type { Runway } from "~/features/runway";

type Props = {
  reports: AirportReports;
  /** Held by the page, because the map colours what the same ATIS says. */
  atis: AtisChoice;
  runways: Runway[];
  asked: AskedAtis | null;
};

/** The ATIS tab of someone signed in, as the app shows it. */
export function AtisReports({ reports: { weather, closures }, atis, runways, asked }: Props) {
  return (
    <div className="px-4 pt-3 pb-4.5 md:px-4.5">
      {weather.status === "failed" ? (
        <WeatherNote>ATIS could not be loaded right now.</WeatherNote>
      ) : (
        <AirportAtisNow
          weather={weather}
          choice={atis}
          runways={runways}
          ownRunway={null}
          notams={closures}
          asked={asked}
        />
      )}
    </div>
  );
}
