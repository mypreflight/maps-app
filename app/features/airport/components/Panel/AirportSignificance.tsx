import { AirportTypeIcon } from "~/features/airport/components/Panel/AirportTypeIcon";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { airportTypeName, passengersInYear } from "~/features/airport/model/mapper/airportText.mapper";

type Props = {
  airport: AirportMarker;
};

/** What kind of airport it is, under its icon on the map, and its passengers with the year and who counted them. */
export function AirportSignificance({ airport: { aerodromeType, annualPassengers } }: Props) {
  if (!aerodromeType && !annualPassengers) return null;

  return (
    <div className="flex gap-2.5 pb-2 text-[0.9375rem]/5">
      {aerodromeType && (
        <span className="flex h-5 w-4.5 shrink-0 items-center justify-center">
          <AirportTypeIcon type={aerodromeType} />
        </span>
      )}
      <div className="min-w-0">
        {aerodromeType && (
          <p className="font-semibold text-gray-900 dark:text-white">{airportTypeName(aerodromeType)}</p>
        )}
        {annualPassengers && (
          <>
            <p className="text-gray-700 dark:text-gray-200">{passengersInYear(annualPassengers)}</p>
            <p className="text-[0.8125rem]/4.5 text-gray-500 dark:text-gray-400">Source: {annualPassengers.source}</p>
          </>
        )}
      </div>
    </div>
  );
}
