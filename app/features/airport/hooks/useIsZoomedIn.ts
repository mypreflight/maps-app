import type L from "leaflet";
import { useCallback, useSyncExternalStore } from "react";

const EVENTS = "zoom zoomend viewreset";

/** Whether the map is at least this close. It renders again only when that changes, not on every step of a zoom. */
export function useIsZoomedIn(map: L.Map | null, fromZoom: number): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      map?.on(EVENTS, onChange);
      return () => {
        map?.off(EVENTS, onChange);
      };
    },
    [map],
  );
  return useSyncExternalStore(subscribe, () => map !== null && map.getZoom() >= fromZoom);
}
