import type L from "leaflet";
import { Fragment, useMemo, useState } from "react";
import { Polygon, Polyline, useMap, useMapEvents } from "react-leaflet";
import { CENTERLINES_ZOOM_THRESHOLD } from "~/features/airport-map/components/chartZooms";
import { PrecisePolyline } from "~/features/airport-map/components/PrecisePolyline";
import { chartRunways } from "~/features/airport-map/model/calculation/chartRunway.calculation";
import { NUMBER_HEIGHT_M, NUMBER_STROKE_M } from "~/features/airport-map/model/calculation/runwayNumbers.calculation";
import { RUNWAY_STATUS_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { RunwayPaint } from "~/features/flight/components/Map/Element/RunwayPaint";
import type { Runway } from "~/features/runway";
import { runwaySurfaceClass } from "~/features/runway/model/mapper/runwaySurfaceClass.mapper";
import { metersPerPixel, metersToDashArray } from "~/shared/lib/mapScale";

type Props = {
  runways: Runway[];
  closedRunwayIds: string[];
  confirmedRunwayIds: string[];
  flightRunwayIds: string[];
  inUseRunwayIds: string[];
  selectedRunwayId?: string | null;
  onSelectClosed?: (ends: Runway[], position: L.LatLng) => void;
};

const CENTERLINE_STRIPE_M = 30;
const CENTERLINE_GAP_M = 20;
const VISIBLE_MARK_DEVICE_PX = 2;
const VISIBLE_NUMBER_PX = 8;
const EASY_TO_HIT_PX = 16;
const OUTLINE_PX = 3;

export function ChartRunways({
  runways,
  closedRunwayIds,
  confirmedRunwayIds,
  flightRunwayIds,
  inUseRunwayIds,
  selectedRunwayId = null,
  onSelectClosed,
}: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const drawn = useMemo(() => chartRunways(runways), [runways]);

  const closedRibbons = drawn
    .map(({ ribbon }) => ribbon)
    .filter(({ ends }) => ends.some(({ id }) => closedRunwayIds.includes(id)));

  return (
    <>
      {closedRibbons
        .filter(({ ends }) => ends.some(({ id }) => id === selectedRunwayId))
        .map((ribbon) => (
          <Polygon
            key={`${ribbon.key}-outline`}
            pane={RUNWAY_STATUS_PANE.name}
            positions={ribbon.polygon}
            className="chart-closed-outline"
            interactive={false}
            pathOptions={{ fill: false, weight: OUTLINE_PX * 2 }}
          />
        ))}
      {drawn.map(({ ribbon }) => (
        <Polygon
          key={ribbon.key}
          positions={ribbon.polygon}
          className="rw-casing"
          interactive={false}
          pathOptions={{ fill: false }}
        />
      ))}
      {drawn.map(({ ribbon }) => {
        const isOneOf = (ids: string[]) => ribbon.ends.some(({ id }) => ids.includes(id));
        const surface = runwaySurfaceClass(
          isOneOf(closedRunwayIds),
          isOneOf(confirmedRunwayIds),
          isOneOf(flightRunwayIds),
          isOneOf(inUseRunwayIds),
        );
        return (
          <Polygon
            key={`${ribbon.key}-${surface}`}
            positions={ribbon.polygon}
            className={surface}
            interactive={false}
            pathOptions={{ stroke: false }}
          />
        );
      })}
      {drawn.map(({ ribbon, sizes, numberScale, centerlines, numberStrokes, ...paint }) => {
        const latitude = ribbon.centerline[0][0];
        const scale = metersPerPixel(latitude, zoom);
        const shows = (metres: number) => (metres / scale) * window.devicePixelRatio >= VISIBLE_MARK_DEVICE_PX;
        const stripes = [
          ...(shows(sizes.thresholdStripeLength) ? paint.thresholdBars : []),
          ...(shows(sizes.aimingPoint) ? paint.touchdownBars : []),
          ...(shows(sizes.displacedBar) ? paint.displacedBars : []),
        ];
        const chevrons = shows(sizes.thresholdStripeLength) ? paint.chevrons : [];

        return (
          <Fragment key={ribbon.key}>
            {zoom >= CENTERLINES_ZOOM_THRESHOLD && centerlines.length > 0 && (
              <Polyline
                positions={centerlines}
                className="rw-centerline"
                interactive={false}
                pathOptions={{
                  fill: false,
                  dashArray: metersToDashArray(latitude, zoom, CENTERLINE_STRIPE_M, CENTERLINE_GAP_M),
                }}
              />
            )}
            {(NUMBER_HEIGHT_M * numberScale) / scale >= VISIBLE_NUMBER_PX && (
              <PrecisePolyline
                positions={numberStrokes}
                className="chart-runway-number"
                fill={false}
                interactive={false}
                pathOptions={{ weight: (NUMBER_STROKE_M * numberScale) / scale, lineCap: "butt", lineJoin: "miter" }}
              />
            )}
            {stripes.length + chevrons.length > 0 && (
              <RunwayPaint
                polygon={ribbon.polygon}
                layers={[
                  { key: "chevrons", className: "rw-chevron", rings: chevrons },
                  { key: "stripes", className: "rw-marking", rings: stripes },
                ]}
              />
            )}
          </Fragment>
        );
      })}
      {onSelectClosed !== undefined &&
        closedRibbons.map((ribbon) => (
          <Polyline
            key={`${ribbon.key}-hit`}
            positions={ribbon.centerline}
            className="chart-closed-hit"
            pathOptions={{
              fill: false,
              weight: Math.max(EASY_TO_HIT_PX, ribbon.width / metersPerPixel(ribbon.centerline[0][0], zoom)),
            }}
            eventHandlers={{ click: ({ latlng }) => onSelectClosed(ribbon.ends, latlng) }}
          />
        ))}
    </>
  );
}
