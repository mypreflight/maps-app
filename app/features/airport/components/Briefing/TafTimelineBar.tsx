import { twMerge } from "tailwind-merge";
import { flightCategoryTone } from "~/features/airport/components/Briefing/FlightCategoryBadge";
import { mergedPrevailing } from "~/features/airport/model/calculation/tafTimeline.calculation";
import { TafRow, type TafSegment, type TafTimeline } from "~/features/airport/model/weatherReading.model";
import { padZero } from "~/shared/lib/time";

const ROW_ORDER = [TafRow.Prevailing, TafRow.Temporary, TafRow.Probable];

type Props = {
  timeline: TafTimeline;
  now: Date;
};

function share(timeline: TafTimeline, moment: Date): number {
  const span = timeline.until.getTime() - timeline.from.getTime();
  const offset = Math.min(Math.max(moment.getTime() - timeline.from.getTime(), 0), span);

  return (offset / span) * 100;
}

function rowLabel(row: TafRow, segments: TafSegment[]): string {
  switch (row) {
    case TafRow.Prevailing:
      return "Forecast";
    case TafRow.Temporary:
      return "Temporarily";
    case TafRow.Probable:
      return `${segments[0]?.probability ?? ""}% chance`;
  }
}

function segmentText(segment: TafSegment): string {
  return segment.thunderstorm ? "TS" : (segment.category ?? "");
}

function segmentName(segment: TafSegment): string {
  const period = `${padZero(segment.from.getUTCHours())}z to ${padZero(segment.until.getUTCHours())}z`;
  const conditions = [segment.category, segment.thunderstorm ? "thunderstorm" : null].filter(Boolean).join(", ");

  return `${period}: ${conditions || "conditions not stated"}`;
}

type SegmentBarProps = {
  timeline: TafTimeline;
  segment: TafSegment;
};

function SegmentBar({ timeline, segment }: SegmentBarProps) {
  const start = share(timeline, segment.from);
  const end = share(timeline, segment.until);
  const tone =
    segment.category === null
      ? "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
      : flightCategoryTone(segment.category);

  return (
    <li
      className={twMerge(
        "absolute inset-y-0 flex items-center overflow-hidden rounded px-1.5 font-mono text-[0.6875rem] font-bold",
        tone,
        segment.thunderstorm && "ring-1 ring-inset ring-red-500 dark:ring-red-400",
      )}
      style={{ left: `${start}%`, width: `${Math.max(end - start, 0.5)}%` }}
    >
      <span aria-hidden className="truncate">
        {segmentText(segment)}
      </span>
      <span className="sr-only">{segmentName(segment)}</span>
    </li>
  );
}

export function TafTimelineBar({ timeline, now }: Props) {
  const rows = ROW_ORDER.map((row) => {
    const segments = timeline.segments.filter((segment) => segment.row === row);
    return { row, segments: row === TafRow.Prevailing ? mergedPrevailing(segments) : segments };
  }).filter(({ segments }) => segments.length > 0);
  const nowShare = now >= timeline.from && now <= timeline.until ? share(timeline, now) : null;
  const labelled = rows.length > 1;

  return (
    <div className={twMerge("grid gap-y-1", labelled ? "grid-cols-[5.5rem_minmax(0,1fr)]" : "grid-cols-1")}>
      {labelled && <span aria-hidden />}
      <ol aria-hidden className="relative h-4 font-mono text-[0.625rem] text-gray-500 dark:text-gray-400">
        {timeline.ticks.map((tick) => (
          <li
            key={tick.getTime()}
            className="absolute top-0 -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
            style={{ left: `${share(timeline, tick)}%` }}
          >
            {padZero(tick.getUTCHours())}z
          </li>
        ))}
      </ol>
      {rows.map(({ row, segments }) => (
        <div key={row} className="contents">
          {labelled && (
            <span className="self-center text-xs text-gray-600 dark:text-gray-400">{rowLabel(row, segments)}</span>
          )}
          <div className="relative h-5">
            <ol aria-label={rowLabel(row, segments)} className="absolute inset-0">
              {segments.map((segment) => (
                <SegmentBar
                  key={`${segment.from.getTime()}-${segment.until.getTime()}`}
                  timeline={timeline}
                  segment={segment}
                />
              ))}
            </ol>
            {nowShare !== null && (
              <span
                aria-hidden
                className="absolute -inset-y-0.5 w-0.5 rounded-full bg-gray-900 dark:bg-white"
                style={{ left: `${nowShare}%` }}
              />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
