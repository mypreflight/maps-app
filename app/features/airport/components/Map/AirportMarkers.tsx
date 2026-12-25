import L from "leaflet";
import { memo, useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { airportsWithLabel } from "~/features/airport/model/calculation/airportLabels.calculation";
import { isFlagship } from "~/features/airport/model/calculation/airportSearch.calculation";
import { AIRPORT_CODES_FROM_ZOOM } from "~/features/airport/model/mapProjection.model";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import "~/shared/lib/turnedLabels";

type Props = {
  airports: AirportMarker[];
  drawnId: string | null;
  onOpen: (airport: AirportMarker) => void;
};

type PointProps = {
  airport: AirportMarker;
  hasLabel: boolean;
  isDrawn: boolean;
  onClick: (event: L.LeafletMouseEvent, airport: AirportMarker) => void;
};

const TARGET_SIZE = 32;
const NAMES_FROM_ZOOM = 9;
const NO_LABELS = new Set<string>();

function airportIcon(airport: AirportMarker, hasLabel: boolean, isDrawn: boolean): L.DivIcon {
  const { icaoCode, name } = airport;
  const label = `<span class="chart-far-label airport-marker-label"><span class="chart-far-label__code">${escapeHtml(icaoCode)}</span><span class="chart-far-label__name">${escapeHtml(name)}</span></span>`;
  return L.divIcon({
    className: `airport-marker${isFlagship(airport) ? " airport-marker-flagship" : ""}${isDrawn ? " airport-marker-drawn" : ""}`,
    html: `<span class="airport-marker-dot"></span>${hasLabel ? label : ""}`,
    iconSize: [TARGET_SIZE, TARGET_SIZE],
  });
}

const AirportPoint = memo(function AirportPoint({ airport, hasLabel, isDrawn, onClick }: PointProps) {
  const { latitude, longitude } = airport.location;
  const position = useMemo((): L.LatLngTuple => [latitude, longitude], [latitude, longitude]);
  const icon = useMemo(() => airportIcon(airport, hasLabel, isDrawn), [airport, hasLabel, isDrawn]);
  const handlers = useMemo(
    () => ({ click: (event: L.LeafletMouseEvent) => onClick(event, airport) }),
    [airport, onClick],
  );
  return (
    <Marker
      position={position}
      icon={icon}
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

  const labelled = useMemo(() => {
    if (zoom < AIRPORT_CODES_FROM_ZOOM) return NO_LABELS;
    const placed = airports.map((airport) => {
      const { x, y } = map.project([airport.location.latitude, airport.location.longitude], zoom);
      return { airport, x, y };
    });
    return airportsWithLabel(placed, zoom >= NAMES_FROM_ZOOM);
  }, [map, airports, zoom]);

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
      hasLabel={labelled.has(airport.id)}
      isDrawn={airport.id === drawnId}
      onClick={openClicked}
    />
  ));
}
