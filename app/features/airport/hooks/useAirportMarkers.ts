import { useCallback, useEffect, useState } from "react";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { AirportService } from "~/features/airport/service";

const service = new AirportService();

export function useAirportMarkers() {
  const [airports, setAirports] = useState<AirportMarker[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  const load = useCallback(() => {
    setHasFailed(false);
    service.fetchMarkers().then(setAirports, (error: unknown) => {
      console.error("Cannot fetch the airports", error);
      setHasFailed(true);
    });
  }, []);

  useEffect(load, [load]);

  return { airports, hasFailed, retry: load };
}
