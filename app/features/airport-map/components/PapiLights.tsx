import L from "leaflet";
import { useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { PAPI_PANE } from "~/features/airport-map/components/chartPanes";
import type { Papi } from "~/features/airport-map/model/papi.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  papis: Papi[];
};

const ZOOM_THRESHOLD = 15;
const LIGHT_SPACING_M = 9;
const MIN_LIGHT_SPACING_PX = 6;
const LIGHT_TO_SPACING = 0.8;
const LIGHTS = ["red", "red", "white", "white"];

function papiIcon(outward: number, scale: number) {
  const spacing = Math.max(MIN_LIGHT_SPACING_PX, LIGHT_SPACING_M / scale);
  const radians = (outward * Math.PI) / 180;
  const inner = (-1.5 * LIGHT_SPACING_M) / scale;
  const at = (reach: number) =>
    `left:${(Math.sin(radians) * reach).toFixed(1)}px;top:${(-Math.cos(radians) * reach).toFixed(1)}px`;
  const size = (spacing * LIGHT_TO_SPACING).toFixed(1);
  const lights = LIGHTS.map(
    (color, index) =>
      `<span class="chart-papi__light chart-papi__light--${color}" style="${at(inner + index * spacing)};width:${size}px;height:${size}px"></span>`,
  ).join("");
  return L.divIcon({ html: lights, className: "map-marker", iconSize: [0, 0], iconAnchor: [0, 0] });
}

export function PapiLights({ papis }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const icons = useMemo(
    () => papis.map(({ position, outward }) => papiIcon(outward, metersPerPixel(position[0], zoom))),
    [papis, zoom],
  );

  return (
    <AirportPaneLayer pane={PAPI_PANE}>
      {zoom >= ZOOM_THRESHOLD &&
        papis.map(({ id, designator, position }, index) => (
          <Marker
            key={id}
            position={position}
            icon={icons[index]}
            title={`PAPI, runway ${designator}`}
            interactive={false}
            keyboard={false}
          />
        ))}
    </AirportPaneLayer>
  );
}
