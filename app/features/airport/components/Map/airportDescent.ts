import L from "leaflet";
import type { Map as GlMap } from "maplibre-gl";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { type Glide, glideTowards } from "~/features/airport/model/calculation/glide.calculation";
import { DRAWN_FROM_ZOOM } from "~/features/airport/model/mapView.model";

export type Descent = {
  /** The airport is drawn, so the map can go all the way down to it. */
  land: (bounds: L.LatLngBounds) => void;
  /** Leaves the map where it is, without telling anyone. */
  cancel: () => void;
};

type DescentOptions = {
  airport: AirportMarker;
  fit: L.FitBoundsOptions;
  /** Someone took the map over on the way. */
  onCutShort: () => void;
  onLanded: () => void;
};

type Landing = {
  center: L.LatLng;
  zoom: number;
  /** The middle of the airport, which isn't the middle of the map when a panel lies over it. */
  middle: L.LatLng;
};

type MovingMap = L.Map & {
  _moveStart: (zoomChanged: boolean, noMoveStart: boolean) => void;
  _move: (center: L.LatLng, zoom: number) => void;
  _moveEnd: (zoomChanged: boolean) => void;
  _limitCenter: (center: L.LatLng, zoom: number, bounds?: L.LatLngBoundsExpression) => L.LatLng;
  _getBoundsCenterZoom: (bounds: L.LatLngBounds, options: L.FitBoundsOptions) => { center: L.LatLng; zoom: number };
};

const START_ZOOM = 4;
const LONGEST_WAIT_FOR_BASEMAP_S = 1.2;
/** A frame that took longer, or a tab in the background, holds the descent up instead of making it jump. */
const LONGEST_STEP_S = 1 / 30;
/** With no airport drawn a redraw only names the airports around, so it can come as often as under the wheel. */
const REDRAW_AFTER_LEVELS = 1.2;
/**
 * How far above the landing a drawn airport is drawn again: before its ground fades in, halfway, and once the map is
 * all but still, so that the names come up while it settles. Each one places every name again, which a large airport
 * feels, and shapes are only scaled in between.
 */
const REDRAWS_ABOVE_LANDING = [3, 1.4, 0.08];
const CLOSE_ENOUGH = 0.004;
const TAKES_OVER = ["pointerdown", "wheel", "keydown"] as const;
const HIDDEN_CLASS = "airport-map-hidden";

export function hideMap(map: L.Map, isHidden: boolean) {
  map.getContainer().classList.toggle(HIDDEN_CLASS, isHidden);
}

function isBasemapDrawn(map: L.Map): boolean {
  let isDrawn = false;
  map.eachLayer((layer) => {
    if ("getMaplibreMap" in layer)
      isDrawn = (layer as L.Layer & { getMaplibreMap: () => GlMap }).getMaplibreMap().loaded();
  });
  return isDrawn;
}

/**
 * Comes down on an airport from high above it, so that its loading passes on the way. Until the airport is loaded the map
 * goes no further than where it would be drawn. The view it lands on is the one
 * `fitBounds` gives. The map stays hidden until the basemap is drawn, and belongs to whoever touches it on the way.
 */
export function descendTo(map: L.Map, { airport, fit, onCutShort, onLanded }: DescentOptions): Descent {
  const moving = map as MovingMap;
  const container = map.getContainer();
  const aside = L.point(fit.paddingBottomRight ?? [0, 0])
    .subtract(L.point(fit.paddingTopLeft ?? [0, 0]))
    .divideBy(2);
  const above = L.latLng(airport.location.latitude, airport.location.longitude);

  let zoom: Glide = { value: Math.max(START_ZOOM, map.getMinZoom()), velocity: 0 };
  /** From the airport's own position, at 0, to the middle of everything it has, at 1. */
  let shift: Glide = { value: 0, velocity: 0 };
  let bounds: L.LatLngBounds | null = null;
  let landing: Landing | null = null;
  let drawnZoom = zoom.value;
  let waited = 0;
  let isUnderWay = false;
  let lastFrameAt: number | null = null;
  let frame = 0;

  /** The airport stays on one spot of the screen, the middle of what the panel leaves free. */
  const centerAt = (level: number): L.LatLng => {
    const from = map.project(above, level);
    const to = map.project(landing?.middle ?? above, level);
    const spot = from.add(to.subtract(from).multiplyBy(shift.value)).add(aside);
    return moving._limitCenter(map.unproject(spot, level), level, map.options.maxBounds);
  };

  const aim = () => {
    if (bounds === null) return;
    const { center, zoom: level } = moving._getBoundsCenterZoom(bounds, fit);
    landing = { center, zoom: level, middle: map.unproject(map.project(center, level).subtract(aside), level) };
  };

  const isRedrawDue = (level: number): boolean => {
    if (landing === null) return Math.abs(level - drawnZoom) > REDRAW_AFTER_LEVELS;
    const { zoom: landingZoom } = landing;
    return REDRAWS_ABOVE_LANDING.some((height) => drawnZoom < landingZoom - height && level >= landingZoom - height);
  };

  const redraw = () => {
    drawnZoom = map.getZoom();
    moving._moveEnd(true);
  };

  const leave = () => {
    window.cancelAnimationFrame(frame);
    for (const type of TAKES_OVER) container.removeEventListener(type, cutShort, true);
    map.off("zoomanim viewreset", yieldToZoom);
    map.off("resize", aim);
    hideMap(map, false);
  };

  const cutShort = () => {
    leave();
    if (isUnderWay) moving._moveEnd(true);
    onCutShort();
  };

  /** Something else moves the map, such as a zoom button, and tells everyone itself when it is done. */
  const yieldToZoom = () => {
    leave();
    onCutShort();
  };

  const next = () => {
    frame = window.requestAnimationFrame(step);
  };

  const step = (now: number) => {
    const seconds = lastFrameAt === null ? 0 : Math.min((now - lastFrameAt) / 1000, LONGEST_STEP_S);
    lastFrameAt = now;

    if (!isUnderWay) {
      waited += seconds;
      if (waited < LONGEST_WAIT_FOR_BASEMAP_S && !isBasemapDrawn(map)) {
        next();
        return;
      }
      isUnderWay = true;
      hideMap(map, false);
      moving._moveStart(true, false);
    }

    const target = landing?.zoom ?? DRAWN_FROM_ZOOM;
    zoom = glideTowards(zoom, target, seconds);
    if (landing !== null) shift = glideTowards(shift, 1, seconds);
    const isThere = Math.abs(zoom.value - target) < CLOSE_ENOUGH;

    if (landing !== null && isThere && Math.abs(shift.value - 1) < CLOSE_ENOUGH) {
      leave();
      moving._move(landing.center, landing.zoom);
      moving._moveEnd(true);
      onLanded();
      return;
    }

    moving._move(centerAt(zoom.value), zoom.value);
    const isWaiting = landing === null && isThere;
    if (isWaiting || isRedrawDue(zoom.value)) {
      redraw();
      moving._moveStart(true, false);
    }
    if (isWaiting) {
      frame = 0;
      lastFrameAt = null;
      return;
    }
    next();
  };

  map.setView(centerAt(zoom.value), zoom.value, { animate: false });
  hideMap(map, true);
  for (const type of TAKES_OVER) container.addEventListener(type, cutShort, true);
  map.on("zoomanim viewreset", yieldToZoom);
  map.on("resize", aim);
  next();

  return {
    land: (airportBounds) => {
      bounds = airportBounds;
      aim();
      if (frame === 0) next();
    },
    cancel: leave,
  };
}
