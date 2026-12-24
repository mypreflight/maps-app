import type L from "leaflet";
import { middlePivot, useMapTurn } from "~/features/airport/hooks/useMapTurn";
import { turnNorthUp } from "~/shared/lib/mapTurn";

type Props = {
  map: L.Map | null;
  className: string;
};

/** There only while the map is turned. Its dark needle points north, because red belongs to runway numbers. */
export function CompassButton({ map, className }: Props) {
  const turn = useMapTurn(map);
  if (map === null || turn === 0) return null;

  return (
    <button
      type="button"
      aria-label="Turn north up"
      title="Turn north up"
      onClick={() => turnNorthUp(map, middlePivot(map))}
      className={className}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7" style={{ transform: `rotate(${turn}deg)` }}>
        <path d="M12 2 16 12H8z" className="fill-gray-700 dark:fill-white" />
        <path d="M12 22 8 12h8z" className="fill-gray-300 dark:fill-gray-600" />
      </svg>
    </button>
  );
}
