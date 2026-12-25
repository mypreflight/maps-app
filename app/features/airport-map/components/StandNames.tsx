import L from "leaflet";
import { useDeferredValue, useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { useViewBounds } from "~/features/airport-map/hooks/useViewBounds";
import {
  gatesWithRoom,
  type ReservedName,
  type StandName,
  standsWithRoom,
} from "~/features/airport-map/model/calculation/standNames.calculation";
import {
  type TerminalName,
  terminalNamesWithRoom,
} from "~/features/airport-map/model/calculation/terminalNames.calculation";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  names: StandName[];
  onSelect: (standId: string) => void;
  gates: StandName[];
  aprons: ReservedName[];
  terminals: TerminalName[];
  fromZoom?: number;
};

const ZOOM_THRESHOLD = 16;

function nameIcon(name: string) {
  return L.divIcon({
    html: `<span class="chart-stand-name">${escapeHtml(name)}</span>`,
    className: "map-marker",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function StandNames({ names, gates, aprons, terminals, onSelect, fromZoom = ZOOM_THRESHOLD }: Props) {
  const map = useMap();
  const view = useViewBounds();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const namesZoom = useDeferredValue(zoom);
  const shown = useMemo(() => {
    if (namesZoom < fromZoom || names.length === 0) return [];
    const scale = metersPerPixel(names[0].position[0], namesZoom);
    const terminalPlaces = terminalNamesWithRoom(terminals, gatesWithRoom(gates, scale), names, scale).map(
      (terminal) => ({ ...terminal, alternatives: [] }),
    );
    return standsWithRoom(names, gates, aprons, terminalPlaces, scale).map((stand) => ({
      ...stand,
      icon: nameIcon(stand.name),
    }));
  }, [names, gates, aprons, terminals, namesZoom, fromZoom]);

  return (
    <>
      {shown
        .filter(({ position }) => view.contains(position))
        .map(({ id, name, position, icon }) => (
          <Marker
            key={id}
            position={position}
            icon={icon}
            alt={`Stand ${name}`}
            eventHandlers={{ click: () => onSelect(id) }}
          />
        ))}
    </>
  );
}
