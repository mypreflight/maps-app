import type { LatLng } from "leaflet";
import type { RunwaysInUse } from "~/features/airport/model/atis.model";
import {
  ClosureExtent,
  ClosureFacility,
  ClosureSourceKind,
  type GroundClosure,
  type ReportedClosure,
  type ReportedClosures,
} from "~/features/airport/model/closure.model";
import { closureName } from "~/features/airport/model/mapper/closureName.mapper";
import type { Runway } from "~/features/runway";

/** Closed now and for everyone, so the map colours it. A part is closed too, but only words can say which. */
export function isFullClosure({ isCertain, isLimited, extent }: ReportedClosure): boolean {
  return isCertain && !isLimited && extent !== ClosureExtent.Part;
}

function isAbout({ facility, name }: GroundClosure, kind: ClosureFacility, wanted: string): boolean {
  return facility === kind && closureName(name) === closureName(wanted);
}

export function closuresOf(closures: ReportedClosure[], kind: ClosureFacility, name: string): ReportedClosure[] {
  return closures.filter((closure) => closure.facility === ClosureFacility.Airport || isAbout(closure, kind, name));
}

/** Which end of a closed runway a click is about: the nearer one, unless only the other is said to be closed. */
export function closedEnd(closures: ReportedClosure[], ends: Runway[], clicked: LatLng): Runway | null {
  const metersTo = ({ coordinates }: Runway) => clicked.distanceTo([coordinates.latitude, coordinates.longitude]);
  const nearestFirst = ends.toSorted((one, other) => metersTo(one) - metersTo(other));

  return (
    nearestFirst.find(({ designator }) => closuresOf(closures, ClosureFacility.Runway, designator).length > 0) ??
    nearestFirst[0] ??
    null
  );
}

export function runwayClosers(closures: ReportedClosure[], designator: string): string[] {
  return closuresOf(closures, ClosureFacility.Runway, designator)
    .filter((closure) => isFullClosure(closure) && closure.extent === ClosureExtent.Whole)
    .map(({ source }) => source.name)
    .filter((name, index, all) => all.indexOf(name) === index);
}

/** What is left when the NOTAMs are put aside: only what the ATIS closes. */
export function countNotamClosures({ closures }: ReportedClosures): number {
  return closures.filter(({ source }) => source.kind === ClosureSourceKind.Notam).length;
}

export function withoutNotamClosures({ closures, unread }: ReportedClosures): ReportedClosures {
  return {
    closures: closures.filter(({ source }) => source.kind !== ClosureSourceKind.Notam),
    unread: unread.filter(({ kind }) => kind !== ClosureSourceKind.Notam),
    isMissingNotams: false,
  };
}

/** A closed runway is never one in use, also while its closure is hidden: hiding it takes away the red, not the reason. */
export function withoutClosedRunways({ arrival, departure }: RunwaysInUse, closedRunwayIds: string[]): RunwaysInUse {
  const isOpen = (id: string) => !closedRunwayIds.includes(id);

  return { arrival: arrival.filter(isOpen), departure: departure.filter(isOpen) };
}
