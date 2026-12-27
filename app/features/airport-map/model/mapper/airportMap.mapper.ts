import type { LatLngTuple } from "leaflet";
import type { AirportMap, AirportRecords } from "~/features/airport-map/model/airportMap.model";
import type { Apron } from "~/features/airport-map/model/apron.model";
import { apronNames } from "~/features/airport-map/model/calculation/airportNames.calculation";
import { centerOf } from "~/features/airport-map/model/calculation/areaCenter.calculation";
import { withBarReach } from "~/features/airport-map/model/calculation/holdingBars.calculation";
import { distanceToSegment, type Plane, planeAt } from "~/features/airport-map/model/calculation/plane.calculation";
import { joinStandLines, placeStandsAtLineEnds } from "~/features/airport-map/model/calculation/standLines.calculation";
import { gateNames, standNames } from "~/features/airport-map/model/calculation/standNames.calculation";
import { taxiwayPavement } from "~/features/airport-map/model/calculation/taxiwayPavement.calculation";
import { smoothTaxiways } from "~/features/airport-map/model/calculation/taxiwaySmoothing.calculation";
import { terminalNames } from "~/features/airport-map/model/calculation/terminalNames.calculation";
import type { DeicingPad } from "~/features/airport-map/model/deicingPad.model";
import type { Navaid } from "~/features/airport-map/model/navaid.model";
import type { Papi } from "~/features/airport-map/model/papi.model";
import type { Stopway } from "~/features/airport-map/model/stopway.model";
import type { RunwayStrip, Taxiway, TaxiwayColor } from "~/features/airport-map/model/taxiway.model";
import type {
  GroundApron,
  GroundDetail,
  GroundHoldingPoint,
  GroundNavaid,
  GroundPapi,
  GroundPosition,
  GroundStopway,
  GroundTaxiway,
} from "~/features/ground-detail/model/groundDetail.model";
import { computeRunwayRibbons } from "~/features/runway/model/calculation/runwayPairs.calculation";
import { DEFAULT_RUNWAY_WIDTH_M } from "~/features/runway/model/runway.model";
import type { RunwayRibbon } from "~/features/runway/model/runwayPairs.model";
import { initialBearing, pointAtDistance } from "~/shared/lib/greatCircle";

const PROBE_M = 15;
const UNNAMED_PAD = "De-icing";
const COLORS: TaxiwayColor[] = ["yellow", "blue", "orange", "green", "red"];

function toPosition([longitude, latitude]: GroundPosition): LatLngTuple {
  return [latitude, longitude];
}

function toPath(path: GroundPosition[]): LatLngTuple[] {
  return path.map(toPosition);
}

function partId(id: string, index: number): string {
  return index === 0 ? id : `${id}#${index}`;
}

function toTaxiway({ id, name, color, maxWingspan, oneWay, path }: GroundTaxiway): Taxiway {
  return {
    id,
    ref: name,
    color: COLORS.find((known) => known === color) ?? "yellow",
    maxWingspan,
    oneWay,
    path: toPath(path),
  };
}

function toApronParts({ id, name, isDeicingPad, outlines }: GroundApron): Apron[] {
  return outlines.map((outline, index) => ({
    id: partId(id, index),
    ref: isDeicingPad ? null : name,
    path: toPath(outline),
  }));
}

function toDeicingPads(aprons: GroundApron[]): DeicingPad[] {
  return aprons
    .filter(({ isDeicingPad }) => isDeicingPad)
    .flatMap((pad) =>
      toApronParts(pad).map(({ id, path }) => ({ id, name: pad.name ?? UNNAMED_PAD, path, center: centerOf(path) })),
    );
}

function metersToRunway(position: LatLngTuple, strips: RunwayStrip[], { toPoint }: Plane): number {
  return Math.min(...strips.map(({ from, to }) => distanceToSegment(toPoint(position), toPoint(from), toPoint(to))));
}

function toRunwaySide(point: GroundHoldingPoint, strips: RunwayStrip[]) {
  const { id, type, name, taxiway, bearing } = point;
  const position = toPosition(point.position);
  const plane = planeAt(position);
  const ahead = metersToRunway(pointAtDistance(position, bearing, PROBE_M), strips, plane);
  const behind = metersToRunway(pointAtDistance(position, bearing + 180, PROBE_M), strips, plane);
  return { id, kind: type, ref: name ?? taxiway, position, bearing: ahead <= behind ? bearing : (bearing + 180) % 360 };
}

function ribbonOf(designator: string | null, ribbons: RunwayRibbon[]): RunwayRibbon | null {
  return ribbons.find(({ ends }) => ends.some((end) => end.designator === designator)) ?? null;
}

function axisOf({ centerline: [start, end] }: RunwayRibbon): number {
  return initialBearing(start[0], start[1], end[0], end[1]);
}

function toPapis(papis: GroundPapi[], ribbons: RunwayRibbon[]): Papi[] {
  return papis.flatMap(({ id, runway, position }) => {
    const ribbon = ribbonOf(runway, ribbons);
    if (ribbon === null) return [];
    const at = toPosition(position);
    const axis = axisOf(ribbon);
    const [east, north] = planeAt(ribbon.centerline[0]).toPoint(at);
    const heading = (axis * Math.PI) / 180;
    const isRight = east * Math.cos(heading) - north * Math.sin(heading) > 0;
    return [{ id, designator: runway, position: at, outward: (axis + (isRight ? 90 : 270)) % 360 }];
  });
}

function toNavaid(
  { id, type, name, code, frequency, runway, position }: GroundNavaid,
  ribbons: RunwayRibbon[],
): Navaid {
  const ribbon = type === "localizer" ? ribbonOf(runway, ribbons) : null;
  return {
    id,
    kind: type,
    code: code ?? name,
    frequency: frequency?.replace(/\s*MHz$/i, "") ?? null,
    runway,
    bearing: ribbon === null ? null : axisOf(ribbon),
    position: toPosition(position),
  };
}

function toStopways({ id, width, path }: GroundStopway): Stopway[] {
  const first = path[0];
  const last = path[path.length - 1];
  return first === undefined || path.length < 2
    ? []
    : [{ id, width: width ?? DEFAULT_RUNWAY_WIDTH_M, path: [toPosition(first), toPosition(last)] }];
}

export function hasTaxiways({ taxiways }: GroundDetail): boolean {
  return taxiways.some(({ inUse }) => inUse);
}

export function toAirportMap(ground: GroundDetail, records: AirportRecords): AirportMap {
  const { runways, terminals, parkingPositions, gates } = records;
  const ribbons = computeRunwayRibbons(runways);
  const runwayStrips = ribbons.map(({ centerline: [from, to], ends, width }) => ({
    designators: ends.map(({ designator }) => designator),
    from,
    to,
    width,
  }));
  const taxiways = smoothTaxiways(ground.taxiways.filter(({ inUse }) => inUse).map(toTaxiway));
  const standLines = ground.standLines.map(({ id, name, path }) => ({ id, ref: name, path: toPath(path) }));
  const joinedStandLines = joinStandLines(smoothTaxiways(standLines), taxiways);
  const stands = placeStandsAtLineEnds(parkingPositions, joinedStandLines);
  const aprons = ground.aprons.flatMap(toApronParts);
  const terminalPaths = terminals.flatMap(({ shape }) =>
    shape ? [shape.map(({ latitude, longitude }): LatLngTuple => [latitude, longitude])] : [],
  );
  const buildings = ground.buildings.flatMap(({ id, type, outlines }) =>
    outlines.map((outline, index) => ({ id: partId(id, index), kind: type, path: toPath(outline) })),
  );
  const terminalBuildingPaths = buildings.filter(({ kind }) => kind === "terminal").map(({ path }) => path);
  return {
    stands,
    standNames: standNames(stands, joinedStandLines),
    gateNames: gateNames(gates),
    terminalNames: terminalNames(terminals),
    apronNames: apronNames(aprons, taxiways, [...terminalPaths, ...terminalBuildingPaths]),
    taxiways,
    pavement: taxiwayPavement(taxiways, runwayStrips),
    disusedPaths: ground.taxiways.filter(({ inUse }) => !inUse).map(({ path }) => toPath(path)),
    holdingPoints: withBarReach(ground.holdingPoints.map((point) => toRunwaySide(point, runwayStrips))),
    runwayStrips,
    standLines: joinedStandLines,
    aprons,
    deicingPads: toDeicingPads(ground.aprons),
    buildings,
    controlTowers: ground.controlTowers.map(({ id, position }) => ({ id, position: toPosition(position) })),
    jetBridges: ground.jetBridges.map(({ id, isMovable, path }) => ({ id, movable: isMovable, path: toPath(path) })),
    approachLights: ground.approachLights.map(({ id, color, position }) => ({
      id,
      color,
      position: toPosition(position),
    })),
    papis: toPapis(ground.papis, ribbons),
    windsocks: ground.windsocks.map(({ id, position }) => ({ id, position: toPosition(position) })),
    stopways: ground.stopways.flatMap(toStopways),
    navaids: ground.navaids.map((navaid) => toNavaid(navaid, ribbons)),
    construction: ground.construction.flatMap(({ id, type, paths }) =>
      paths.map((path, index) => ({ id: partId(id, index), kind: type, path: toPath(path) })),
    ),
  };
}
