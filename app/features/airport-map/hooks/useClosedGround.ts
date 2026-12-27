import { useMemo } from "react";
import type { ReportedClosure } from "~/features/airport/model/closure.model";
import type { AirportMap } from "~/features/airport-map/model/airportMap.model";
import { closedGround } from "~/features/airport-map/model/calculation/closedGround.calculation";
import type { ClosedGround } from "~/features/airport-map/model/closedGround.model";
import type { Runway } from "~/features/runway";

/** Every minute brings the closures again, mostly unchanged, so they are compared by what they say: drawing takes time. */
export function useClosedGround(map: AirportMap | null, runways: Runway[], closures: ReportedClosure[]): ClosedGround {
  const said = JSON.stringify(closures);

  return useMemo(
    () =>
      closedGround(JSON.parse(said) as ReportedClosure[], runways, {
        taxiways: map?.taxiways ?? [],
        runways: map?.runwayStrips ?? [],
      }),
    [said, runways, map],
  );
}
