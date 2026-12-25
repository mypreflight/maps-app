import L from "leaflet";
import {
  containerToFramePoint,
  frameSize,
  LABEL_TURN,
  mapTurn,
  normalizeDegrees,
  UPRIGHT_CLASS,
} from "~/shared/lib/mapTurn";

/**
 * What a label does when the map under it turns:
 * - "upright" stays level on the screen,
 * - "along" follows the ground, and flips over when it would be upside down,
 * - "ground" is part of the ground, such as a runway's number or the PAPI lights, and turns with it.
 */
type Behaviour = "upright" | "along" | "ground";

type LabelMarker = L.Marker & {
  _icon?: HTMLElement;
  _map?: L.Map;
  /** Where it goes once it comes into view. Only a marker out of view has one. */
  _placeOutOfView?: L.Point | null;
  _setPos: (at: L.Point) => void;
};

type ZoomingMap = L.Map & {
  _animatingZoom?: boolean;
};

type OpenPopup = L.Popup & {
  _map: L.Map;
  _container: HTMLElement;
};

type OpenTooltip = L.Tooltip & {
  _map: L.Map;
  _container: HTMLElement;
};

const FLIP = "--label-flip";
const UPRIGHT = ` rotate(calc(-1 * var(${LABEL_TURN}, 0deg)))`;
const ALONG = ` rotate(var(${FLIP}, 0deg))`;
const ALONG_CLASS = "map-label-along";
const ON_THE_GROUND = /map-runway-end|chart-papi|<svg[^>]*rotate\(/;
const ANGLE = /rotate\((-?[\d.]+)deg\)/;
const SCREEN_EDGE_PX = 16;
/** Wide enough for half of the longest name, and for a drag to bring the next ones up in time. */
const OUT_OF_VIEW_PX = 300;

const behaviours = new WeakMap<L.Icon | L.DivIcon, Behaviour>();
const angles = new WeakMap<HTMLElement, number>();
const preparedIcons = new WeakMap<HTMLElement, L.Icon | L.DivIcon>();

function behaviourOf(icon: L.Icon | L.DivIcon): Behaviour {
  const known = behaviours.get(icon);
  if (known !== undefined) return known;
  const { html } = icon.options as L.DivIconOptions;
  const text = typeof html === "string" ? html : "";
  const behaviour = ON_THE_GROUND.test(text) ? "ground" : ANGLE.test(text) ? "along" : "upright";
  behaviours.set(icon, behaviour);
  return behaviour;
}

function flip(element: HTMLElement, turn: number) {
  const angle = angles.get(element) ?? 0;
  element.style.setProperty(FLIP, Math.abs(normalizeDegrees(angle + turn)) > 90 ? "180deg" : "0deg");
}

function holdUpright(element: HTMLElement, map: L.Map) {
  element.classList.add(UPRIGHT_CLASS);
  element.style.setProperty(LABEL_TURN, `${mapTurn(map)}deg`);
}

export function flipLabels(map: L.Map) {
  const turn = mapTurn(map);
  for (const element of map.getContainer().querySelectorAll<HTMLElement>(`.${ALONG_CLASS}`)) flip(element, turn);
}

const markerPrototype = L.Marker.prototype as unknown as {
  _setPos: (at: L.Point) => void;
  getEvents: () => Record<string, L.LeafletEventHandlerFn>;
};
const { _setPos: setMarkerPosition, getEvents: getMarkerEvents } = markerPrototype;
const setTooltipPosition = (L.Tooltip.prototype as unknown as { _setPosition: (at: L.Point) => void })._setPosition;
const panToPopup = (L.Popup.prototype as unknown as { _adjustPan: () => void })._adjustPan;

function isInView(map: L.Map, at: L.Point): boolean {
  const { x, y } = map.layerPointToContainerPoint(at);
  const { x: width, y: height } = map.getSize();
  return x > -OUT_OF_VIEW_PX && y > -OUT_OF_VIEW_PX && x < width + OUT_OF_VIEW_PX && y < height + OUT_OF_VIEW_PX;
}

/** What stays the same for as long as the marker keeps its icon, however often it is moved. */
function prepare(element: HTMLElement, icon: L.Icon | L.DivIcon, map: L.Map | undefined) {
  if (preparedIcons.get(element) === icon) return;
  if (map !== undefined) preparedIcons.set(element, icon);
  element.style.animationDuration = "";
  const behaviour = behaviourOf(icon);
  element.classList.toggle(ALONG_CLASS, behaviour === "along");
  if (behaviour === "ground") return;
  const { iconAnchor, iconSize } = icon.options;
  const size = L.point((iconSize as L.PointExpression | undefined) ?? [0, 0]);
  const anchor = iconAnchor === undefined ? size.divideBy(2) : L.point(iconAnchor);
  element.style.transformOrigin = `${anchor.x}px ${anchor.y}px`;
  if (map === undefined) return;
  if (behaviour === "along") {
    angles.set(element, Number(ANGLE.exec(element.innerHTML)?.[1] ?? 0));
    flip(element, mapTurn(map));
  } else holdUpright(element, map);
}

/**
 * A marker out of view is taken off the page until the map brings it back, because the map holds every airport there is
 * and moving them all on every frame of a zoom costs more than drawing the map. The map may have turned without it, and
 * the browser would play its fade again, as if it were new. A zoom Leaflet animates by itself moves them all once, so
 * that they glide in from outside.
 */
L.Marker.include({
  _setPos(this: LabelMarker, at: L.Point) {
    const { _icon: element, _map: map } = this;
    const { icon } = this.options;
    const isLeftOut = map !== undefined && !(map as ZoomingMap)._animatingZoom && !isInView(map, at);
    this._placeOutOfView = isLeftOut ? at : null;
    if (isLeftOut) {
      element?.remove();
      return;
    }
    const isBack = element?.parentNode === null;
    if (element !== undefined && isBack) {
      this.getPane()?.appendChild(element);
      preparedIcons.delete(element);
    }
    setMarkerPosition.call(this, at);
    if (element === undefined || icon === undefined) return;
    prepare(element, icon, map);
    if (isBack) element.style.animationDuration = "0s";
    const behaviour = behaviourOf(icon);
    if (behaviour !== "ground") element.style.transform += behaviour === "along" ? ALONG : UPRIGHT;
  },
  getEvents(this: LabelMarker) {
    const bringBack = () => {
      const { _placeOutOfView: at, _map: map } = this;
      if (at != null && map !== undefined && isInView(map, at)) this._setPos(at);
    };
    return { ...getMarkerEvents.call(this), move: bringBack, resize: bringBack };
  },
});

/** Every tooltip on the map stands above its point. */
L.Tooltip.include({
  _setPosition(this: OpenTooltip, at: L.Point) {
    setTooltipPosition.call(this, at);
    const { x, y } = L.point(this.options.offset ?? [0, 0]);
    this._container.style.transformOrigin = `calc(50% - ${x}px) calc(100% - ${y}px)`;
    this._container.style.transform += UPRIGHT;
    holdUpright(this._container, this._map);
  },
});

L.Popup.include({
  _adjustPan(this: OpenPopup) {
    const { _map: map, _container: container } = this;
    const at = this.getLatLng();
    if (mapTurn(map) === 0 || at === undefined) {
      panToPopup.call(this);
      return;
    }
    const { x, y } = containerToFramePoint(map, map.latLngToContainerPoint(at));
    const { x: width } = frameSize(map);
    const half = container.offsetWidth / 2 + SCREEN_EDGE_PX;
    const height = container.offsetHeight + SCREEN_EDGE_PX * 2;
    const right = Math.max(0, x + half - width);
    const left = Math.min(0, x - half);
    const up = Math.min(0, y - height);
    if (right + left === 0 && up === 0) return;
    const angle = (-mapTurn(map) * Math.PI) / 180;
    const across = right + left;
    map.panBy([across * Math.cos(angle) - up * Math.sin(angle), across * Math.sin(angle) + up * Math.cos(angle)]);
  },
});
