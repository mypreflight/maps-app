import type { MapLayer } from "~/features/airport/model/mapLayer.model";
import type { AirportRecords } from "~/features/airport-map/model/airportMap.model";
import { computeRunwayLines } from "~/features/runway";

export type LayerCounts = Record<MapLayer, number>;

/** A runway counts once, whichever end it is used from. */
export function countLayers({ runways, terminals, parkingPositions, gates }: AirportRecords): LayerCounts {
  return {
    runways: computeRunwayLines(runways).length,
    terminals: terminals.length,
    stands: parkingPositions.length,
    gates: gates.length,
  };
}
