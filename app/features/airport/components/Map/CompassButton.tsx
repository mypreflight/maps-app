import type L from "leaflet";
import { useEffect, useRef } from "react";
import { middlePivot, useIsTurned } from "~/features/airport/hooks/useMapTurn";
import { mapTurn, turnNorthUp } from "~/shared/lib/mapTurn";

type Props = {
  map: L.Map | null;
  className: string;
};

/** There only while the map is turned. Its dark needle points north, because red belongs to runway numbers. */
export function CompassButton({ map, className }: Props) {
  const isTurned = useIsTurned(map);
  const needle = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (map === null || !isTurned) return;
    /** Straight on the element, because rendering it again on every frame makes a turning map stutter. */
    const point = () => {
      if (needle.current !== null) needle.current.style.transform = `rotate(${mapTurn(map)}deg)`;
    };
    point();
    map.on("turn", point);
    return () => {
      map.off("turn", point);
    };
  }, [map, isTurned]);

  if (map === null || !isTurned) return null;

  return (
    <button
      type="button"
      aria-label="Turn north up"
      title="Turn north up"
      onClick={() => turnNorthUp(map, middlePivot(map))}
      className={className}
    >
      <svg ref={needle} aria-hidden="true" viewBox="0 0 24 24" className="size-7">
        <path d="M12 2 16 12H8z" className="fill-gray-700 dark:fill-white" />
        <path d="M12 22 8 12h8z" className="fill-gray-300 dark:fill-gray-600" />
      </svg>
    </button>
  );
}
