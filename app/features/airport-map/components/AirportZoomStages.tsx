import type L from "leaflet";
import { useLayoutEffect } from "react";
import { useMap, useMapEvents } from "react-leaflet";

type Props = {
  bounds: L.LatLngBounds;
};

type Fade = {
  property: string;
  from: number;
  to: number;
};

const NAME_FADE: Fade = { property: "--chart-airport-name-shown", from: 9, to: 9.4 };
const OUTLINE_FADE: Fade = { property: "--chart-outline-shown", from: 11.3, to: 11.8 };
const STRUCTURE_FADE: Fade = { property: "--chart-structure-shown", from: 12.2, to: 13 };
const GROUND_FADES = [OUTLINE_FADE, STRUCTURE_FADE];
const FAR_CLASS = "airport-chart--far";
const GROUND_SHOWN_ZOOM = 13;

export function AirportZoomStages({ bounds }: Props) {
  const map = useMap();
  const apply = () => {
    const { style, classList } = map.getContainer();
    const wholeAirportZoom = Math.floor(map.getBoundsZoom(bounds));
    const earlier = Math.max(0, GROUND_SHOWN_ZOOM - wholeAirportZoom);
    const fades = [
      NAME_FADE,
      ...GROUND_FADES.map((fade) => ({ ...fade, from: fade.from - earlier, to: fade.to - earlier })),
    ];
    for (const { property, from, to } of fades) {
      const shown = Math.min(1, Math.max(0, (map.getZoom() - from) / (to - from))).toFixed(2);
      if (style.getPropertyValue(property) !== shown) style.setProperty(property, shown);
    }
    classList.toggle(FAR_CLASS, map.getZoom() <= STRUCTURE_FADE.from - earlier);
  };
  useMapEvents({ zoom: apply, zoomend: apply, resize: apply });
  useLayoutEffect(apply);
  return null;
}
