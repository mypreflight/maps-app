import L from "leaflet";
import { useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { STOP_BARS_PANE } from "~/features/airport-map/components/chartPanes";
import { PrecisePolyline } from "~/features/airport-map/components/PrecisePolyline";
import { useViewBounds } from "~/features/airport-map/hooks/useViewBounds";
import { labelsWithRoom } from "~/features/airport-map/model/calculation/taxiwayLabels.calculation";
import type { HoldingPoint } from "~/features/airport-map/model/taxiway.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import { pointAtDistance } from "~/shared/lib/greatCircle";
import { metersPerPixel, metersToDashArray } from "~/shared/lib/mapScale";

type Props = {
  holdingPoints: HoldingPoint[];
};

const LINE_SPACING_M = 1.5;
const MIN_LINE_SPACING_PX = 2;
const LINE_TO_SPACING = 0.6;
const DASH_TO_SPACING = 1.6;
const ZOOM_THRESHOLD = 14;
const NAME_ZOOM_THRESHOLD = 16;
const DETAIL_ZOOM_THRESHOLD = 17;
const SIMPLE_LINE_PX = 2;
const SIMPLE_LINE_OFFSET = 1;
const FULL_HALF_WIDTH_M = 14;
const MIN_HALF_WIDTH_PX = 6;
const NAME_GAP_PX = 10;

type Marking = {
  key: string;
  lines: L.LatLngTuple[][];
  className: string;
  width: number;
  dash?: string;
};

function nameIcon(ref: string) {
  return new L.DivIcon({
    html: `<div class="map-runway-anchor"><span class="chart-stop-name">${escapeHtml(ref)}</span></div>`,
    className: "map-marker",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

type StopName = {
  key: string;
  position: L.LatLngTuple;
  icon: L.DivIcon;
};

type StopBars = {
  markings: Marking[];
  names: StopName[];
};

function drawStopBars(holdingPoints: HoldingPoint[], zoom: number): StopBars {
  if (zoom < ZOOM_THRESHOLD || holdingPoints.length === 0) return { markings: [], names: [] };
  const latitude = holdingPoints[0].position[0];
  const scale = metersPerPixel(latitude, zoom);
  const spacing = Math.max(LINE_SPACING_M, MIN_LINE_SPACING_PX * scale);
  const weight = (spacing * LINE_TO_SPACING) / scale;
  const dash = metersToDashArray(latitude, zoom, spacing * DASH_TO_SPACING, spacing);
  const stretch = Math.max(1, (MIN_HALF_WIDTH_PX * scale) / FULL_HALF_WIDTH_M);
  const line = ({ position, bearing, left, right }: HoldingPoint, towardsRunway: number) => {
    const middle = pointAtDistance(position, bearing, towardsRunway * spacing);
    return [
      pointAtDistance(middle, bearing + 90, right * stretch),
      pointAtDistance(middle, bearing - 90, left * stretch),
    ];
  };
  const runwayStops = holdingPoints.filter(({ kind }) => kind !== "intermediate");
  const intermediate = holdingPoints.filter(({ kind }) => kind === "intermediate");
  const stopNames = labelsWithRoom(
    runwayStops.flatMap(({ id, ref, position, bearing, left, right }) => {
      if (ref === null) return [];
      const reach = Math.max(left, right) + NAME_GAP_PX * scale;
      const [latitudeAt, longitudeAt] = pointAtDistance(position, bearing + (left > right ? -90 : 90), reach);
      return [{ key: String(id), ref, length: 0, position: [latitudeAt, longitudeAt] as L.LatLngTuple }];
    }),
    scale,
  );
  const isDetailed = zoom >= DETAIL_ZOOM_THRESHOLD;
  const simpleBars = [
    {
      key: "simple-backing",
      lines: runwayStops.map((stop) => line(stop, 0)),
      className: "chart-stop-backing",
      width: SIMPLE_LINE_PX * 3,
    },
    {
      key: "simple",
      lines: runwayStops.flatMap((stop) => [line(stop, -SIMPLE_LINE_OFFSET), line(stop, SIMPLE_LINE_OFFSET)]),
      className: "chart-stop",
      width: SIMPLE_LINE_PX,
    },
  ];
  const fullBars = [
    {
      key: "backing",
      lines: runwayStops.map((stop) => line(stop, 0)),
      className: "chart-stop-backing",
      width: (spacing * 4) / scale,
    },
    {
      key: "solid",
      lines: runwayStops.flatMap((stop) => [line(stop, -1.5), line(stop, -0.5)]),
      className: "chart-stop",
      width: weight,
    },
    {
      key: "dashed",
      lines: runwayStops.flatMap((stop) => [line(stop, 0.5), line(stop, 1.5)]),
      className: "chart-stop",
      width: weight,
      dash,
    },
  ];
  const markings: Marking[] = [
    ...(isDetailed ? fullBars : simpleBars),
    {
      key: "intermediate",
      lines: intermediate.map((stop) => line(stop, 0)),
      className: "chart-stop",
      width: weight,
      dash,
    },
  ];
  const names =
    zoom < NAME_ZOOM_THRESHOLD
      ? []
      : stopNames.map(({ key, ref, position }) => ({ key, position, icon: nameIcon(ref) }));
  return { markings, names };
}

export function HoldingPointLines({ holdingPoints }: Props) {
  const map = useMap();
  const view = useViewBounds();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const { markings, names } = useMemo(() => drawStopBars(holdingPoints, zoom), [holdingPoints, zoom]);
  if (markings.length === 0) return null;

  return (
    <AirportPaneLayer pane={STOP_BARS_PANE}>
      {markings.map(({ key, lines, className, width, dash: dashArray }) => (
        <PrecisePolyline
          key={key}
          positions={lines}
          className={className}
          fill={false}
          interactive={false}
          lineCap="butt"
          pathOptions={{ weight: width, dashArray }}
        />
      ))}
      {names
        .filter(({ position }) => view.contains(position))
        .map(({ key, position, icon }) => (
          <Marker key={key} interactive={false} position={position} icon={icon} />
        ))}
    </AirportPaneLayer>
  );
}
