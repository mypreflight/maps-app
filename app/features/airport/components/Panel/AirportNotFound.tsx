import { Button } from "flowbite-react";
import { AirportRow } from "~/features/airport/components/Panel/AirportRow";
import { AirportRows } from "~/features/airport/components/Panel/AirportRows";
import { MissingAirportPicture } from "~/features/airport/components/Panel/MissingAirportPicture";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import {
  type ClosestAirport,
  closestAirports,
  looksLikeCode,
} from "~/features/airport/model/calculation/closestAirports.calculation";
import { countAirports } from "~/features/airport/model/mapper/airportText.mapper";

type CodeProps = Pick<ClosestAirport, "code" | "letter">;

/** The code with the letter that differs from what was typed standing out. */
function ClosestCode({ code, letter }: CodeProps) {
  if (letter === null) return code;

  return (
    <span className="text-gray-500 dark:text-gray-400">
      {code.slice(0, letter)}
      <b className="font-bold text-gray-900 dark:text-white">{code[letter]}</b>
      {code.slice(letter + 1)}
    </span>
  );
}

type Props = {
  query: string;
  airports: AirportMarker[];
  onClear: () => void;
};

export function AirportNotFound({ query, airports, onClear }: Props) {
  const typed = query.trim();
  const closest = closestAirports(airports, typed);
  const isByCode = closest.length > 0 ? closest[0].letter !== null : looksLikeCode(typed);

  return (
    <>
      <div className="flex flex-col items-center px-2 pt-5 text-center">
        <MissingAirportPicture />
        <div role="status" className="mt-3 w-full">
          <h2 className="text-xl/7 font-bold wrap-anywhere md:text-base md:font-semibold text-gray-900 dark:text-white">
            {isByCode ? (
              <>
                <span className="font-mono">{typed.toUpperCase()}</span> isn’t on the map
              </>
            ) : (
              <>No airport matches “{typed}”</>
            )}
          </h2>
          <p className="mx-auto mt-1 max-w-72 text-base text-gray-700 md:max-w-66 md:text-sm dark:text-gray-200">
            {closest.length > 0
              ? "Did you mean one of these?"
              : `Maps has ${countAirports(airports.length)} so far. Check the code, or search by city.`}
          </p>
        </div>
        {closest.length === 0 && (
          <Button color="light" size="sm" onClick={onClear} className="mt-4 pointer-coarse:h-11">
            Clear search
          </Button>
        )}
      </div>
      {closest.length > 0 && (
        <section>
          <h3 className="px-4 pt-5 pb-2 text-sm font-semibold text-gray-600 md:px-2 md:pt-3.5 md:pb-1.5 md:text-xs md:font-bold md:text-gray-700 dark:text-gray-400 md:dark:text-gray-300">
            {isByCode ? "One letter away" : "Closest names"}
          </h3>
          <AirportRows>
            {closest.map(({ airport, code, letter }) => (
              <AirportRow key={airport.id} airport={airport} code={<ClosestCode code={code} letter={letter} />} />
            ))}
          </AirportRows>
        </section>
      )}
    </>
  );
}
