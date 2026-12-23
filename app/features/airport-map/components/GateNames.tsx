import L from "leaflet";
import { useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { useViewBounds } from "~/features/airport-map/hooks/useViewBounds";
import { gatesWithRoom, type StandName } from "~/features/airport-map/model/calculation/standNames.calculation";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  names: StandName[];
  fromZoom?: number;
};

const ZOOM_THRESHOLD = 16;

function plateIcon(name: string) {
  return L.divIcon({
    html: `<span class="chart-gate-plate">${escapeHtml(name)}</span>`,
    className: "map-marker",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function GateNames({ names, fromZoom = ZOOM_THRESHOLD }: Props) {
  const map = useMap();
  const view = useViewBounds();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const shown = useMemo(
    () =>
      zoom < fromZoom || names.length === 0
        ? []
        : gatesWithRoom(names, metersPerPixel(names[0].position[0], zoom)).map((gate) => ({
            ...gate,
            icon: plateIcon(gate.name),
          })),
    [names, zoom, fromZoom],
  );

  return (
    <>
      {shown
        .filter(({ position }) => view.contains(position))
        .map(({ id, position, icon }) => (
          <Marker key={id} position={position} icon={icon} interactive={false} keyboard={false} />
        ))}
    </>
  );
}
