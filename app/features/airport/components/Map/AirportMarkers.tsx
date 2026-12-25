import L from "leaflet";
import { memo, useDeferredValue, useLayoutEffect, useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { type LabelSide, placeLabels } from "~/features/airport/model/calculation/airportLabels.calculation";
import {
  AERODROME_TYPES,
  airportIcon,
  iconGrowth,
  significanceRank,
} from "~/features/airport/model/calculation/airportSignificance.calculation";
import { AIRPORT_CODES_FROM_ZOOM } from "~/features/airport/model/mapProjection.model";
import { airportIconHtml } from "~/features/airport/model/mapper/airportIcon.mapper";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import "~/shared/lib/turnedLabels";

type Props = {
  airports: AirportMarker[];
  drawnId: string | null;
  onOpen: (airport: AirportMarker) => void;
};

type PointProps = {
  airport: AirportMarker;
  labelSide: LabelSide | null;
  isDrawn: boolean;
  onClick: (event: L.LeafletMouseEvent, airport: AirportMarker) => void;
};

const TARGET_SIZE = 32;
const NAMES_FROM_ZOOM = 9;
const NO_LABELS = new Map<string, LabelSide>();
/** Leaflet stacks markers by how far down the map they are, so a step has to be longer than any map is tall. */
const STACKING_STEP = 100_000;

function stackingOf(airport: AirportMarker): number {
  return (AERODROME_TYPES.length - significanceRank(airport)) * STACKING_STEP;
}

function markerIcon(airport: AirportMarker, labelSide: LabelSide | null, isDrawn: boolean): L.DivIcon {
  const { icaoCode, name } = airport;
  const icon = airportIcon(airport);
  const label = `<span class="chart-far-label airport-marker-label airport-marker-label-${labelSide}" style="--near:${icon.near}"><span class="chart-far-label__code">${escapeHtml(icaoCode)}</span><span class="chart-far-label__name">${escapeHtml(name)}</span></span>`;
  return L.divIcon({
    className: `airport-marker${isDrawn ? " airport-marker-drawn" : ""}`,
    html: `${airportIconHtml(icon)}${labelSide === null ? "" : label}`,
    iconSize: [TARGET_SIZE, TARGET_SIZE],
  });
}

const AirportPoint = memo(function AirportPoint({ airport, labelSide, isDrawn, onClick }: PointProps) {
  const { latitude, longitude } = airport.location;
  const position = useMemo((): L.LatLngTuple => [latitude, longitude], [latitude, longitude]);
  const icon = useMemo(() => markerIcon(airport, labelSide, isDrawn), [airport, labelSide, isDrawn]);
  const handlers = useMemo(
    () => ({ click: (event: L.LeafletMouseEvent) => onClick(event, airport) }),
    [airport, onClick],
  );
  return (
    <Marker
      position={position}
      icon={icon}
      zIndexOffset={stackingOf(airport)}
      keyboard={false}
      title={`${airport.icaoCode} ${airport.name}`}
      eventHandlers={handlers}
    />
  );
});

/** A keyboard and a screen reader reach every airport through the search, so the markers stay out of the tab order. */
export function AirportMarkers({ airports, drawnId, onOpen }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  const growth = iconGrowth(zoom);
  useLayoutEffect(() => {
    map.getContainer().style.setProperty("--airport-icon-growth", String(growth));
  }, [map, growth]);

  const labelsZoom = useDeferredValue(zoom);
  const labelSides = useMemo(() => {
    if (labelsZoom < AIRPORT_CODES_FROM_ZOOM) return NO_LABELS;
    const placed = airports.map((airport) => {
      const { x, y } = map.project([airport.location.latitude, airport.location.longitude], labelsZoom);
      return { airport, x, y };
    });
    return placeLabels(placed, labelsZoom >= NAMES_FROM_ZOOM);
  }, [map, airports, labelsZoom]);

  const openClicked = useMemo(() => {
    return ({ originalEvent }: L.LeafletMouseEvent, clicked: AirportMarker) => {
      const isOnLabel =
        originalEvent.target instanceof Element && originalEvent.target.closest(".airport-marker-label");
      if (isOnLabel) {
        onOpen(clicked);
        return;
      }
      const at = map.mouseEventToContainerPoint(originalEvent);
      const distanceTo = ({ location }: AirportMarker) =>
        at.distanceTo(map.latLngToContainerPoint([location.latitude, location.longitude]));
      onOpen(airports.reduce((nearest, airport) => (distanceTo(airport) < distanceTo(nearest) ? airport : nearest)));
    };
  }, [map, airports, onOpen]);

  return airports.map((airport) => (
    <AirportPoint
      key={airport.id}
      airport={airport}
      labelSide={labelSides.get(airport.id) ?? null}
      isDrawn={airport.id === drawnId}
      onClick={openClicked}
    />
  ));
}
