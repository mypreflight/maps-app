import type { AirportWeatherReport } from "~/features/airport/model/airport.model";
import { atisAgeHours } from "~/features/airport/model/calculation/atis.calculation";
import { useNow } from "~/shared/hooks/useNow";
import { MINUTE_MS } from "~/shared/lib/time";

const HOURS_A_DAY = 24;

type Props = {
  report: AirportWeatherReport;
};

/** For an ATIS too old to colour the map. */
export function AtisAge({ report }: Props) {
  const hours = atisAgeHours(report, useNow(MINUTE_MS));
  const days = Math.floor(hours / HOURS_A_DAY);

  return (
    <span className="font-medium text-amber-700 dark:text-amber-400">
      {" · "}
      {days === 0 ? `${hours} hours old` : `${days} ${days === 1 ? "day" : "days"} old`}
    </span>
  );
}
