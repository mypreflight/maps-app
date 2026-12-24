import L from "leaflet";
import { containerToFramePoint, frameSize, mapTurn, normalizeDegrees } from "~/shared/lib/mapTurn";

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
};

type OpenPopup = L.Popup & {
  _map: L.Map;
  _container: HTMLElement;
};

type OpenTooltip = L.Tooltip & {
  _container: HTMLElement;
};

const FLIP = "--label-flip";
const UPRIGHT = " rotate(calc(-1 * var(--map-turn, 0deg)))";
const ALONG = ` rotate(var(${FLIP}, 0deg))`;
const ALONG_CLASS = "map-label-along";
const ON_THE_GROUND = /map-runway-end|chart-papi|<svg[^>]*rotate\(/;
const ANGLE = /rotate\((-?[\d.]+)deg\)/;
const SCREEN_EDGE_PX = 16;

const behaviours = new WeakMap<L.Icon | L.DivIcon, Behaviour>();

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
  const angle = Number(ANGLE.exec(element.innerHTML)?.[1] ?? 0);
  element.style.setProperty(FLIP, Math.abs(normalizeDegrees(angle + turn)) > 90 ? "180deg" : "0deg");
}

export function flipLabels(map: L.Map) {
  const turn = mapTurn(map);
  for (const element of map.getContainer().querySelectorAll<HTMLElement>(`.${ALONG_CLASS}`)) flip(element, turn);
}

const setMarkerPosition = (L.Marker.prototype as unknown as { _setPos: (at: L.Point) => void })._setPos;
const setTooltipPosition = (L.Tooltip.prototype as unknown as { _setPosition: (at: L.Point) => void })._setPosition;
const panToPopup = (L.Popup.prototype as unknown as { _adjustPan: () => void })._adjustPan;

L.Marker.include({
  _setPos(this: LabelMarker, at: L.Point) {
    setMarkerPosition.call(this, at);
    const { _icon: element, _map: map } = this;
    const { icon } = this.options;
    if (element === undefined || icon === undefined) return;
    const behaviour = behaviourOf(icon);
    element.classList.toggle(ALONG_CLASS, behaviour === "along");
    if (behaviour === "ground") return;
    const { iconAnchor, iconSize } = icon.options;
    const size = L.point((iconSize as L.PointExpression | undefined) ?? [0, 0]);
    const anchor = iconAnchor === undefined ? size.divideBy(2) : L.point(iconAnchor);
    element.style.transformOrigin = `${anchor.x}px ${anchor.y}px`;
    element.style.transform += behaviour === "along" ? ALONG : UPRIGHT;
    if (behaviour === "along" && map !== undefined) flip(element, mapTurn(map));
  },
});

/** Every tooltip on the map stands above its point. */
L.Tooltip.include({
  _setPosition(this: OpenTooltip, at: L.Point) {
    setTooltipPosition.call(this, at);
    const { x, y } = L.point(this.options.offset ?? [0, 0]);
    this._container.style.transformOrigin = `calc(50% - ${x}px) calc(100% - ${y}px)`;
    this._container.style.transform += UPRIGHT;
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
