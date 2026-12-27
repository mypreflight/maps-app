import { useId } from "react";
import { LuRadioTower } from "react-icons/lu";
import { useAuth } from "~/app-state/useAuth";
import { BriefingSectionHeader, RawReport } from "~/features/airport/components/Briefing/AirportWeatherNow";
import { SourceButton } from "~/features/airport/components/Panel/Source/SourceButton";
import { AtisAge } from "~/features/airport/components/Weather/AtisAge";
import type { AirportWeather } from "~/features/airport/hooks/useAirportReports";
import type { AtisChoice } from "~/features/airport/hooks/useAtisChoice";
import { translateWeatherInformationType, translateWeatherSource } from "~/features/airport/i18n";
import {
  type AirportWeatherReport,
  WeatherInformationType,
  type WeatherSource,
} from "~/features/airport/model/airport.model";
import type { AtisEnd } from "~/features/airport/model/atis.model";
import { resolveWeatherSource } from "~/features/airport/model/calculation/airport.calculation";
import { runwayClosers } from "~/features/airport/model/calculation/groundClosures.calculation";
import { windComponents } from "~/features/airport/model/calculation/wind.calculation";
import type { AirportClosures } from "~/features/airport/model/closure.model";
import { atisSourceProvider } from "~/features/airport/model/mapper/airport.mapper";
import { atisLetter, phoneticWord } from "~/features/airport/model/mapper/atis.mapper";
import { toReportedClosures } from "~/features/airport/model/mapper/reportedClosures.mapper";
import { metarWind } from "~/features/airport/model/mapper/wind.mapper";
import { SOURCE_SETTINGS } from "~/features/airport/model/sourceSettings.model";
import type { Wind } from "~/features/airport/model/wind.model";
import type { Runway } from "~/features/runway";
import { WindChip } from "~/features/runway/components/RunwayChips";
import { useBroughtIntoView } from "~/shared/hooks/useBroughtIntoView";
import type { Refreshed } from "~/shared/models/refreshed";
import { dateToZuluStamp } from "~/shared/ui/Date/zuluStamp";

export type OwnRunway = {
  runway: Runway;
  end: AtisEnd;
};

export type AskedAtis = {
  reportId: string;
  /** New each time it is asked for. */
  key: string;
};

type Props = {
  weather: AirportWeather;
  /** Held by the page, because its map shows the same source. */
  choice: AtisChoice;
  runways: Runway[];
  ownRunway: OwnRunway | null;
  notams: Refreshed<AirportClosures>;
  asked?: AskedAtis | null;
};

type RunwayInUse = {
  runway: Runway;
  arrival: boolean;
  departure: boolean;
  own: AtisEnd | null;
  closedBy: string[];
};

function useWords(item: RunwayInUse): string {
  if (item.own !== null && !item.arrival && !item.departure) {
    return item.own === "departure" ? "Your departure runway" : "Your arrival runway";
  }
  if (item.arrival && item.departure) {
    return "Arrivals and departures";
  }
  return item.arrival ? "Arrivals" : "Departures";
}

function runwaysInUse(
  report: AirportWeatherReport,
  runways: Runway[],
  ownRunway: OwnRunway | null,
  notams: Refreshed<AirportClosures>,
): RunwayInUse[] {
  const { closures } = toReportedClosures([report], notams);
  const inUse = runways
    .filter((runway) => report.arrivalRunways.includes(runway.id) || report.departureRunways.includes(runway.id))
    .map((runway) => ({
      runway,
      arrival: report.arrivalRunways.includes(runway.id),
      departure: report.departureRunways.includes(runway.id),
      own: ownRunway?.runway.id === runway.id ? ownRunway.end : null,
      closedBy: runwayClosers(closures, runway.designator),
    }))
    .sort((left, right) => left.runway.designator.localeCompare(right.runway.designator, "en", { numeric: true }));
  const ownListed = ownRunway === null || inUse.some((item) => item.runway.id === ownRunway.runway.id);

  return ownListed || ownRunway === null
    ? inUse
    : [
        ...inUse,
        {
          runway: ownRunway.runway,
          arrival: false,
          departure: false,
          own: ownRunway.end,
          closedBy: runwayClosers(closures, ownRunway.runway.designator),
        },
      ];
}

type RunwayWindGlyphProps = {
  runway: Runway;
  wind: Wind | null;
  active: boolean;
  closed: boolean;
};

const ARROW = "M18 27V10M13.5 14.5 18 10l4.5 4.5";

function runwayFill(active: boolean, closed: boolean): string {
  if (closed) {
    return "fill-ground-closed dark:fill-ground-closed-dark";
  }

  return active ? "fill-[#2f4370] dark:fill-[#7f96cc]" : "fill-gray-400 dark:fill-gray-600";
}

function RunwayWindGlyph({ runway, wind, active, closed }: RunwayWindGlyphProps) {
  const heading = runway.trueHeading ?? runway.magneticHeading;
  const components = wind === null ? null : windComponents(wind, heading);
  const rotation = wind === null || wind.direction === null ? null : (wind.direction + 180 - heading + 360) % 360;
  const tail = components !== null && components.along < 0;

  return (
    <svg
      aria-hidden
      viewBox="0 0 36 36"
      className="size-[38px] shrink-0 rounded-lg border border-gray-200 bg-[#f5f7fb] dark:border-gray-700 dark:bg-gray-800"
    >
      <rect x="13" y="3" width="10" height="30" rx="1.5" className={runwayFill(active, closed)} />
      {rotation !== null && (
        <g transform={`rotate(${rotation} 18 18)`}>
          <path
            d={ARROW}
            fill="none"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-white dark:stroke-gray-900"
          />
          <path
            d={ARROW}
            fill="none"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={tail ? "stroke-[#b45309] dark:stroke-orange-400" : "stroke-[#1f2937] dark:stroke-gray-100"}
          />
        </g>
      )}
    </svg>
  );
}

type RunwayRowProps = {
  item: RunwayInUse;
  wind: Wind | null;
};

function RunwayRow({ item, wind }: RunwayRowProps) {
  const active = item.arrival || item.departure;
  const isClosed = item.closedBy.length > 0;
  const notInUse = item.own !== null && !active && !isClosed;
  const heading = item.runway.trueHeading ?? item.runway.magneticHeading;

  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      <RunwayWindGlyph runway={item.runway} wind={wind} active={active} closed={isClosed} />
      <span className="w-12 shrink-0 font-mono text-xl leading-none font-bold text-gray-900 dark:text-white">
        {item.runway.designator}
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
        {isClosed && (
          <span className="rounded bg-red-100 px-1.5 text-[0.6875rem] leading-4 font-semibold text-red-800 dark:bg-red-500/20 dark:text-red-300">
            Closed by {item.closedBy.join(", ")}
          </span>
        )}
        {notInUse && (
          <span className="rounded bg-yellow-100 px-1.5 text-[0.6875rem] leading-4 font-semibold text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-300">
            Not in use
          </span>
        )}
        <span className="text-xs text-gray-500 dark:text-gray-400">{useWords(item)}</span>
      </span>
      {wind === null ? (
        <span className="text-xs text-gray-500 dark:text-gray-400">No wind reported</span>
      ) : (
        <WindChip wind={wind} components={windComponents(wind, heading)} />
      )}
    </li>
  );
}

type AtisBlockProps = {
  report: AirportWeatherReport;
  runways: Runway[];
  ownRunway: OwnRunway | null;
  notams: Refreshed<AirportClosures>;
  wind: Wind | null;
  titled: boolean;
  isCurrent: boolean;
  askedFor: string | null;
};

function AtisBlock({ report, runways, ownRunway, notams, wind, titled, isCurrent, askedFor }: AtisBlockProps) {
  const blockRef = useBroughtIntoView(askedFor);
  const letter = atisLetter(report.content);
  const items = isCurrent ? runwaysInUse(report, runways, ownRunway, notams) : [];
  const verb = report.publishedAt === null ? "updated" : "published";
  const titleId = useId();

  return (
    <article
      ref={blockRef}
      tabIndex={-1}
      aria-label={letter === null ? "ATIS" : `ATIS ${letter}`}
      className="flex min-w-0 flex-col gap-2 outline-none"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 font-mono text-lg font-bold text-gray-900 dark:border-gray-700 dark:text-white">
          {letter ?? <LuRadioTower aria-hidden className="size-4 text-gray-500" />}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-sm font-semibold text-gray-900 dark:text-white">
            {titled ? `${translateWeatherInformationType(report.informationType)} · ` : ""}
            {letter === null ? "Information" : `Information ${phoneticWord(letter)}`}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {translateWeatherSource(report.source)} · {verb}{" "}
            <span className="font-mono text-gray-700 dark:text-gray-300">
              {dateToZuluStamp(new Date(report.publishedAt ?? report.lastFetched))}
            </span>
            {!isCurrent && <AtisAge report={report} />}
          </span>
        </span>
      </header>
      {!isCurrent && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Too old to say which runways are in use or closed, so the map leaves it out.
        </p>
      )}
      {items.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
          <h4
            id={titleId}
            className="border-b border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-semibold tracking-wide text-gray-500 uppercase dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-400"
          >
            Runways in use
          </h4>
          <ul aria-labelledby={titleId} className="divide-y divide-gray-200 dark:divide-gray-700">
            {items.map((item) => (
              <RunwayRow key={item.runway.id} item={item} wind={wind} />
            ))}
          </ul>
        </div>
      )}
      <RawReport label="Text" lines={[report.content]} />
    </article>
  );
}

export function AirportAtisNow({ weather, choice, runways, ownRunway, notams, asked = null }: Props) {
  const { user } = useAuth();
  const reports = weather.status === "ready" ? weather.reports : [];
  const askedKey = asked?.key ?? null;
  const inUse = choice.source === null ? null : atisSourceProvider(choice.source);
  const { chosen, options } = SOURCE_SETTINGS.defaultAtisSource;
  const nameOf = (source: WeatherSource) => options.find((option) => option.source === source)?.name;
  const wind = metarWind(reports, resolveWeatherSource(user?.defaultWeatherSource));

  return (
    <section aria-label="ATIS" className="@container flex min-w-0 flex-col gap-2">
      <BriefingSectionHeader
        title="ATIS"
        aside={<SourceButton setting="defaultAtisSource" inUse={inUse ?? chosen(user)} />}
      />
      {inUse !== null && inUse !== chosen(user) && (
        <p className="text-xs text-gray-600 dark:text-gray-400">
          No recent ATIS from {nameOf(chosen(user))}. This is the one from {nameOf(inUse)}.
        </p>
      )}
      {weather.status === "loading" ? (
        <span aria-busy="true" className="h-24 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
      ) : choice.reports.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 px-3 py-3 text-sm text-gray-600 dark:border-gray-700 dark:text-gray-400">
          No ATIS for this airport right now.
        </p>
      ) : (
        choice.reports.map((report) => (
          <AtisBlock
            key={report.id}
            report={report}
            runways={runways}
            ownRunway={ownRunway}
            notams={notams}
            wind={wind}
            askedFor={report.id === asked?.reportId ? askedKey : null}
            isCurrent={choice.current.includes(report)}
            titled={report.informationType !== WeatherInformationType.Atis}
          />
        ))
      )}
    </section>
  );
}
