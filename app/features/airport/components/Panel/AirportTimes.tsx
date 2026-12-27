import type { IconType } from "react-icons";
import { LuClock, LuMoon, LuSun, LuSunrise, LuSunset } from "react-icons/lu";
import { Fact } from "~/features/airport/components/Panel/Fact";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { sunDay } from "~/features/airport/model/calculation/sunDay.calculation";
import type { SunDay } from "~/features/airport/model/sun.model";
import { MINUTE_MS } from "~/shared/lib/time";
import { formatClock, formatUtcOffset, utcOffsetMs } from "~/shared/lib/timezone";

type TimeProps = {
  icon: IconType;
  title: string;
  value: string;
};

function Time({ icon: Icon, title, value }: TimeProps) {
  return (
    <Fact icon={<Icon aria-hidden className="size-4.5" />} title={title}>
      <p className="whitespace-nowrap tabular-nums">{value}</p>
    </Fact>
  );
}

type SunProps = {
  day: SunDay;
  timezone: string;
};

function SunTimes({ day: { sunriseAt, sunsetAt, isUpAtNoon }, timezone }: SunProps) {
  if (sunriseAt === null && sunsetAt === null) {
    return isUpAtNoon ? (
      <Time icon={LuSun} title="Sun" value="Up all day" />
    ) : (
      <Time icon={LuMoon} title="Sun" value="Down all day" />
    );
  }

  const clock = (at: number | null) => (at === null ? "None today" : formatClock(at + MINUTE_MS / 2, timezone));
  return (
    <>
      <Time icon={LuSunrise} title="Sunrise" value={clock(sunriseAt)} />
      <Time icon={LuSunset} title="Sunset" value={clock(sunsetAt)} />
    </>
  );
}

function readTimes(airport: AirportMarker, now: number) {
  try {
    return { day: sunDay(now, airport), offset: utcOffsetMs(now, airport.timezone) };
  } catch {
    return null;
  }
}

type Props = {
  airport: AirportMarker;
  now: number;
};

/** The time at the airport and today's sun. Nothing in a browser too old to know the airport's time zone. */
export function AirportTimes({ airport, now }: Props) {
  const times = readTimes(airport, now);
  if (times === null) return null;

  return (
    <div className="flex flex-wrap justify-between gap-4">
      <Time
        icon={LuClock}
        title="Local time"
        value={`${formatClock(now, airport.timezone)} · ${formatUtcOffset(times.offset)}`}
      />
      <SunTimes day={times.day} timezone={airport.timezone} />
    </div>
  );
}
