import { AirportAtisNow, type AskedAtis } from "~/features/airport/components/Briefing/AirportAtisNow";
import { AirportWeatherNow } from "~/features/airport/components/Briefing/AirportWeatherNow";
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

/** The Weather tab of someone signed in, as the app shows it. */
export function WeatherReports({ reports: { weather, closures }, atis, runways, asked }: Props) {
  return (
    <div className="flex flex-col gap-5 px-4 pt-3 pb-4.5 md:px-4.5">
      <AirportWeatherNow weather={weather} />
      <AirportAtisNow
        weather={weather}
        choice={atis}
        runways={runways}
        ownRunway={null}
        notams={closures}
        asked={asked}
      />
    </div>
  );
}
