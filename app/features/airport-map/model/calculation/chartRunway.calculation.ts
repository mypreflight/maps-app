import type { LatLngTuple } from "leaflet";
import {
  ringsOutside,
  runwaysPaintedOver,
  segmentsOutside,
} from "~/features/airport-map/model/calculation/runwayCrossings.calculation";
import {
  centerlineStartAfterNumber,
  numberSize,
  runwayNumberStrokes,
} from "~/features/airport-map/model/calculation/runwayNumbers.calculation";
import { computeRunwayPlate } from "~/features/runway/model/calculation/runwayMarkings.calculation";
import { computeRunwayRibbons } from "~/features/runway/model/calculation/runwayPairs.calculation";
import type { Runway } from "~/features/runway/model/runway.model";
import type { Ring, RunwayMarkingSizes, RunwayPlate, Segment } from "~/features/runway/model/runwayMarkings.model";
import type { RunwayRibbon } from "~/features/runway/model/runwayPairs.model";
import { pointAtDistance } from "~/shared/lib/greatCircle";

export type ChartRunway = {
  ribbon: RunwayRibbon;
  sizes: RunwayMarkingSizes;
  numberScale: number;
  centerlines: Segment[];
  numberStrokes: LatLngTuple[][];
  thresholdBars: Ring[];
  touchdownBars: Ring[];
  displacedBars: Ring[];
  chevrons: Ring[];
};

function centerlineBetweenNumbers({ thresholds, paintedCenterline }: RunwayPlate, size: number): Segment | null {
  if (paintedCenterline === null) return null;
  const [head, tail] = paintedCenterline.map((end, index) => {
    const threshold = thresholds[index];
    return threshold === undefined
      ? end
      : pointAtDistance(threshold.position, threshold.inbound, centerlineStartAfterNumber(threshold.designator, size));
  });
  const planned = [
    paintedCenterline[1][0] - paintedCenterline[0][0],
    paintedCenterline[1][1] - paintedCenterline[0][1],
  ];
  const isAhead = (tail[0] - head[0]) * planned[0] + (tail[1] - head[1]) * planned[1] > 0;
  return isAhead ? [head, tail] : null;
}

function toChartRunway(ribbon: RunwayRibbon, ribbons: RunwayRibbon[]): ChartRunway {
  const plate = computeRunwayPlate(ribbon);
  const paintedOver = runwaysPaintedOver(ribbon, ribbons);
  const numberScale = numberSize(ribbon.ends[0].width);
  const centerline = centerlineBetweenNumbers(plate, numberScale);
  const numberStrokes =
    plate.thresholdBars.length === 0
      ? []
      : plate.thresholds.flatMap(({ position, inbound, designator }) =>
          runwayNumberStrokes(position, inbound, designator, numberScale),
        );
  return {
    ribbon,
    sizes: plate.sizes,
    numberScale,
    centerlines: centerline === null ? [] : segmentsOutside(centerline, paintedOver),
    numberStrokes: ringsOutside(numberStrokes, paintedOver),
    thresholdBars: ringsOutside(plate.thresholdBars, paintedOver),
    touchdownBars: ringsOutside([...plate.touchdownBars, ...plate.aimingPoints], paintedOver),
    displacedBars: ringsOutside(plate.displacedBars, paintedOver),
    chevrons: ringsOutside(plate.chevrons, paintedOver),
  };
}

export function chartRunways(runways: Runway[]): ChartRunway[] {
  const ribbons = computeRunwayRibbons(runways);
  return ribbons.map((ribbon) => toChartRunway(ribbon, ribbons));
}
