import { type Map as GlMap, MercatorCoordinate, Point } from "maplibre-gl";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { airportsWithLabel } from "~/features/airport/model/calculation/airportLabels.calculation";
import {
  AIRPORT_CODES_FROM_ZOOM,
  GLOBE_FLATTENS_FROM_ZOOM,
  GLOBE_IS_FLAT_FROM_ZOOM,
} from "~/features/airport/model/mapProjection.model";
import { AIRPORT_DOTS } from "~/features/airport/model/mapper/globeStyle.mapper";
import { toLeafletZoom } from "~/shared/lib/basemapZoom";

const REACH = 16;
const TILE_SIZE = 512;
/** A place behind the globe is drawn where another one stands in front of it, so asking back gives the other one. */
const SAME_PLACE_DEGREES = 0.5;

function lngLat({ location }: AirportMarker): [number, number] {
  return [location.longitude, location.latitude];
}

/**
 * Where an airport's dot is drawn. While the globe flattens, MapLibre draws a blend of the round and the flat map but
 * answers `project` for the round one alone, which is several pixels off away from the middle.
 */
function dotAt(globe: GlMap, airport: AirportMarker): Point {
  const round = globe.project(lngLat(airport));
  const steps = GLOBE_IS_FLAT_FROM_ZOOM - GLOBE_FLATTENS_FROM_ZOOM;
  const flatness = (toLeafletZoom(globe.getZoom()) - GLOBE_FLATTENS_FROM_ZOOM) / steps;
  if (flatness <= 0 || flatness >= 1) return round;
  const middle = MercatorCoordinate.fromLngLat(globe.getCenter());
  const place = MercatorCoordinate.fromLngLat(lngLat(airport));
  const world = TILE_SIZE * 2 ** globe.getZoom();
  const { clientWidth, clientHeight } = globe.getContainer();
  const flat = new Point((place.x - middle.x) * world, (place.y - middle.y) * world)
    .rotate((-globe.getBearing() * Math.PI) / 180)
    .add(new Point(clientWidth / 2, clientHeight / 2));
  return round.mult(1 - flatness).add(flat.mult(flatness));
}

function facesUs(globe: GlMap, airport: AirportMarker): boolean {
  const { lat } = globe.unproject(globe.project(lngLat(airport)));
  return Math.abs(lat - airport.location.latitude) < SAME_PLACE_DEGREES;
}

function airportAt(globe: GlMap, airports: AirportMarker[], point: Point): AirportMarker | null {
  const [nearest] = airports
    .map((airport) => ({ airport, distance: dotAt(globe, airport).dist(point) }))
    .filter(({ airport, distance }) => distance <= REACH && facesUs(globe, airport))
    .sort((a, b) => a.distance - b.distance);
  return nearest?.airport ?? null;
}

function labelElement({ icaoCode }: AirportMarker, open: () => void): HTMLElement {
  const box = document.createElement("div");
  box.className = "airport-marker pointer-events-none absolute -top-4 -left-4 size-8";
  const label = document.createElement("span");
  label.className = "chart-far-label airport-marker-label pointer-events-auto cursor-pointer";
  const code = document.createElement("span");
  code.className = "chart-far-label__code";
  code.textContent = icaoCode;
  label.append(code);
  label.addEventListener("click", (event) => {
    event.stopPropagation();
    open();
  });
  box.append(label);
  return box;
}

type Label = {
  airport: AirportMarker;
  element: HTMLElement;
};

/** What the flat map's markers do: a dot opens its airport, tells its name, and has its code beside it from close by. */
export function bindGlobeAirports(
  globe: GlMap,
  airports: AirportMarker[],
  onOpen: (airport: AirportMarker) => void,
): () => void {
  const labels = new Map<string, Label>();
  const canvas = globe.getCanvas();
  let hoveredId: string | null = null;

  const point = (airport: AirportMarker | null) => {
    const id = airport?.id ?? null;
    if (id === hoveredId) return;
    const mark = (target: string | null, isHovered: boolean) => {
      if (target !== null && globe.getSource(AIRPORT_DOTS) !== undefined) {
        globe.setFeatureState({ source: AIRPORT_DOTS, id: target }, { isHovered });
      }
    };
    mark(hoveredId, false);
    mark(id, true);
    hoveredId = id;
    canvas.style.cursor = airport === null ? "" : "pointer";
    canvas.title = airport === null ? "" : `${airport.icaoCode} ${airport.name}`;
  };

  const moveLabels = () => {
    for (const { airport, element } of labels.values()) {
      const { x, y } = dotAt(globe, airport);
      element.style.transform = `translate(${x}px, ${y}px)`;
    }
  };

  const placeLabels = () => {
    const zoom = toLeafletZoom(globe.getZoom());
    const bounds = globe.getBounds();
    const near = zoom < AIRPORT_CODES_FROM_ZOOM ? [] : airports.filter((airport) => bounds.contains(lngLat(airport)));
    const placed = near.map((airport) => {
      const { x, y } = dotAt(globe, airport);
      return { airport, x, y };
    });
    const labelled = airportsWithLabel(placed, false);
    for (const [id, { element }] of labels) {
      if (labelled.has(id)) continue;
      element.remove();
      labels.delete(id);
    }
    for (const airport of near) {
      if (!labelled.has(airport.id) || labels.has(airport.id)) continue;
      const element = labelElement(airport, () => onOpen(airport));
      globe.getCanvasContainer().append(element);
      labels.set(airport.id, { airport, element });
    }
    moveLabels();
  };

  const subscriptions = [
    globe.on("click", (event) => {
      const airport = airportAt(globe, airports, event.point);
      if (airport !== null) onOpen(airport);
    }),
    globe.on("mousemove", (event) => point(airportAt(globe, airports, event.point))),
    globe.on("mouseout", () => point(null)),
    globe.on("move", moveLabels),
    globe.on("moveend", placeLabels),
  ];
  placeLabels();

  return () => {
    for (const subscription of subscriptions) subscription.unsubscribe();
    for (const { element } of labels.values()) element.remove();
    canvas.style.cursor = "";
    canvas.title = "";
  };
}
