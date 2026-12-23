import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { groupByQuality } from "~/features/airport/model/calculation/airportSearch.calculation";
import { airportPlace } from "~/features/airport/model/mapper/airportText.mapper";

type GroupProps = {
  title: string;
  isFlagship: boolean;
  airports: AirportMarker[];
};

function AirportGroup({ title, isFlagship, airports }: GroupProps) {
  if (airports.length === 0) return null;

  return (
    <section>
      <h2 className="flex items-center gap-2 px-2 pt-3.5 pb-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300">
        <span
          aria-hidden
          className={twMerge(
            "size-2.5 rounded-full border-[1.5px] border-gray-600 dark:border-gray-400",
            isFlagship && "bg-gray-600 dark:bg-gray-400",
          )}
        />
        {title}
      </h2>
      <ul>
        {airports.map((airport) => (
          <li key={airport.id}>
            <Link
              to={`/${airport.icaoCode}`}
              className="flex min-h-12 items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 dark:hover:bg-gray-800"
            >
              <span className="w-11 shrink-0 font-mono font-medium text-gray-900 dark:text-white">
                {airport.icaoCode}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-gray-900 dark:text-white">{airport.name}</span>
                <span className="truncate text-xs text-gray-500 dark:text-gray-400">{airportPlace(airport)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Props = {
  airports: AirportMarker[];
};

export function AirportList({ airports }: Props) {
  const { flagship, others } = groupByQuality(airports);

  return (
    <>
      <AirportGroup title="Flagship airports" isFlagship airports={flagship} />
      <AirportGroup title="More airports" isFlagship={false} airports={others} />
    </>
  );
}
