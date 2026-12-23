import L from "leaflet";
import { useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { TERMINAL_NAMES_PANE } from "~/features/airport-map/components/chartPanes";
import { useViewBounds } from "~/features/airport-map/hooks/useViewBounds";
import { gatesWithRoom, type StandName } from "~/features/airport-map/model/calculation/standNames.calculation";
import {
  type TerminalName,
  terminalNamesWithRoom,
} from "~/features/airport-map/model/calculation/terminalNames.calculation";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  names: TerminalName[];
  gates: StandName[];
  stands: StandName[];
};

const ZOOM_THRESHOLD = 16;
const GATES_FROM_ZOOM = 16;

export function TerminalNames({ names, gates, stands }: Props) {
  const map = useMap();
  const view = useViewBounds();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const shown = useMemo(() => {
    if (zoom < ZOOM_THRESHOLD || names.length === 0) return [];
    const scale = metersPerPixel(names[0].positions[0][0], zoom);
    const plates = zoom >= GATES_FROM_ZOOM ? gatesWithRoom(gates, scale) : [];
    return terminalNamesWithRoom(names, plates, stands, scale).map((name) => ({
      ...name,
      icon: L.divIcon({
        html: `<span class="map-terminal-label chart-terminal-name">${escapeHtml(name.name)}</span>`,
        className: "map-marker",
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
    }));
  }, [names, gates, stands, zoom]);

  return (
    <AirportPaneLayer pane={TERMINAL_NAMES_PANE}>
      {shown
        .filter(({ position }) => view.contains(position))
        .map(({ id, position, icon }) => (
          <Marker key={id} position={position} icon={icon} interactive={false} keyboard={false} />
        ))}
    </AirportPaneLayer>
  );
}
