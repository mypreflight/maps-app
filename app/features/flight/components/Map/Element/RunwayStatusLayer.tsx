import L from "leaflet";
import { Fragment, useMemo, useState } from "react";
import { Marker, Polygon, useMap, useMapEvents } from "react-leaflet";
import type { RunwayAtisState, RunwaysInUse } from "~/features/airport/model/atis.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { RUNWAY_STATUS_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import {
  RUNWAY_MARKINGS_ZOOM_THRESHOLD,
  RUNWAY_ZOOM_THRESHOLD,
} from "~/features/flight/components/Map/Element/zoomThresholds";
import type { Runway } from "~/features/runway";
import {
  BADGE_OFFSET_PX,
  BADGE_RADIUS_PX,
  badgeScale,
} from "~/features/runway/model/calculation/runwayBadge.calculation";
import { uprightRotation } from "~/features/runway/model/calculation/runwayMarkings.calculation";
import { computeRunwayRibbons, ribbonOutline } from "~/features/runway/model/calculation/runwayPairs.calculation";
import { runwayCourse } from "~/features/runway/model/mapper/runwayCourse.mapper";
import type { RunwayRibbon } from "~/features/runway/model/runwayPairs.model";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import { pointAtDistance } from "~/shared/lib/greatCircle";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  runways: Runway[];
  runwaysInUse: RunwaysInUse;
  closedRunwayIds: string[];
  atis: RunwayAtisState;
  confirmedRunwayIds?: string[];
  flightRunwayIds?: string[];
  paintsNumbers?: boolean;
  pickedRunwayId?: string | null;
  onSelectRunway?: (runway: Runway, position: L.LatLng) => void;
};

type EndState = "closed" | "in-use" | "idle" | "unknown";

type EndBadgeProps = {
  position: L.LatLng;
  designator: string;
  course: string;
  state: EndState;
  isPicked: boolean;
  rotation: number;
  scale: number;
  onSelect?: (position: L.LatLng) => void;
};

type ScreenSegment = [L.Point, L.Point];

type RunwayOnScreen = {
  ribbon: RunwayRibbon;
  centreline: ScreenSegment;
  halfWidthPx: number;
  badges: [L.Point, L.Point] | null;
  scale: number;
  labelRun: ScreenSegment | null;
  fontSize: number;
  numbers: L.Point[];
  numberReach: number;
};

type RunwayOutline = {
  positions: [number, number][];
  weight: number;
};

type PlacedLabel = {
  span: ScreenSegment;
  halfHeight: number;
};

type LengthPlacement = {
  centre: L.Point;
  beside: boolean;
};

type RunwayTint = "asphalt" | "closed" | "confirmed" | "flight" | "in-use";

type LengthLabelProps = {
  position: L.LatLng;
  length: number;
  tint: RunwayTint;
  beside: boolean;
  rotation: number;
  fontSize: number;
};

const CLOSED_BADGE_EXTRA_OFFSET_PX = 6;
const BADGE_INSET_PX = 24;
const BADGE_MIN_GAP_PX = 52;
const NARROWEST_OUTLINE_GAP_PX = 1.75;
const WIDEST_OUTLINE_GAP_PX = 3;
const OUTLINE_GAP_SHARE = 0.07;
const THINNEST_OUTLINE_PX = 1.25;
const THICKEST_OUTLINE_PX = 3;
const OUTLINE_WIDTH_SHARE = 0.055;
const FEET_PER_METRE = 3.28084;
const LENGTH_LABEL_INSET_PX = 48;
const LENGTH_LABEL_GAP_PX = 4;
const NUMBER_ZONE_M = 58;
const LENGTH_LABEL_STOPS = [0.5, 0.38, 0.62, 0.26, 0.74, 0.14, 0.86];
const MONO_CHARACTER_EM = 0.6;
const SMALL_TEXT_EM = 0.72;
const LABEL_PADDING_EM = 0.7;
const LABEL_HALF_HEIGHT_EM = 0.65;
const LABEL_FITS_RUNWAY_SHARE = 0.85;
const LENGTH_LABEL_WIDTH_SHARE = 0.36;
const LARGEST_LENGTH_FONT_PX = 48;

function bearingBetween(from: [number, number], to: [number, number]): number {
  const meanLatitude = (((from[0] + to[0]) / 2) * Math.PI) / 180;
  const east = (to[1] - from[1]) * Math.cos(meanLatitude);
  const north = to[0] - from[0];

  return Math.atan2(east, north);
}

function isInUse(runway: Runway, runwaysInUse: RunwaysInUse): boolean {
  return runwaysInUse.arrival.includes(runway.id) || runwaysInUse.departure.includes(runway.id);
}

function outlineClass(closed: boolean, flown: boolean): string {
  if (closed) {
    return "rw-status rw-status--closed";
  }

  return flown ? "rw-status rw-status--flight" : "rw-status rw-status--in-use";
}

function endState(runway: Runway, closed: boolean, atis: RunwayAtisState, runwaysInUse: RunwaysInUse): EndState {
  if (closed) {
    return "closed";
  }
  if (atis === "missing") {
    return "unknown";
  }
  if (atis === "not-read") {
    return "idle";
  }

  return isInUse(runway, runwaysInUse) ? "in-use" : "idle";
}

function courseRotation(outward: number): number {
  return ((outward * 180) / Math.PI + 180) % 360;
}

function lengthFontSize(zoom: number, runwayWidthPx: number): number {
  const byZoom = Math.min(22, 11 + Math.max(0, zoom - RUNWAY_MARKINGS_ZOOM_THRESHOLD) * 4);

  return Math.min(LARGEST_LENGTH_FONT_PX, Math.max(byZoom, runwayWidthPx * LENGTH_LABEL_WIDTH_SHARE));
}

function clipToView(map: L.Map, a: L.Point, b: L.Point, inset: number): [L.Point, L.Point] | null {
  const size = map.getSize();
  if (size.x <= inset * 2 || size.y <= inset * 2) {
    return null;
  }
  const visible = L.LineUtil.clipSegment(a, b, L.bounds([inset, inset], [size.x - inset, size.y - inset]));

  return visible === false ? null : visible;
}

function endBadgeCentres(
  map: L.Map,
  [start, end]: ScreenSegment,
  offset: number,
  scale: number,
): [L.Point, L.Point] | null {
  const length = start.distanceTo(end);
  if (length === 0) {
    return null;
  }
  const along = end.subtract(start).divideBy(length);
  const visible = clipToView(
    map,
    start.subtract(along.multiplyBy(offset)),
    end.add(along.multiplyBy(offset)),
    BADGE_INSET_PX * scale,
  );
  if (visible === null || visible[0].distanceTo(visible[1]) < BADGE_MIN_GAP_PX * scale) {
    return null;
  }

  return visible;
}

function pointToSegment(point: L.Point, [a, b]: ScreenSegment): number {
  const ab = b.subtract(a);
  const lengthSquared = ab.x * ab.x + ab.y * ab.y;
  if (lengthSquared === 0) {
    return point.distanceTo(a);
  }
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * ab.x + (point.y - a.y) * ab.y) / lengthSquared));

  return point.distanceTo(a.add(ab.multiplyBy(t)));
}

function turn(from: L.Point, to: L.Point, point: L.Point): number {
  return (to.x - from.x) * (point.y - from.y) - (to.y - from.y) * (point.x - from.x);
}

function segmentDistance(first: ScreenSegment, second: ScreenSegment): number {
  const [a, b] = first;
  const [c, d] = second;
  if (turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0) {
    return 0;
  }

  return Math.min(
    pointToSegment(a, second),
    pointToSegment(b, second),
    pointToSegment(c, first),
    pointToSegment(d, first),
  );
}

function lengthText(length: number): string {
  return `${Math.round(length)}m`;
}

function feetText(length: number): string {
  return `${Math.round(length * FEET_PER_METRE)}'`;
}

function labelHalfLength(length: number, fontSize: number): number {
  const ems =
    (lengthText(length).length + 1) * MONO_CHARACTER_EM +
    feetText(length).length * MONO_CHARACTER_EM * SMALL_TEXT_EM +
    LABEL_PADDING_EM;

  return (ems * fontSize) / 2;
}

function labelSpan([a, b]: ScreenSegment, stop: number, halfLength: number): ScreenSegment | null {
  const length = a.distanceTo(b);
  const along = length * stop;
  if (along - halfLength < 0 || along + halfLength > length) {
    return null;
  }
  const unit = b.subtract(a).divideBy(length);

  return [a.add(unit.multiplyBy(along - halfLength)), a.add(unit.multiplyBy(along + halfLength))];
}

function aboveRunway([a, b]: ScreenSegment): L.Point {
  const along = b.subtract(a).divideBy(a.distanceTo(b));
  const reading = along.x < 0 || (along.x === 0 && along.y > 0) ? along.multiplyBy(-1) : along;

  return L.point(reading.y, -reading.x);
}

function numberCentres({ centerline: [head, tail], ends }: RunwayRibbon): [number, number][] {
  const inbound = [bearingBetween(head, tail), bearingBetween(tail, head)];
  return ends.map(({ displace }, index) =>
    pointAtDistance([head, tail][index], inbound[index], (displace ?? 0) + NUMBER_ZONE_M),
  );
}

function placeLengthLabels(runways: RunwayOnScreen[]): Map<string, LengthPlacement> {
  const placed: PlacedLabel[] = [];
  const positions = new Map<string, LengthPlacement>();

  for (const runway of runways) {
    const run = runway.labelRun;
    if (run === null) {
      continue;
    }
    const length = runway.ribbon.ends[0].length;
    const halfLength = labelHalfLength(length, runway.fontSize);
    const halfHeight = runway.fontSize * LABEL_HALF_HEIGHT_EM;
    const beside = halfHeight * 2 > runway.halfWidthPx * 2 * LABEL_FITS_RUNWAY_SHARE;
    const lift = aboveRunway(run).multiplyBy(beside ? runway.halfWidthPx + halfHeight + LENGTH_LABEL_GAP_PX : 0);
    const clearOfLabels = (span: ScreenSegment) =>
      placed.every((other) => segmentDistance(span, other.span) > halfHeight + other.halfHeight + LENGTH_LABEL_GAP_PX);
    const clearOfBadges = (span: ScreenSegment) =>
      runways.every(
        (other) =>
          other.badges === null ||
          other.badges.every((centre) => pointToSegment(centre, span) > BADGE_RADIUS_PX * other.scale + halfHeight),
      );
    const clearOfRunways = (span: ScreenSegment) =>
      runways.every(
        (other) =>
          other === runway ||
          segmentDistance(span, other.centreline) > other.halfWidthPx + halfHeight + LENGTH_LABEL_GAP_PX,
      );
    const clearOfNumbers = (span: ScreenSegment) =>
      beside ||
      runway.numbers.every((centre) => pointToSegment(centre, span) > runway.numberReach + LENGTH_LABEL_GAP_PX);
    const candidates = LENGTH_LABEL_STOPS.map((stop) => labelSpan(run, stop, halfLength))
      .filter((span): span is ScreenSegment => span !== null)
      .map((span): ScreenSegment => [span[0].add(lift), span[1].add(lift)])
      .filter((span) => clearOfLabels(span) && clearOfBadges(span));
    const readable = candidates.filter(clearOfNumbers);
    const span = readable.find(clearOfRunways) ?? readable[0] ?? candidates[0];
    if (span === undefined) {
      continue;
    }
    placed.push({ span, halfHeight });
    positions.set(runway.ribbon.key, { centre: span[0].add(span[1]).divideBy(2), beside });
  }

  return positions;
}

function RunwayEndBadge({ position, designator, course, state, isPicked, rotation, scale, onSelect }: EndBadgeProps) {
  const icon = useMemo(() => {
    const status = state === "closed" ? '<span class="map-runway-end__status">CLSD</span>' : "";

    return L.divIcon({
      className: "map-marker",
      iconSize: [0, 0],
      iconAnchor: [0, 0],
      html: `<span class="map-runway-end map-runway-end--${state}${isPicked ? " map-runway-end--picked" : ""}" style="transform: translate(-50%, -50%) rotate(${rotation.toFixed(1)}deg) scale(${scale.toFixed(2)})"><span class="map-runway-end__designator">${escapeHtml(designator)}</span><span class="map-runway-end__course">${escapeHtml(course)}</span>${status}</span>`,
    });
  }, [designator, course, state, isPicked, rotation, scale]);

  return (
    <Marker
      position={position}
      icon={icon}
      title={`Runway ${designator}`}
      interactive={onSelect !== undefined}
      keyboard={onSelect !== undefined}
      zIndexOffset={isPicked || state === "in-use" || state === "closed" ? 500 : 0}
      eventHandlers={onSelect === undefined ? undefined : { click: () => onSelect(position) }}
    />
  );
}

function runwayTint(closed: boolean, confirmed: boolean, flown: boolean, inUse: boolean): RunwayTint {
  if (closed) {
    return "closed";
  }
  if (confirmed) {
    return "confirmed";
  }
  if (flown) {
    return "flight";
  }

  return inUse ? "in-use" : "asphalt";
}

function RunwayLengthLabel({ position, length, tint, beside, rotation, fontSize }: LengthLabelProps) {
  const icon = useMemo(
    () =>
      L.divIcon({
        className: "map-marker",
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        html: `<span class="map-runway-length map-runway-length--${tint}${beside ? " map-runway-length--beside" : ""}" style="font-size: ${fontSize.toFixed(1)}px; transform: translate(-50%, -50%) rotate(${rotation.toFixed(1)}deg)">${lengthText(length)} <small>${feetText(length)}</small></span>`,
      }),
    [length, tint, beside, rotation, fontSize],
  );

  return <Marker position={position} icon={icon} interactive={false} keyboard={false} />;
}

export function RunwayStatusLayer({
  runways,
  runwaysInUse,
  closedRunwayIds,
  atis,
  confirmedRunwayIds = [],
  flightRunwayIds = [],
  paintsNumbers = false,
  pickedRunwayId = null,
  onSelectRunway,
}: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  const [, setViewChanges] = useState(0);
  const ribbons = useMemo(() => computeRunwayRibbons(runways), [runways]);
  const outlines = useMemo(
    () =>
      new Map(
        ribbons.map((ribbon) => {
          const metresPerPx = metersPerPixel(ribbon.centerline[0][0], zoom);
          const widthPx = ribbon.ends[0].width / metresPerPx;
          const weight = Math.min(THICKEST_OUTLINE_PX, Math.max(THINNEST_OUTLINE_PX, widthPx * OUTLINE_WIDTH_SHARE));
          const gap = Math.min(WIDEST_OUTLINE_GAP_PX, Math.max(NARROWEST_OUTLINE_GAP_PX, widthPx * OUTLINE_GAP_SHARE));
          const outline: RunwayOutline = {
            positions: ribbonOutline(ribbon, metresPerPx * (gap + weight / 2)),
            weight,
          };
          return [ribbon.key, outline];
        }),
      ),
    [ribbons, zoom],
  );
  const redraw = () => setViewChanges((count) => count + 1);

  useMapEvents({
    move: redraw,
    resize: redraw,
    zoomend: () => setZoom(map.getZoom()),
  });

  const onScreen: RunwayOnScreen[] = ribbons.map((ribbon) => {
    const [head, tail] = ribbon.centerline;
    const closed = ribbon.ends.some(({ id }) => closedRunwayIds.includes(id));
    const widthPx = ribbon.ends[0].width / metersPerPixel(head[0], zoom);
    const scale = badgeScale(zoom, widthPx);
    const offset = (closed ? BADGE_OFFSET_PX + CLOSED_BADGE_EXTRA_OFFSET_PX : BADGE_OFFSET_PX) * scale;
    const centreline: ScreenSegment = [map.latLngToContainerPoint(head), map.latLngToContainerPoint(tail)];

    return {
      ribbon,
      centreline,
      halfWidthPx: widthPx / 2,
      badges: endBadgeCentres(map, centreline, offset, scale),
      scale,
      labelRun:
        zoom >= RUNWAY_ZOOM_THRESHOLD ? clipToView(map, centreline[0], centreline[1], LENGTH_LABEL_INSET_PX) : null,
      fontSize: lengthFontSize(zoom, widthPx),
      numbers: paintsNumbers ? numberCentres(ribbon).map((position) => map.latLngToContainerPoint(position)) : [],
      numberReach: NUMBER_ZONE_M / metersPerPixel(head[0], zoom),
    };
  });
  const labels = placeLengthLabels(onScreen);

  return (
    <>
      <AirportPaneLayer pane={RUNWAY_STATUS_PANE}>
        {ribbons.map((ribbon) => {
          const closed = ribbon.ends.some(({ id }) => closedRunwayIds.includes(id));
          const inUse = !closed && ribbon.ends.some((end) => isInUse(end, runwaysInUse));
          const outline = outlines.get(ribbon.key);
          const confirmed = ribbon.ends.some(({ id }) => confirmedRunwayIds.includes(id));

          const flown = !confirmed && ribbon.ends.some(({ id }) => flightRunwayIds.includes(id));

          if (outline === undefined || !(closed || inUse || confirmed || flown)) {
            return null;
          }

          return (
            <Polygon
              key={`${ribbon.key}-${outlineClass(closed, flown)}`}
              positions={outline.positions}
              className={outlineClass(closed, flown)}
              interactive={false}
              pathOptions={{ fill: false, weight: outline.weight }}
            />
          );
        })}
      </AirportPaneLayer>
      {onScreen.map(({ ribbon, badges, scale, fontSize }) => {
        const closed = ribbon.ends.some(({ id }) => closedRunwayIds.includes(id));
        const [head, tail] = ribbon.centerline;
        const label = labels.get(ribbon.key);
        const pavementEnds = [
          { runway: ribbon.ends[0], centre: badges?.[0], outward: bearingBetween(tail, head) },
          { runway: ribbon.ends[1], centre: badges?.[1], outward: bearingBetween(head, tail) },
        ];

        return (
          <Fragment key={ribbon.key}>
            {label !== undefined && (
              <RunwayLengthLabel
                position={map.containerPointToLatLng(label.centre)}
                beside={label.beside}
                length={ribbon.ends[0].length}
                tint={runwayTint(
                  closed,
                  ribbon.ends.some(({ id }) => confirmedRunwayIds.includes(id)),
                  ribbon.ends.some(({ id }) => flightRunwayIds.includes(id)),
                  ribbon.ends.some((end) => isInUse(end, runwaysInUse)),
                )}
                rotation={uprightRotation(head, tail)}
                fontSize={fontSize}
              />
            )}
            {pavementEnds.map(({ runway, centre, outward }) =>
              runway === undefined || centre === undefined ? null : (
                <RunwayEndBadge
                  key={runway.id}
                  position={map.containerPointToLatLng(centre)}
                  designator={runway.designator}
                  course={runwayCourse(runway)}
                  state={endState(runway, closed, atis, runwaysInUse)}
                  isPicked={runway.id === pickedRunwayId}
                  rotation={courseRotation(outward)}
                  scale={scale}
                  onSelect={onSelectRunway === undefined ? undefined : (at) => onSelectRunway(runway, at)}
                />
              ),
            )}
          </Fragment>
        );
      })}
    </>
  );
}
