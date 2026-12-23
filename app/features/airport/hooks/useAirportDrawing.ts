import { useCallback, useEffect, useRef, useState } from "react";
import type { Airport } from "~/features/airport/model/airport.model";
import { AirportService } from "~/features/airport/service";
import { loadAirportMap } from "~/features/airport-map/infra/loadAirportMap";
import type { AirportMap, AirportRecords } from "~/features/airport-map/model/airportMap.model";

export type AirportPlace = {
  airport: Airport;
  records: AirportRecords;
};

export type AirportDrawing = AirportPlace & {
  chart: AirportMap;
};

type Progress = {
  airportId: string;
  place: AirportPlace | null;
  drawing: AirportDrawing | null;
  hasFailed: boolean;
};

const service = new AirportService();

async function loadPlace(airportId: string, loadingRecords: Promise<AirportRecords>): Promise<AirportPlace> {
  const [airport, records] = await Promise.all([service.fetchById(airportId), loadingRecords]);
  return { airport, records };
}

async function loadDrawing(airportId: string, onPlace: (place: AirportPlace) => void): Promise<AirportDrawing> {
  const loadingRecords = service.fetchRecords(airportId);
  const loadingPlace = loadPlace(airportId, loadingRecords).then((place) => {
    onPlace(place);
    return place;
  });
  const [place, chart] = await Promise.all([loadingPlace, loadAirportMap(airportId, loadingRecords)]);
  if (chart === null) throw new Error("The airport map is empty");
  return { ...place, chart };
}

/** The place comes first, so the map can move there while the ground is still drawn. A drawn airport is kept for the visit. */
export function useAirportDrawing(airportId: string | null) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [attempt, setAttempt] = useState(0);
  const drawn = useRef(new Map<string, AirportDrawing>());

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new attempt loads the same airport again
  useEffect(() => {
    if (airportId === null) return;
    let isCurrent = true;
    const show = (next: Omit<Progress, "airportId">) => {
      if (isCurrent) setProgress({ airportId, ...next });
    };

    const known = drawn.current.get(airportId) ?? null;
    show({ place: known, drawing: known, hasFailed: false });
    if (known !== null) return;
    loadDrawing(airportId, (place) => show({ place, drawing: null, hasFailed: false })).then(
      (drawing) => {
        drawn.current.set(airportId, drawing);
        show({ place: drawing, drawing, hasFailed: false });
      },
      (error: unknown) => {
        console.error("Cannot draw the airport", error);
        show({ place: null, drawing: null, hasFailed: true });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [airportId, attempt]);

  const current = progress?.airportId === airportId ? progress : null;
  return {
    place: current?.place ?? null,
    drawing: current?.drawing ?? null,
    hasFailed: current?.hasFailed ?? false,
    retry: useCallback(() => setAttempt((count) => count + 1), []),
  };
}
