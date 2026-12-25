import { twMerge } from "tailwind-merge";
import { AirportRow } from "~/features/airport/components/Panel/AirportRow";
import { AirportRows } from "~/features/airport/components/Panel/AirportRows";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { groupByQuality } from "~/features/airport/model/calculation/airportSearch.calculation";

type GroupProps = {
  title: string;
  isFlagship: boolean;
  airports: AirportMarker[];
  bestId: string | null;
};

function AirportGroup({ title, isFlagship, airports, bestId }: GroupProps) {
  if (airports.length === 0) return null;

  return (
    <section>
      <h2 className="flex items-center gap-2 px-4 pt-5 pb-2 text-sm font-semibold text-gray-600 md:px-3 md:pt-3 md:pb-1.5 md:text-[0.8125rem] dark:text-gray-400">
        <span
          aria-hidden
          className={twMerge(
            "size-2.5 rounded-full border-[1.5px] border-gray-600 dark:border-gray-400",
            isFlagship && "bg-gray-600 dark:bg-gray-400",
          )}
        />
        {title}
      </h2>
      <AirportRows>
        {airports.map((airport) => (
          <AirportRow key={airport.id} airport={airport} code={airport.icaoCode} isBest={airport.id === bestId} />
        ))}
      </AirportRows>
    </section>
  );
}

type Props = {
  airports: AirportMarker[];
  /** The one Enter opens, if the search leaves no doubt. */
  bestId?: string | null;
};

export function AirportList({ airports, bestId = null }: Props) {
  const { flagship, others } = groupByQuality(airports);

  return (
    <>
      <AirportGroup title="Flagship airports" isFlagship airports={flagship} bestId={bestId} />
      <AirportGroup title="More airports" isFlagship={false} airports={others} bestId={bestId} />
    </>
  );
}
