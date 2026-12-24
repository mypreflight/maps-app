import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { AirportFacts, AirportPageData } from "~/features/airport/model/airportPage.model";
import { findByCode } from "~/features/airport/model/calculation/airportSearch.calculation";
import { countLayers } from "~/features/airport/model/calculation/layerCounts.calculation";
import { AirportService } from "~/features/airport/service";
import { computeRunwayLines, type RunwayLine } from "~/features/runway";

const service = new AirportService();
const loadingFacts = new Map<string, Promise<AirportFacts>>();
let loadingMarkers: Promise<AirportMarker[]> | null = null;

function runwayName({ ends }: RunwayLine): string {
  return ends
    .map(({ designator }) => designator)
    .toSorted()
    .join("/");
}

async function loadFacts(airport: AirportMarker): Promise<AirportFacts> {
  const records = await service.fetchRecords(airport.id);
  return {
    airport,
    counts: countLayers(records),
    runways: computeRunwayLines(records.runways).map(runwayName).toSorted(),
  };
}

/** Runs only while the site is built. The ICAO and the IATA page of an airport share one read. */
export async function loadAirportPage(code: string | null): Promise<AirportPageData> {
  loadingMarkers ??= service.fetchMarkers();
  const airports = await loadingMarkers;
  if (code === null) return { airports, facts: null };

  const airport = findByCode(airports, code);
  if (airport === null) throw new Error(`No airport answers to ${code}`);
  const loading = loadingFacts.get(airport.id) ?? loadFacts(airport);
  loadingFacts.set(airport.id, loading);
  return { airports: [], facts: await loading };
}
