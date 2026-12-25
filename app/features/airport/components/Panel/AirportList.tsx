import { twMerge } from "tailwind-merge";
import { AirportRow } from "~/features/airport/components/Panel/AirportRow";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { groupByQuality } from "~/features/airport/model/calculation/airportSearch.calculation";

type GroupProps = {
  title: string;
  isFlagship: boolean;
  airports: AirportMarker[];
};

function AirportGroup({ title, isFlagship, airports }: GroupProps) {
  if (airports.length === 0) return null;

  return (
    <section>
      <h2 className="flex items-center gap-2 px-2 pt-3.5 pb-1.5 text-xs font-bold text-gray-700 dark:text-gray-300">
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
          <AirportRow key={airport.id} airport={airport} code={airport.icaoCode} />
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
