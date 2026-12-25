import L from "leaflet";
import type { Map as GlMap } from "maplibre-gl";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";

/**
 * Leaflet can't turn a map, so the whole map element is turned instead, and Leaflet goes on drawing north up inside it.
 * While it is turned the element is a square as wide as the screen's diagonal, which leaves no empty corner. Two kinds of
 * points follow from that: Leaflet's own container points, and frame points, which are where things are on the screen.
 */
type Turn = {
  frame: HTMLElement;
  /** Kept until the frame changes, because reading it in the middle of a turn makes the browser lay the page out again. */
  frameSize: L.Point | null;
  /** Clockwise, in degrees, from -180 to 180. */
  degrees: number;
  animation: number;
};

/** A place that stays where it is on the screen while the map turns around it. */
export type Pivot = {
  framePoint: L.Point;
  position: L.LatLng;
};

/** How the basemap was last drawn: for which turn, and when. */
type Level = {
  degrees: number;
  at: number;
};

type GlLayer = L.Layer & {
  _map: L.Map | null;
  _glMap: GlMap & { _actualCanvas: HTMLCanvasElement };
  _animateZoom: (event: L.ZoomAnimEvent) => void;
  _resize: () => void;
  _resizeContainer: () => void;
  _zoomEnd: () => void;
  getSize: () => L.Point;
  getMaplibreMap: () => GlMap;
};

type Dragging = {
  _draggable?: { _startPos: L.Point; _newPos: L.Point; _parentScale: L.Point; _updatePosition: () => void };
};

type TurnedMap = L.Map & {
  _rawPanBy: (offset: L.Point) => void;
  dragging: L.Handler & Dragging;
  touchZoom: L.Handler & { _centerPoint?: L.Point; _zooming?: boolean; _moved?: boolean };
  keyboard: L.Handler & { _setPanDelta: (delta: number) => void; _panKeys: Record<string, L.PointTuple> };
};

/** For what is read on the map: each label has its own, and a popup takes the one of its pane. */
export const LABEL_TURN = "--label-turn";
const POPUP_TURN = "--popup-turn";
export const UPRIGHT_CLASS = "map-label-upright";
/** How long the basemap's names may lean with the map before they are drawn level again. */
const LEVEL_EVERY_MS = 50;
const FULL_TURN = 360;
const NORTH_MS = 320;

const turns = new WeakMap<L.Map, Turn>();
const levels = new WeakMap<GlLayer, Level>();

export function normalizeDegrees(degrees: number): number {
  const positive = ((degrees % FULL_TURN) + FULL_TURN) % FULL_TURN;
  return positive > FULL_TURN / 2 ? positive - FULL_TURN : positive;
}

function rotated({ x, y }: L.Point, degrees: number): L.Point {
  const angle = (degrees * Math.PI) / 180;
  return L.point(x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle));
}

export function mapTurn(map: L.Map): number {
  return turns.get(map)?.degrees ?? 0;
}

/** The size of the map on the screen, which stays the same while the map is turned. */
export function frameSize(map: L.Map): L.Point {
  const turn = turns.get(map);
  if (turn === undefined) return map.getSize();
  turn.frameSize ??= L.point(turn.frame.clientWidth, turn.frame.clientHeight);
  return turn.frameSize;
}

export function frameToContainerPoint(map: L.Map, point: L.Point): L.Point {
  const fromMiddle = point.subtract(frameSize(map).divideBy(2));
  return rotated(fromMiddle, -mapTurn(map)).add(map.getSize().divideBy(2));
}

export function containerToFramePoint(map: L.Map, point: L.Point): L.Point {
  const fromMiddle = point.subtract(map.getSize().divideBy(2));
  return rotated(fromMiddle, mapTurn(map)).add(frameSize(map).divideBy(2));
}

/**
 * Draws every shape and label again from its place on the ground. A pinch moves the point Leaflet measures from, and
 * shapes redrawn before they are measured again land beside the ground.
 */
function redraw(map: L.Map) {
  map.fire("viewreset");
}

/** A square while the map is turned, and the frame itself while north is up, so an unturned map costs nothing more. */
function fitElement(map: TurnedMap, { frame, degrees }: Turn) {
  const { style } = map.getContainer();
  const before = map.getSize();
  if (degrees === 0) {
    for (const property of ["left", "top", "width", "height", "overflow"]) style.removeProperty(property);
    /* Leaflet's own, which keeps its panes under the controls. */
    style.position = "relative";
  } else {
    const { clientWidth: width, clientHeight: height } = frame;
    /** The same parity as the frame, so the middle stays on the same pixel. */
    const side = Math.ceil(Math.hypot(width, height) / 2) * 2;
    style.position = "absolute";
    /* The frame clips the map already, and clipping a turned square as well costs a phone a pass over all of it. */
    style.overflow = "visible";
    style.width = `${side + (width % 2)}px`;
    style.height = `${side + (height % 2)}px`;
    style.left = `${(width - side - (width % 2)) / 2}px`;
    style.top = `${(height - side - (height % 2)) / 2}px`;
  }
  map.invalidateSize();
  redraw(map);
  const size = map.getSize();
  const middle = map.touchZoom._centerPoint;
  if (middle !== undefined && !size.equals(before)) map.touchZoom._centerPoint = size.divideBy(2);
}

function glLayers(map: L.Map): GlLayer[] {
  const found: GlLayer[] = [];
  map.eachLayer((layer) => {
    if ("getMaplibreMap" in layer) found.push(layer as GlLayer);
  });
  return found;
}

export function pivotAt(map: L.Map, framePoint: L.Point): Pivot {
  return { framePoint, position: map.containerPointToLatLng(frameToContainerPoint(map, framePoint)) };
}

/** Back where it was on the screen. Asked of the place itself every time, so rounding never adds up. */
function holdPivot(map: TurnedMap, { framePoint, position }: Pivot) {
  const offset = map.latLngToContainerPoint(position).subtract(frameToContainerPoint(map, framePoint)).round();
  if (offset.x === 0 && offset.y === 0) return;
  map._rawPanBy(offset);
  map.fire("move");
}

/** Told to each label rather than to the whole map, which would work out the style of every shape on it again. */
function turnLabels(map: L.Map, degrees: number) {
  for (const label of map.getContainer().querySelectorAll<HTMLElement>(`.${UPRIGHT_CLASS}`)) {
    label.style.setProperty(LABEL_TURN, `${degrees}deg`);
  }
  map.getPane("popupPane")?.style.setProperty(POPUP_TURN, `${degrees}deg`);
}

/**
 * Draws the basemap with its names level. In between it turns with the map as a picture, which costs next to nothing
 * and never comes loose from the airport on it.
 */
function level(map: L.Map, layer: GlLayer) {
  const degrees = mapTurn(map);
  const last = levels.get(layer);
  levels.set(layer, { degrees, at: performance.now() });
  if (last?.degrees === degrees) return;
  const glMap = layer.getMaplibreMap();
  glMap.getCanvasContainer().style.transform = degrees === 0 ? "" : `rotate(${-degrees}deg)`;
  glMap.jumpTo({ bearing: -degrees });
}

/** A pinch asks for the basemap on every zoom, move and turn. It is drawn once for all of them, before the same frame. */
function drawOncePerFrame(map: L.Map, layer: GlLayer) {
  const glMap = layer.getMaplibreMap();
  const drawNow = glMap.redraw.bind(glMap);
  let isAsked = false;
  glMap.redraw = () => {
    if (isAsked) return glMap;
    isAsked = true;
    queueMicrotask(() => {
      if (layer._map !== null) level(map, layer);
      isAsked = false;
      if (layer._map !== null) drawNow();
    });
    return glMap;
  };
}

/** Around the middle of the screen, unless something else is to stay in place. */
export function turnMap(map: L.Map, degrees: number, pivot: Pivot | null = null) {
  const turn = turns.get(map);
  if (turn === undefined) return;
  const next = normalizeDegrees(degrees);
  if (next === turn.degrees) return;
  const changesSize = (next === 0) !== (turn.degrees === 0);
  turn.degrees = next;
  map.getContainer().style.transform = next === 0 ? "" : `rotate(${next}deg)`;
  if (changesSize) fitElement(map as TurnedMap, turn);
  if (pivot !== null) holdPivot(map as TurnedMap, pivot);
  turnLabels(map, next);
  for (const layer of glLayers(map)) {
    const isDue = performance.now() - (levels.get(layer)?.at ?? 0) > LEVEL_EVERY_MS;
    if (next === 0 || isDue) level(map, layer);
  }
  map.fire("turn");
}

export function stopTurning(map: L.Map) {
  const turn = turns.get(map);
  if (turn !== undefined) window.cancelAnimationFrame(turn.animation);
}

export function endTurn(map: L.Map) {
  const { keyboard } = map as TurnedMap;
  keyboard._setPanDelta(map.options.keyboardPanDelta ?? 80);
  for (const [key, [x, y]] of Object.entries(keyboard._panKeys)) {
    const step = rotated(L.point(x, y), -mapTurn(map));
    keyboard._panKeys[key] = [step.x, step.y];
  }
  for (const layer of glLayers(map)) level(map, layer);
  map.fire("moveend");
  map.fire("turnend");
}

/** Once two fingers are up Leaflet still finishes their pinch, and only then is the map its own to move again. */
export function afterPinch(map: L.Map, done: () => void) {
  const { _zooming: isPinching, _moved: hasMoved } = (map as TurnedMap).touchZoom;
  if (!isPinching || !hasMoved) {
    done();
    return;
  }
  map.once("moveend", () => {
    redraw(map);
    done();
  });
}

export function turnNorthUp(map: L.Map, pivot: Pivot) {
  const turn = turns.get(map);
  if (turn === undefined || turn.degrees === 0) return;
  stopTurning(map);
  const from = turn.degrees;
  const startedAt = performance.now();
  const step = (now: number) => {
    const progress = prefersReducedMotion() ? 1 : Math.min(Math.max(now - startedAt, 0) / NORTH_MS, 1);
    turnMap(map, progress === 1 ? 0 : from * (1 - progress) ** 3, pivot);
    if (progress < 1) turn.animation = window.requestAnimationFrame(step);
    else endTurn(map);
  };
  turn.animation = window.requestAnimationFrame(step);
}

/** The basemap's own zoom animation, for a canvas that is kept upright on the screen while the map around it is turned. */
function animateGlZoom(this: GlLayer, event: L.ZoomAnimEvent) {
  const map = this._map;
  if (map === null) return;
  if (mapTurn(map) === 0) {
    this._animateZoom(event);
    return;
  }
  const scale = map.getZoomScale(event.zoom);
  const moved = map.project(map.getCenter(), event.zoom).subtract(map.project(event.center, event.zoom));
  const offset = rotated(moved, mapTurn(map)).add(this.getSize().multiplyBy((1 - scale) / 2));
  L.DomUtil.setTransform(this._glMap._actualCanvas, offset, scale);
}

/**
 * The basemap's own answer to a new size, a frame later. Turning changes the size, and the plugin doesn't ask whether
 * the map is still there by then.
 */
function resizeGl(this: GlLayer) {
  window.requestAnimationFrame(() => {
    const map = this._map;
    if (map === null) return;
    const corner = map.latLngToContainerPoint(map.getBounds().getNorthWest());
    const { lat, lng } = map.getCenter();
    this._resizeContainer();
    L.DomUtil.setTransform(this._glMap._actualCanvas, corner, 1);
    this._glMap.once("moveend", () => this._zoomEnd());
    this._glMap.jumpTo({ center: [lng, lat], zoom: map.getZoom() - 1 });
  });
}

function adoptLayer(map: L.Map, layer: L.Layer) {
  if (!("getMaplibreMap" in layer)) return;
  const gl = layer as GlLayer;
  map.off("zoomanim", gl._animateZoom as L.LeafletEventHandlerFn, gl);
  map.on("zoomanim", animateGlZoom as L.LeafletEventHandlerFn, gl);
  map.off("resize", gl._resize, gl);
  map.on("resize", resizeGl, gl);
  drawOncePerFrame(map, gl);
  level(map, gl);
}

/**
 * Leaflet measures a drag on the screen and moves the map inside the turned element. It also takes the wider outline of
 * a turned element for a scaled one, and shortens the drag by as much.
 */
function turnDrags(map: TurnedMap) {
  const draggable = map.dragging._draggable;
  if (draggable === undefined) return;
  const update = draggable._updatePosition;
  draggable._updatePosition = () => {
    const { x, y } = draggable._parentScale;
    const dragged = draggable._newPos.subtract(draggable._startPos).scaleBy(L.point(x, y));
    draggable._newPos = draggable._startPos.add(rotated(dragged, -mapTurn(map)));
    update.call(draggable);
  };
}

export function makeTurnable(map: L.Map, frame: HTMLElement): () => void {
  const turned = map as TurnedMap;
  const turn: Turn = { frame, frameSize: null, degrees: 0, animation: 0 };
  turns.set(map, turn);
  turnDrags(turned);

  const { getBoundsZoom } = map;
  map.mouseEventToContainerPoint = (event) => {
    const { left, top } = frame.getBoundingClientRect();
    return frameToContainerPoint(map, L.point(event.clientX - left, event.clientY - top));
  };
  map.getBoundsZoom = (bounds, inside, padding) =>
    getBoundsZoom.call(
      map,
      bounds,
      inside,
      map
        .getSize()
        .subtract(frameSize(map))
        .add(L.point(padding ?? [0, 0])),
    );

  const onLayer = ({ layer }: L.LayerEvent) => adoptLayer(map, layer);
  map.eachLayer((layer) => adoptLayer(map, layer));
  map.on("layeradd", onLayer);

  const forgetSize = () => {
    turn.frameSize = null;
  };
  /** Leaflet answers a resized window before the observer does. */
  window.addEventListener("resize", forgetSize);
  const resizes = new ResizeObserver(() => {
    forgetSize();
    if (turn.degrees !== 0) fitElement(turned, turn);
  });
  resizes.observe(frame);

  return () => {
    stopTurning(map);
    resizes.disconnect();
    window.removeEventListener("resize", forgetSize);
    map.off("layeradd", onLayer);
  };
}
