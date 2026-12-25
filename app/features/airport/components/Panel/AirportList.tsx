import { AirportRow } from "~/features/airport/components/Panel/AirportRow";
import { AirportRows } from "~/features/airport/components/Panel/AirportRows";
import { AirportTypeIcon } from "~/features/airport/components/Panel/AirportTypeIcon";
import { AerodromeType, type AirportMarker } from "~/features/airport/model/airport.model";
import { groupByType } from "~/features/airport/model/calculation/airportSearch.calculation";

const TITLES: Record<AerodromeType, string> = {
  [AerodromeType.InternationalHub]: "International hubs",
  [AerodromeType.Commercial]: "Commercial airports",
  [AerodromeType.Local]: "Local airports",
  [AerodromeType.Business]: "Business jet airports",
};
const UNSORTED_TITLE = "More airports";

type Props = {
  airports: AirportMarker[];
  /** The one Enter opens, if the search leaves no doubt. */
  bestId?: string | null;
};

/** The airports by kind, under the icon the map gives each. This is where the map's icons are explained. */
export function AirportList({ airports, bestId = null }: Props) {
  return groupByType(airports).map(({ type, airports: group }) => (
    <section key={type}>
      <h2 className="flex items-center gap-2 px-4 pt-5 pb-2 text-sm font-semibold text-gray-600 md:px-3 md:pt-3 md:pb-1.5 md:text-[0.8125rem] dark:text-gray-400">
        <AirportTypeIcon type={type ?? AerodromeType.Local} />
        {type === null ? UNSORTED_TITLE : TITLES[type]}
      </h2>
      <AirportRows>
        {group.map((airport) => (
          <AirportRow key={airport.id} airport={airport} code={airport.icaoCode} isBest={airport.id === bestId} />
        ))}
      </AirportRows>
    </section>
  ));
}
