import type { AirportWeatherReport } from "~/features/airport/model/airport.model";
import {
  type AirportClosures,
  type ClosureSource,
  ClosureSourceKind,
  type ReportedClosure,
  type ReportedClosures,
} from "~/features/airport/model/closure.model";
import { atisLetter } from "~/features/airport/model/mapper/atis.mapper";
import type { Refreshed } from "~/shared/models/refreshed";

function atisSource({ id, content }: AirportWeatherReport): ClosureSource {
  const letter = atisLetter(content);
  return { kind: ClosureSourceKind.Atis, id, name: letter === null ? "ATIS" : `ATIS ${letter}` };
}

function notamSource(notamId: string): ClosureSource {
  return { kind: ClosureSourceKind.Notam, id: notamId, name: `NOTAM ${notamId}` };
}

function closuresInAtis(report: AirportWeatherReport): ReportedClosure[] {
  return report.closures.map((closure) => ({
    ...closure,
    source: atisSource(report),
    validTo: null,
    isEndEstimated: false,
    isCertain: true,
    schedule: null,
  }));
}

/** Everything the ATIS on screen and the NOTAMs close now, or may close now when a NOTAM's hours can't be read. */
export function toReportedClosures(atis: AirportWeatherReport[], notams: Refreshed<AirportClosures>): ReportedClosures {
  const read = notams.status === "ready" ? notams.value : null;
  const inNotams = (read?.closures ?? [])
    .filter(({ isClosed }) => isClosed !== false)
    .map(
      ({ notamId, isClosed, validFrom: _, ...closure }): ReportedClosure => ({
        ...closure,
        source: notamSource(notamId),
        isCertain: isClosed === true,
      }),
    );
  const unread = [
    ...atis.filter(({ hasUnreadClosures }) => hasUnreadClosures).map(atisSource),
    ...(read?.unreadNotamIds ?? []).map(notamSource),
  ];

  return {
    closures: [...atis.flatMap(closuresInAtis), ...inNotams],
    unread: unread.filter(({ name }, index) => unread.findIndex((other) => other.name === name) === index),
    isMissingNotams: notams.status === "failed",
  };
}
