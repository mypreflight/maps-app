import type { Navaid } from "~/features/airport-map/model/navaid.model";
import type { Runway } from "~/features/runway";
import { computeRunwayPlate } from "~/features/runway/model/calculation/runwayMarkings.calculation";
import { computeRunwayRibbons } from "~/features/runway/model/calculation/runwayPairs.calculation";
import { runwayCourse } from "~/features/runway/model/mapper/runwayCourse.mapper";
import type { RunwayThreshold } from "~/features/runway/model/runwayMarkings.model";

export type ArrivalIls = {
  threshold: RunwayThreshold;
  course: string;
  localizer: Navaid;
};

export function arrivalIls(runwayId: string | null, runways: Runway[], navaids: Navaid[]): ArrivalIls | null {
  const runway = runways.find(({ id }) => id === runwayId);
  if (runway === undefined) return null;
  const localizer = navaids.find((navaid) => navaid.kind === "localizer" && navaid.runway === runway.designator);
  const threshold = computeRunwayRibbons(runways)
    .flatMap((ribbon) => computeRunwayPlate(ribbon).thresholds)
    .find(({ id }) => id === runway.id);
  return localizer === undefined || threshold === undefined
    ? null
    : { threshold, course: runwayCourse(runway), localizer };
}

export function pointsSouth({ outbound }: RunwayThreshold): boolean {
  return Math.cos((outbound * Math.PI) / 180) < 0;
}
