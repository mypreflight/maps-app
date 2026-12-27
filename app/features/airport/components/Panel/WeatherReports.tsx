import { AirportWeatherNow } from "~/features/airport/components/Briefing/AirportWeatherNow";
import type { AirportWeather } from "~/features/airport/hooks/useAirportReports";

type Props = {
  weather: AirportWeather;
};

/** The Weather tab of someone signed in, as the app shows it. */
export function WeatherReports({ weather }: Props) {
  return (
    <div className="px-4 pt-3 pb-4.5 md:px-4.5">
      <AirportWeatherNow weather={weather} />
    </div>
  );
}
