import { AirportSignificance } from "~/features/airport/components/Panel/AirportSignificance";
import { AirportTimes } from "~/features/airport/components/Panel/AirportTimes";
import { LoadingLine } from "~/features/airport/components/Panel/LoadingLine";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { useMinute } from "~/shared/hooks/useMinute";

type Props = {
  airport: AirportMarker;
};

/** In the built page the map is still to come, and says so where the times will be. */
export function AirportInfo({ airport }: Props) {
  const now = useMinute();

  return (
    <div className="flex flex-col gap-4 px-4 pt-4 pb-4.5 text-gray-700 md:px-4.5 dark:text-gray-200">
      <AirportSignificance airport={airport} />
      {now === null ? (
        <div className="flex h-10 items-center">
          <LoadingLine>Drawing the airport</LoadingLine>
        </div>
      ) : (
        <AirportTimes airport={airport} now={now} />
      )}
    </div>
  );
}
