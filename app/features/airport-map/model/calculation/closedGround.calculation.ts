import { isFullClosure } from "~/features/airport/model/calculation/groundClosures.calculation";
import { ClosureExtent, ClosureFacility, type ReportedClosure } from "~/features/airport/model/closure.model";
import { closureName } from "~/features/airport/model/mapper/closureName.mapper";
import {
  closeStretches,
  type Ground,
  type Stretch,
} from "~/features/airport-map/model/calculation/closedTaxiways.calculation";
import type { ClosedGround } from "~/features/airport-map/model/closedGround.model";
import type { Taxiway } from "~/features/airport-map/model/taxiway.model";
import type { Runway } from "~/features/runway";
import { computeRunwayRibbons } from "~/features/runway/model/calculation/runwayPairs.calculation";

type StretchClosure = {
  closure: ReportedClosure;
  stretch: Stretch;
};

function stretchesOf(closures: ReportedClosure[]): StretchClosure[] {
  return closures.flatMap((closure) =>
    closure.extent === ClosureExtent.Between && closure.from !== null && closure.to !== null
      ? [
          {
            closure,
            stretch: {
              taxiway: closureName(closure.name),
              from: closureName(closure.from),
              to: closureName(closure.to),
            },
          },
        ]
      : [],
  );
}

type ClosedTaxiways = Pick<ClosedGround, "closedTaxiways" | "openTaxiways"> & {
  drawn: ReportedClosure[];
};

function closedTaxiwaysOf(closures: ReportedClosure[], ground: Ground): ClosedTaxiways {
  const names = [...new Set(closures.map(({ name }) => closureName(name)))];
  const closed: Taxiway[] = [];
  const open = ground.taxiways.filter(({ ref }) => ref === null || !names.includes(ref.toUpperCase()));
  const drawn: ReportedClosure[] = [];
  for (const name of names) {
    const own = closures.filter((closure) => closureName(closure.name) === name);
    const pieces = ground.taxiways.filter(({ ref }) => ref?.toUpperCase() === name);
    if (pieces.length === 0) continue;
    if (own.some(({ extent }) => extent === ClosureExtent.Whole)) {
      closed.push(...pieces);
      drawn.push(...own);
      continue;
    }
    const stretches = stretchesOf(own);
    const result = closeStretches(
      name,
      stretches.map(({ stretch }) => stretch),
      ground,
    );
    closed.push(...result.closed);
    open.push(...result.open);
    drawn.push(...stretches.filter(({ stretch }) => result.placed.includes(stretch)).map(({ closure }) => closure));
  }
  return { closedTaxiways: closed, openTaxiways: open, drawn };
}

/**
 * What the map colours as closed. Only a closure in force now, for everyone, of a whole runway, a whole taxiway or a
 * stretch between two places the map has. Everything else comes back as undrawn, to be told in words.
 */
export function closedGround(closures: ReportedClosure[], runways: Runway[], ground: Ground): ClosedGround {
  const drawable = closures.filter(isFullClosure);
  const isAirportClosed = drawable.some(
    ({ facility, extent }) => facility === ClosureFacility.Airport && extent === ClosureExtent.Whole,
  );
  const named = drawable.filter(
    ({ facility, extent }) => facility === ClosureFacility.Runway && extent === ClosureExtent.Whole,
  );
  const names = new Set(named.map(({ name }) => closureName(name)));
  const known = new Set(runways.map(({ designator }) => closureName(designator)));
  const runwayIds = computeRunwayRibbons(runways)
    .filter(({ ends }) => isAirportClosed || ends.some(({ designator }) => names.has(closureName(designator))))
    .flatMap(({ ends }) => ends.map(({ id }) => id));
  const taxiways = isAirportClosed
    ? { closedTaxiways: ground.taxiways, openTaxiways: [], drawn: [] }
    : closedTaxiwaysOf(
        drawable.filter(({ facility }) => facility === ClosureFacility.Taxiway),
        ground,
      );
  const drawn = new Set([...named.filter(({ name }) => known.has(closureName(name))), ...taxiways.drawn]);

  return {
    runwayIds,
    closedTaxiways: taxiways.closedTaxiways,
    openTaxiways: taxiways.openTaxiways,
    undrawn: closures.filter((closure) => !drawn.has(closure)),
  };
}
