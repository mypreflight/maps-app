import type { ReactNode } from "react";
import { LuChevronRight } from "react-icons/lu";
import { Link } from "react-router";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { airportPlace } from "~/features/airport/model/mapper/airportText.mapper";

type Props = {
  airport: AirportMarker;
  code: ReactNode;
};

export function AirportRow({ airport, code }: Props) {
  return (
    <li className="group/row">
      <Link
        to={`/${airport.icaoCode}`}
        className="flex items-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 max-md:pl-4 max-md:active:bg-gray-200 md:min-h-12 md:gap-3 md:rounded-lg md:px-2 md:py-1.5 md:text-sm md:hover:bg-gray-100 max-md:dark:active:bg-gray-800 md:dark:hover:bg-gray-800"
      >
        <span className="w-14 shrink-0 font-mono font-medium text-gray-900 md:w-11 dark:text-white">{code}</span>
        <span className="flex min-w-0 flex-1 items-center gap-2 border-gray-200 max-md:min-h-15 max-md:border-b max-md:py-2 max-md:pr-3 max-md:group-last/row:border-b-0 dark:border-gray-800">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-gray-900 dark:text-white">{airport.name}</span>
            <span className="truncate text-[0.8125rem]/4.5 text-gray-500 md:text-xs dark:text-gray-400">
              {airportPlace(airport)}
            </span>
          </span>
          <LuChevronRight aria-hidden className="size-4.5 shrink-0 text-gray-400 md:hidden dark:text-gray-500" />
        </span>
      </Link>
    </li>
  );
}
