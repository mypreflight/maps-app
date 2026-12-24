import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { LayerCounts } from "~/features/airport/model/calculation/layerCounts.calculation";

export type AirportFacts = {
  airport: AirportMarker;
  counts: LayerCounts;
  /** Each runway by both its ends, such as 11/29. */
  runways: string[];
};

/** What a page is built with: the airport of its address, or every airport on the start page. */
export type AirportPageData = {
  airports: AirportMarker[];
  facts: AirportFacts | null;
};
