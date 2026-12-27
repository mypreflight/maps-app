import type { IconType } from "react-icons";
import { LuArrowUp, LuCloud, LuCloudRain, LuEye, LuGauge, LuSun, LuThermometer } from "react-icons/lu";
import { ReadingKind, type WeatherReading } from "~/features/airport/model/weatherReading.model";

const ICONS: Record<ReadingKind, IconType> = {
  [ReadingKind.Wind]: LuArrowUp,
  [ReadingKind.Visibility]: LuEye,
  [ReadingKind.Clouds]: LuCloud,
  [ReadingKind.Weather]: LuCloudRain,
  [ReadingKind.Temperature]: LuThermometer,
  [ReadingKind.Altimeter]: LuGauge,
};

type Props = {
  reading: WeatherReading;
};

function ReadingIcon({ reading }: Props) {
  const Icon = reading.kind === ReadingKind.Weather && reading.value === "None reported" ? LuSun : ICONS[reading.kind];
  const rotation =
    reading.kind === ReadingKind.Wind && reading.direction !== null ? (reading.direction + 180) % 360 : 0;

  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-gray-200 text-gray-600 dark:border-gray-700 dark:text-gray-300">
      <Icon
        aria-hidden
        className="size-4"
        style={rotation === 0 ? undefined : { transform: `rotate(${rotation}deg)` }}
      />
    </span>
  );
}

export function WeatherReadingTile({ reading }: Props) {
  return (
    <li className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-700 dark:bg-gray-900">
      <ReadingIcon reading={reading} />
      <span className="flex min-w-0 flex-col">
        <span className="text-base font-semibold text-gray-900 dark:text-white">
          <span className={reading.kind === ReadingKind.Weather ? undefined : "font-mono font-bold"}>
            {reading.value}
          </span>
          {reading.unit !== null && (
            <span className="ms-0.5 font-mono text-xs font-medium text-gray-500 dark:text-gray-400">
              {reading.unit}
            </span>
          )}
        </span>
        <span className="text-[0.8125rem] leading-snug text-gray-600 dark:text-gray-400">{reading.caption}</span>
      </span>
    </li>
  );
}
