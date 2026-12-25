import type { ReactNode } from "react";
import { Link } from "react-router";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { airportPlace } from "~/features/airport/model/mapper/airportText.mapper";

type Props = {
  airport: AirportMarker;
  code: ReactNode;
};

export function AirportRow({ airport, code }: Props) {
  return (
    <li>
      <Link
        to={`/${airport.icaoCode}`}
        className="flex min-h-12 items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 dark:hover:bg-gray-800"
      >
        <span className="w-11 shrink-0 font-mono font-medium text-gray-900 dark:text-white">{code}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-gray-900 dark:text-white">{airport.name}</span>
          <span className="truncate text-xs text-gray-500 dark:text-gray-400">{airportPlace(airport)}</span>
        </span>
      </Link>
    </li>
  );
}
