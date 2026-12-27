import { LuX } from "react-icons/lu";
import { Link } from "react-router";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { airportPlace } from "~/features/airport/model/mapper/airportText.mapper";

type Props = {
  airport: AirportMarker;
};

/** A phone hides the whole sheet instead of closing the airport, which closes by itself once the map leaves it. */
export function AirportSummary({ airport }: Props) {
  return (
    <div className="flex items-start gap-3 px-4 pt-4.5 pb-2 md:px-4.5 md:pb-2.5">
      <div className="min-w-0 flex-1">
        <h1 className="text-[1.375rem]/7 font-bold text-gray-900 dark:text-white">{airport.name}</h1>
        <div className="mt-0.5 flex flex-wrap gap-x-2.5 text-[0.9375rem]/5 text-gray-500 dark:text-gray-400">
          <p className="font-mono font-medium text-gray-700 dark:text-gray-200">
            {airport.icaoCode} · {airport.iataCode}
          </p>
          <p>{airportPlace(airport)}</p>
        </div>
      </div>
      <Link
        to="/"
        aria-label="Close the airport"
        className="group -mt-1.5 -mr-1.5 hidden size-11 shrink-0 items-center justify-center rounded-full text-gray-600 transition-transform active:scale-90 focus-visible:outline-2 focus-visible:outline-indigo-500 motion-reduce:transition-none md:flex dark:text-gray-300"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-gray-100 group-hover:bg-gray-200 dark:bg-gray-800 dark:group-hover:bg-gray-700">
          <LuX aria-hidden className="size-4.5 stroke-[2.4]" />
        </span>
      </Link>
    </div>
  );
}
