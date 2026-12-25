import L from "leaflet";
import type { Map as GlMap } from "maplibre-gl";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { type Glide, glideTowards } from "~/features/airport/model/calculation/glide.calculation";
import { DRAWN_FROM_ZOOM } from "~/features/airport/model/mapView.model";

export type Descent = {
  /** The airport is loaded, so the map can go all the way down to it. */
  land: (bounds: L.LatLngBounds) => void;
  /** Leaves the map where it is, without telling anyone. */
  cancel: () => void;
};

type DescentOptions = {
  airport: AirportMarker;
  fit: L.FitBoundsOptions;
  /** Has the loaded airport drawn, from however far out, until the descent is over. */
  onDraw: () => void;
  onOver: () => void;
  /** Someone took the map over on the way. */
  onCutShort: () => void;
};

type Landing = {
  center: L.LatLng;
  zoom: number;
  /** The middle of the airport, which isn't the middle of the map when a panel lies over it. */
  middle: L.LatLng;
};

type MovingMap = L.Map & {
  _moveStart: (zoomChanged: boolean, noMoveStart: boolean) => void;
  _move: (center: L.LatLng, zoom: number, data?: object, isSilent?: boolean) => void;
  _moveEnd: (zoomChanged: boolean) => void;
  _limitCenter: (center: L.LatLng, zoom: number, bounds?: L.LatLngBoundsExpression) => L.LatLng;
  _getBoundsCenterZoom: (bounds: L.LatLngBounds, options: L.FitBoundsOptions) => { center: L.LatLng; zoom: number };
};

const START_ZOOM = 5;
/** An airport that isn't loaded yet is waited for just above the height where it would be drawn. */
const WAITING_ZOOM = DRAWN_FROM_ZOOM - 0.1;
const LONGEST_WAIT_FOR_BASEMAP_S = 1.2;
/** Up at the start the airport gets this long to load, so that the map needn't stop for it on the way. */
const LONGEST_WAIT_AT_START_S = 0.6;
/** A frame that took longer, or a tab in the background, holds the descent up instead of making it jump. */
const LONGEST_STEP_S = 1 / 30;
/** So a slow device would take far longer to come down. After this long it is taken to the airport at once. */
const LONGEST_DESCENT_S = 5;
/** What a frame counts for at most in the waiting times, so a tab in the background doesn't use them up. */
const LONGEST_FRAME_S = 1;
/** Levels a second at which nobody sees the map stand still for a moment. */
const ALL_BUT_STILL = 0.15;
/** Where the names come up, while the map settles. */
const NAMES_ABOVE_LANDING = 0.12;
const CLOSE_ENOUGH = 0.003;
const NAMES_FADE_MS = 300;
/** React adds an airport's parts over several frames, each part once the one that holds it is there. */
const DRAWING_FRAMES = 8;
/** On the map they take it over. Anywhere on the page they end the drawing. */
const HANDS_ON = ["pointerdown", "wheel", "keydown"] as const;
const HIDDEN_CLASS = "airport-map-hidden";
const DRAWING_CLASS = "airport-map-drawing";
const DESCENDING_CLASS = "airport-map-descending";
const LANDING_CLASS = "airport-map-landing";

export function hideMap(map: L.Map, isHidden: boolean) {
  map.getContainer().classList.toggle(HIDDEN_CLASS, isHidden);
}

function isBasemapDrawn(map: L.Map): boolean {
  let isDrawn = false;
  map.eachLayer((layer) => {
    if ("getMaplibreMap" in layer) {
      isDrawn = (layer as L.Layer & { getMaplibreMap: () => GlMap }).getMaplibreMap().loaded();
    }
  });
  return isDrawn;
}

/**
 * Comes down on an airport from high above it, so that its loading passes on the way. The view it lands on is the one
 * `fitBounds` gives. The map stays hidden until the basemap is drawn, and belongs to whoever touches it on the way.
 *
 * Drawing an airport takes longer than a frame, so it only happens while the map stands still: at the start, or at the
 * height where the map waits for the airport. It is drawn once, for the view the map lands on, and scaled on the way.
 */
export function descendTo(map: L.Map, { airport, fit, onDraw, onOver, onCutShort }: DescentOptions): Descent {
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
  let stage: "hidden" | "high" | "drawing" | "under way" = "hidden";
  let framesToDraw = 0;
  let waited = 0;
  let descended = 0;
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

  /**
   * The airport is drawn for wherever the map says it is. So the map says it has landed, without telling anyone, while
   * all that is on the screen stays where it is and the airport is out of sight.
   */
  const startDrawing = () => {
    aim();
    if (landing === null) return;
    stage = "drawing";
    framesToDraw = DRAWING_FRAMES;
    container.classList.add(DRAWING_CLASS, DESCENDING_CLASS);
    moving._move(landing.center, landing.zoom, undefined, true);
    for (const type of HANDS_ON) window.addEventListener(type, goBack, true);
    onDraw();
  };

  const endDrawing = () => {
    for (const type of HANDS_ON) window.removeEventListener(type, goBack, true);
    container.classList.remove(DRAWING_CLASS);
    stage = "under way";
    lastFrameAt = null;
  };

  /** To where the map is on the screen. A press does it early, because a zoom button reads the map's own zoom. */
  const goBack = () => {
    if (stage !== "drawing") return;
    endDrawing();
    const isMapGone = map.getPane("mapPane") === undefined;
    if (!isMapGone) moving._move(centerAt(zoom.value), zoom.value);
  };

  const showNames = () => {
    if (!container.classList.contains(DESCENDING_CLASS)) return;
    container.classList.replace(DESCENDING_CLASS, LANDING_CLASS);
    window.setTimeout(() => container.classList.remove(LANDING_CLASS), NAMES_FADE_MS);
  };

  const leave = () => {
    window.cancelAnimationFrame(frame);
    goBack();
    for (const type of HANDS_ON) container.removeEventListener(type, cutShort, true);
    map.off("zoomanim viewreset", yieldToZoom);
    map.off("resize", aim);
    hideMap(map, false);
    showNames();
    onOver();
  };

  const cutShort = () => {
    leave();
    onCutShort();
    if (stage !== "hidden") moving._moveEnd(true);
  };

  /** Something else moves the map, such as a zoom button, and tells everyone itself when it is done. */
  const yieldToZoom = () => {
    if (stage === "drawing") endDrawing();
    leave();
    onCutShort();
  };

  const next = () => {
    frame = window.requestAnimationFrame(step);
  };

  const step = (now: number) => {
    const elapsed = lastFrameAt === null ? 0 : Math.min((now - lastFrameAt) / 1000, LONGEST_FRAME_S);
    const seconds = Math.min(elapsed, LONGEST_STEP_S);
    lastFrameAt = now;

    if (stage === "drawing") {
      framesToDraw -= 1;
      if (framesToDraw === 0) goBack();
      next();
      return;
    }

    if (stage !== "under way") {
      waited += elapsed;
      if (stage === "hidden" && (isBasemapDrawn(map) || waited > LONGEST_WAIT_FOR_BASEMAP_S)) {
        stage = "high";
        waited = 0;
        hideMap(map, false);
        moving._moveStart(true, false);
      } else if (stage === "high" && bounds !== null) startDrawing();
      else if (stage === "high" && waited > LONGEST_WAIT_AT_START_S) stage = "under way";
      next();
      return;
    }

    const isStill = zoom.velocity < ALL_BUT_STILL && WAITING_ZOOM - zoom.value < ALL_BUT_STILL;
    if (landing === null && bounds !== null && isStill) {
      startDrawing();
      next();
      return;
    }

    const target = landing?.zoom ?? WAITING_ZOOM;
    zoom = glideTowards(zoom, target, seconds);
    if (landing !== null) {
      shift = glideTowards(shift, 1, seconds);
      descended += elapsed;
      if (descended > LONGEST_DESCENT_S) {
        zoom = { value: target, velocity: 0 };
        shift = { value: 1, velocity: 0 };
      }
    }
    const isThere = Math.abs(zoom.value - target) < CLOSE_ENOUGH;

    if (landing !== null && isThere && Math.abs(shift.value - 1) < CLOSE_ENOUGH) {
      moving._move(landing.center, landing.zoom);
      moving._moveEnd(true);
      leave();
      /* Whatever came too late to be drawn for this view is drawn again. */
      map.fire("viewreset");
      return;
    }

    moving._move(centerAt(zoom.value), zoom.value);
    if (landing !== null && landing.zoom - zoom.value < NAMES_ABOVE_LANDING) showNames();
    if (landing === null && isThere && bounds === null) {
      moving._moveEnd(true);
      moving._moveStart(true, false);
      frame = 0;
      lastFrameAt = null;
      return;
    }
    next();
  };

  map.setView(centerAt(zoom.value), zoom.value, { animate: false });
  hideMap(map, true);
  for (const type of HANDS_ON) container.addEventListener(type, cutShort, true);
  map.on("zoomanim viewreset", yieldToZoom);
  map.on("resize", aim);
  next();

  return {
    land: (airportBounds) => {
      bounds = airportBounds;
      if (frame === 0) next();
    },
    cancel: leave,
  };
}
