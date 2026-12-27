import { BriefingSectionHeader } from "~/features/airport/components/Briefing/AirportWeatherNow";
import type { AirportNotams } from "~/features/airport/hooks/useAirportReports";
import type { AirportClosures } from "~/features/airport/model/closure.model";
import { type AskedNotam, NotamList } from "~/features/notam/components/NotamList";
import {
  NotamListEmptyState,
  NotamListUnavailableState,
  NotamListUnfollowedState,
} from "~/features/notam/components/NotamListEmptyState";
import type { Refreshed } from "~/shared/models/refreshed";
import { dateToZuluStamp } from "~/shared/ui/Date/zuluStamp";

type Props = {
  icaoCode: string;
  notams: AirportNotams;
  closures: Refreshed<AirportClosures>;
  asked?: AskedNotam | null;
};

type NotamsAgeProps = Pick<Props, "closures">;

function NotamsAge({ closures }: NotamsAgeProps) {
  if (closures.status === "loading") {
    return null;
  }

  const checkedAt = closures.status === "ready" ? closures.value.checkedAt : null;

  return (
    <span className="text-xs text-gray-500 dark:text-gray-400">
      {checkedAt === null ? (
        "Updated when a flight plan is imported"
      ) : (
        <>
          FAA, checked{" "}
          <span className="font-mono text-gray-700 dark:text-gray-300">{dateToZuluStamp(new Date(checkedAt))}</span>
        </>
      )}
    </span>
  );
}

export function AirportNotamsBrief({ icaoCode, notams, closures, asked = null }: Props) {
  const isUnfollowed = closures.status === "ready" && closures.value.checkedAt === null;
  const count = notams.status === "ready" && notams.notams !== null ? notams.notams.length : null;

  return (
    <section aria-label="NOTAMs" className="flex min-w-0 flex-col gap-2">
      <BriefingSectionHeader
        title="NOTAMs"
        badge={
          count === null || (count === 0 && isUnfollowed) ? undefined : (
            <span className="font-mono font-medium text-gray-500">{count}</span>
          )
        }
        aside={<NotamsAge closures={closures} />}
      />
      {notams.status === "loading" ? (
        <span aria-busy="true" className="h-20 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
      ) : notams.notams === null ? (
        <NotamListUnavailableState icaoCode={icaoCode} />
      ) : notams.notams.length === 0 && isUnfollowed ? (
        <NotamListUnfollowedState icaoCode={icaoCode} />
      ) : notams.notams.length === 0 ? (
        <NotamListEmptyState icaoCode={icaoCode} />
      ) : (
        <NotamList notams={notams.notams} asked={asked} />
      )}
    </section>
  );
}
