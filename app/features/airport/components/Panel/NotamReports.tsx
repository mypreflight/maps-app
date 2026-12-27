import { AirportNotamsBrief } from "~/features/airport/components/Briefing/AirportNotamsBrief";
import type { AirportReports } from "~/features/airport/hooks/useAirportReports";
import type { AskedNotam } from "~/features/notam/components/NotamList";

type Props = {
  icaoCode: string;
  reports: AirportReports;
  asked: AskedNotam | null;
};

/** The NOTAMs tab of someone signed in, as the app shows it. */
export function NotamReports({ icaoCode, reports: { notams, closures }, asked }: Props) {
  return (
    <div className="px-4 pt-3 pb-4.5 md:px-4.5">
      <AirportNotamsBrief icaoCode={icaoCode} notams={notams} closures={closures} asked={asked} />
    </div>
  );
}
