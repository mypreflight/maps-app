import type { AerodromeType } from "~/features/airport/model/airport.model";
import { ICON_PARTS, ICON_VIEW_BOX } from "~/features/airport/model/mapper/airportIcon.mapper";

type Props = {
  type: AerodromeType;
};

/** The icon the map gives this kind of airport. */
export function AirportTypeIcon({ type }: Props) {
  return (
    <svg aria-hidden viewBox={ICON_VIEW_BOX} className="airport-icon airport-type-icon">
      {ICON_PARTS[type].map(({ tag: Part, className }) => (
        <Part key={className} className={className} />
      ))}
    </svg>
  );
}
