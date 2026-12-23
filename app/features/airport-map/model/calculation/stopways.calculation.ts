import type { LatLngTuple } from "leaflet";
import type { Stopway } from "~/features/airport-map/model/stopway.model";
import { initialBearing, pointAtDistance } from "~/shared/lib/greatCircle";

const METERS_PER_DEGREE = 111_195;
const CHEVRON_STEP_M = 30;
const EDGE_CLEARANCE_M = 3;

export type StopwayShape = {
  id: string;
  polygon: LatLngTuple[];
  chevrons: LatLngTuple[][];
};

export function stopwayShape({ id, width, path: [runwayEnd, farEnd] }: Stopway): StopwayShape {
  const bearing = initialBearing(runwayEnd[0], runwayEnd[1], farEnd[0], farEnd[1]);
  const east = (farEnd[1] - runwayEnd[1]) * Math.cos((runwayEnd[0] * Math.PI) / 180);
  const length = Math.hypot(farEnd[0] - runwayEnd[0], east) * METERS_PER_DEGREE;
  const half = width / 2;
  const reach = half - EDGE_CLEARANCE_M;
  const count = Math.max(0, Math.floor((length - reach) / CHEVRON_STEP_M));
  const chevrons = Array.from({ length: count }, (_, index): LatLngTuple[] => {
    const apex = pointAtDistance(runwayEnd, bearing, CHEVRON_STEP_M * (index + 0.5));
    const back = pointAtDistance(apex, bearing, reach);
    return [pointAtDistance(back, bearing - 90, reach), apex, pointAtDistance(back, bearing + 90, reach)];
  });
  return {
    id,
    polygon: [
      pointAtDistance(runwayEnd, bearing + 90, half),
      pointAtDistance(farEnd, bearing + 90, half),
      pointAtDistance(farEnd, bearing - 90, half),
      pointAtDistance(runwayEnd, bearing - 90, half),
    ],
    chevrons,
  };
}
