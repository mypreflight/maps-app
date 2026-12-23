import L from "leaflet";
import { useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { DEICING_NAMES_PANE, DEICING_PANE } from "~/features/airport-map/components/chartPanes";
import { PrecisePolygon } from "~/features/airport-map/components/PrecisePolyline";
import type { DeicingPad } from "~/features/airport-map/model/deicingPad.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { escapeHtml } from "~/shared/lib/escapeHtml";

type Props = {
  pads: DeicingPad[];
};

const ZOOM_THRESHOLD = 14;
const NAME_ZOOM_THRESHOLD = 15;

function nameIcon(name: string) {
  return L.divIcon({
    html: `<span class="chart-deicing-name">${escapeHtml(name)}</span>`,
    className: "map-marker",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function DeicingPads({ pads }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const named = useMemo(() => pads.map((pad) => ({ ...pad, icon: nameIcon(pad.name) })), [pads]);

  return (
    <>
      <AirportPaneLayer pane={DEICING_PANE}>
        {zoom >= ZOOM_THRESHOLD &&
          pads.map(({ id, path }) => (
            <PrecisePolygon key={id} positions={path} className="chart-deicing-pad" interactive={false} weight={1.5} />
          ))}
      </AirportPaneLayer>
      <AirportPaneLayer pane={DEICING_NAMES_PANE}>
        {zoom >= NAME_ZOOM_THRESHOLD &&
          named.map(({ id, center, icon }) => (
            <Marker key={id} position={center} icon={icon} interactive={false} keyboard={false} />
          ))}
      </AirportPaneLayer>
    </>
  );
}
