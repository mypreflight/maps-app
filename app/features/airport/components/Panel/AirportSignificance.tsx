import { LuUsers } from "react-icons/lu";
import { AirportTypeIcon } from "~/features/airport/components/Panel/AirportTypeIcon";
import { Fact } from "~/features/airport/components/Panel/Fact";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { airportTypeName, passengersInYear } from "~/features/airport/model/mapper/airportText.mapper";

type Props = {
  airport: AirportMarker;
};

/** What kind of airport it is, under its icon on the map, and its passengers with the year and who counted them. */
export function AirportSignificance({ airport: { aerodromeType, annualPassengers } }: Props) {
  if (!aerodromeType && !annualPassengers) return null;

  return (
    <Fact
      icon={aerodromeType ? <AirportTypeIcon type={aerodromeType} /> : <LuUsers aria-hidden className="size-4.5" />}
      title={aerodromeType ? airportTypeName(aerodromeType) : "Passengers"}
    >
      {annualPassengers && (
        <>
          <p>{passengersInYear(annualPassengers)}</p>
          <p className="text-[0.8125rem]/4.5 text-gray-500 dark:text-gray-400">Source: {annualPassengers.source}</p>
        </>
      )}
    </Fact>
  );
}
