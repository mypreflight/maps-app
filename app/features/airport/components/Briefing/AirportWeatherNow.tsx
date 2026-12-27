import React, { type ReactNode, useMemo, useState } from "react";
import { LuCloudOff, LuTriangleAlert } from "react-icons/lu";
import { useAuth } from "~/app-state/useAuth";
import { FlightCategoryBadge } from "~/features/airport/components/Briefing/FlightCategoryBadge";
import { TafTimelineBar } from "~/features/airport/components/Briefing/TafTimelineBar";
import { WeatherReadingTile } from "~/features/airport/components/Briefing/WeatherReadingTile";
import { WeatherSourceSwitch } from "~/features/airport/components/Library/WeatherSourceSwitch";
import type { AirportWeather } from "~/features/airport/hooks/useAirportReports";
import { translateWeatherSource } from "~/features/airport/i18n";
import {
  type AirportWeatherReport,
  WeatherInformationType,
  type WeatherSource,
} from "~/features/airport/model/airport.model";
import { resolveWeatherSource } from "~/features/airport/model/calculation/airport.calculation";
import { flightCategory, overlayConditions } from "~/features/airport/model/calculation/flightCategory.calculation";
import { tafTimeline } from "~/features/airport/model/calculation/tafTimeline.calculation";
import { decodeMetar, decodeTaf } from "~/features/airport/model/mapper/metar.mapper";
import { tafLines } from "~/features/airport/model/mapper/tafLines.mapper";
import {
  conditionsSummary,
  metarReadings,
  tafChangeLines,
} from "~/features/airport/model/mapper/weatherReading.mapper";
import { type DecodedMetar, type MetarTrend, TrendKind } from "~/features/airport/model/metar.model";
import { useNow } from "~/shared/hooks/useNow";
import { MINUTE_MS, padZero } from "~/shared/lib/time";
import { dateToZuluStamp } from "~/shared/ui/Date/zuluStamp";

type Props = {
  weather: AirportWeather;
};

function reportOf(
  reports: AirportWeatherReport[],
  source: WeatherSource,
  type: WeatherInformationType,
): AirportWeatherReport | null {
  return reports.find((report) => report.source === source && report.informationType === type) ?? null;
}

function issuedAt(report: AirportWeatherReport): Date {
  return new Date(report.publishedAt ?? report.lastFetched);
}

export function ageWords(moment: Date, now: Date): string {
  const minutes = Math.max(Math.round((now.getTime() - moment.getTime()) / MINUTE_MS), 0);

  if (minutes < 1) {
    return "just now";
  }
  if (minutes < 60) {
    return `${minutes} min ago`;
  }
  if (minutes < 48 * 60) {
    return `${Math.floor(minutes / 60)} h ${padZero(minutes % 60)} min ago`;
  }
  return `${Math.floor(minutes / (24 * 60))} days ago`;
}

type SectionHeaderProps = {
  title: string;
  badge?: ReactNode;
  aside?: ReactNode;
};

export function BriefingSectionHeader({ title, badge, aside }: SectionHeaderProps) {
  return (
    <header className="flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-1 @sm:flex-nowrap">
      <h3 className="flex shrink-0 items-center gap-2 whitespace-nowrap text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
        {title}
        {badge}
      </h3>
      {aside}
    </header>
  );
}

type WeatherNoteProps = {
  children: ReactNode;
};

export function WeatherNote({ children }: WeatherNoteProps) {
  return (
    <p className="flex items-start gap-2 rounded-xl border border-dashed border-gray-300 px-3 py-3 text-sm text-gray-600 dark:border-gray-700 dark:text-gray-400">
      <LuCloudOff aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

type PositionedLine = {
  line: string;
  start: number;
};

function positionedLines(lines: string[]): PositionedLine[] {
  const positioned: PositionedLine[] = [];
  let start = 0;

  for (const line of lines) {
    positioned.push({ line, start });
    start += line.length + 1;
  }

  return positioned;
}

type RawReportProps = {
  label: string;
  lines: string[];
  unread?: string[];
};

export function RawReport({ label, lines, unread = [] }: RawReportProps) {
  const unreadSet = new Set(unread);

  return (
    <figure className="min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 dark:border-gray-700 dark:bg-gray-800/50">
      <figcaption className="text-[0.6875rem] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
        {label}
      </figcaption>
      <p className="break-words font-mono text-sm leading-relaxed text-gray-900 dark:text-gray-100">
        {positionedLines(lines).map(({ line, start }) => (
          <span key={start} className={start === 0 ? "block" : "block ps-4"}>
            {[...line.matchAll(/\S+/g)].map((match) => (
              <React.Fragment key={match.index}>
                {match.index > 0 && " "}
                {unreadSet.has(match[0]) ? (
                  <mark className="rounded-sm bg-yellow-100 px-0.5 text-inherit dark:bg-yellow-500/20">{match[0]}</mark>
                ) : (
                  match[0]
                )}
              </React.Fragment>
            ))}
          </span>
        ))}
      </p>
      {unread.length > 0 && (
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Not read, shown as reported: <span className="font-mono">{unread.join(" ")}</span>
        </p>
      )}
    </figure>
  );
}

const TREND_WORDS: Record<TrendKind, string> = {
  [TrendKind.NoSignificantChange]: "No significant change expected",
  [TrendKind.Becoming]: "Becoming",
  [TrendKind.Temporary]: "Temporarily",
};

type TrendNoticeProps = {
  metar: DecodedMetar;
  trend: MetarTrend;
};

function TrendNotice({ metar, trend }: TrendNoticeProps) {
  if (trend.kind === TrendKind.NoSignificantChange) {
    return (
      <p className="text-xs text-gray-600 dark:text-gray-400">No significant change expected in the next 2 hours.</p>
    );
  }

  const category = flightCategory(overlayConditions(metar, trend.conditions));

  return (
    <p className="flex items-start gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-300">
      {category !== null && <FlightCategoryBadge category={category} className="mt-0.5" />}
      <span>
        <span className="font-semibold text-gray-900 dark:text-white">{TREND_WORDS[trend.kind]}</span>{" "}
        {conditionsSummary(trend.conditions)}
      </span>
    </p>
  );
}

type MetarSectionProps = {
  report: AirportWeatherReport;
  now: Date;
  source: WeatherSource;
  onSelectSource: (source: WeatherSource) => void;
};

function MetarSection({ report, now, source, onSelectSource }: MetarSectionProps) {
  const metar = useMemo(() => decodeMetar(report.content, new Date(report.lastFetched)), [report]);
  const category = flightCategory(metar);
  const observedAt = metar.observedAt ?? issuedAt(report);
  const unread = [...metar.unread, ...metar.trends.flatMap((trend) => trend.conditions.unread)];

  return (
    <section aria-label="Observation" className="flex min-w-0 flex-col gap-2">
      <BriefingSectionHeader
        title="Observation"
        badge={category === null ? undefined : <FlightCategoryBadge category={category} />}
        aside={<WeatherSourceSwitch selected={source} onSelect={onSelectSource} />}
      />
      <p className="text-xs text-gray-500 dark:text-gray-400">
        METAR observed{" "}
        <span className="font-mono text-gray-700 dark:text-gray-300">{dateToZuluStamp(observedAt, now)}</span>,{" "}
        {ageWords(observedAt, now)}
      </p>
      <ul aria-label="Readings" className="grid grid-cols-1 gap-2 @sm:grid-cols-2">
        {metarReadings(metar).map((reading) => (
          <WeatherReadingTile key={reading.kind} reading={reading} />
        ))}
      </ul>
      {metar.trends.map((trend) => (
        <TrendNotice key={`${trend.kind}-${conditionsSummary(trend.conditions)}`} metar={metar} trend={trend} />
      ))}
      <RawReport label="METAR" lines={[report.content]} unread={unread} />
    </section>
  );
}

type ForecastSectionProps = {
  report: AirportWeatherReport;
  now: Date;
};

function ForecastSection({ report, now }: ForecastSectionProps) {
  const taf = useMemo(() => decodeTaf(report.content, new Date(report.lastFetched)), [report]);
  const unread = taf === null ? [] : [...taf.base.unread, ...taf.changes.flatMap((change) => change.conditions.unread)];

  return (
    <section aria-label="Forecast" className="flex min-w-0 flex-col gap-2">
      <BriefingSectionHeader
        title="Forecast"
        aside={
          taf !== null && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              TAF issued{" "}
              <span className="font-mono text-gray-700 dark:text-gray-300">
                {dateToZuluStamp(taf.issuedAt ?? issuedAt(report), now)}
              </span>
              , valid to{" "}
              <span className="font-mono text-gray-700 dark:text-gray-300">{dateToZuluStamp(taf.validUntil, now)}</span>
            </span>
          )
        }
      />
      {taf !== null && (
        <>
          <TafTimelineBar timeline={tafTimeline(taf)} now={now} />
          <ul className="flex flex-col gap-1 text-sm text-gray-700 dark:text-gray-300">
            {tafChangeLines(taf).map((line) => (
              <li key={line.heading}>
                <span className="font-mono text-[0.8125rem] font-bold text-gray-900 dark:text-white">
                  {line.heading}
                </span>
                {line.summary !== "" && <> · {line.summary}</>}
              </li>
            ))}
          </ul>
        </>
      )}
      <RawReport label="TAF" lines={tafLines(report.content)} unread={unread} />
    </section>
  );
}

function WeatherSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex animate-pulse flex-col gap-2">
      <span className="sr-only">Loading weather</span>
      <span className="h-8 w-40 rounded bg-gray-100 dark:bg-gray-800" />
      <span className="grid grid-cols-2 gap-2">
        {[0, 1, 2, 3].map((index) => (
          <span key={index} className="h-16 rounded-xl bg-gray-100 dark:bg-gray-800" />
        ))}
      </span>
    </div>
  );
}

export function AirportWeatherNow({ weather }: Props) {
  const { user } = useAuth();
  const [source, setSource] = useState(resolveWeatherSource(user?.defaultWeatherSource));
  const now = useNow(MINUTE_MS);

  if (weather.status === "loading") {
    return <WeatherSkeleton />;
  }

  if (weather.status === "failed") {
    return (
      <p className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
        <LuTriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
        Weather could not be loaded right now.
      </p>
    );
  }

  const metar = reportOf(weather.reports, source, WeatherInformationType.Metar);
  const taf = reportOf(weather.reports, source, WeatherInformationType.Taf);

  return (
    <div className="@container flex min-w-0 flex-col gap-5">
      {metar === null ? (
        <section aria-label="Observation" className="flex flex-col gap-2">
          <BriefingSectionHeader
            title="Observation"
            aside={<WeatherSourceSwitch selected={source} onSelect={setSource} />}
          />
          <WeatherNote>No METAR from {translateWeatherSource(source)}.</WeatherNote>
        </section>
      ) : (
        <MetarSection report={metar} now={now} source={source} onSelectSource={setSource} />
      )}
      {taf === null ? (
        <section aria-label="Forecast" className="flex flex-col gap-2">
          <BriefingSectionHeader title="Forecast" />
          <WeatherNote>No TAF from {translateWeatherSource(source)}.</WeatherNote>
        </section>
      ) : (
        <ForecastSection report={taf} now={now} />
      )}
    </div>
  );
}
