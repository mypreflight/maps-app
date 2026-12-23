import L from "leaflet";
import { useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { WINDSOCKS_PANE } from "~/features/airport-map/components/chartPanes";
import type { Windsock } from "~/features/airport-map/model/windsock.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";

type Props = {
  windsocks: Windsock[];
};

const ZOOM_THRESHOLD = 15;
const SMALLEST_PX = 18;
const LARGEST_PX = 30;
const GROWTH_PX_PER_ZOOM = 4;
const VIEW_BOX = 24;
const POLE_X = 3;
const POLE_FOOT_Y = 23;
const SOCK = ["M4 2 8 2.6V11.4L4 12Z", "M12 3.2 16 3.8V10.2L12 10.8Z", "M20 4.4 23 4.8V9.2L20 9.6Z"].join("");
const SOCK_OUTLINE = "M4 2 23 4.8V9.2L4 12Z";

function windsockIcon(size: number) {
  return L.divIcon({
    html: `<svg class="chart-windsock" width="${size}" height="${size}" viewBox="0 0 ${VIEW_BOX} ${VIEW_BOX}" aria-hidden="true"><path class="chart-windsock__cloth" d="${SOCK_OUTLINE}"/><path class="chart-windsock__stripes" d="${SOCK}"/><path class="chart-windsock__pole" d="M${POLE_X} 1V${POLE_FOOT_Y}"/></svg>`,
    className: "map-marker",
    iconSize: [size, size],
    iconAnchor: [(POLE_X / VIEW_BOX) * size, (POLE_FOOT_Y / VIEW_BOX) * size],
  });
}

export function WindsockMarkers({ windsocks }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const icon = useMemo(
    () => windsockIcon(Math.min(LARGEST_PX, SMALLEST_PX + Math.max(0, zoom - ZOOM_THRESHOLD) * GROWTH_PX_PER_ZOOM)),
    [zoom],
  );

  return (
    <AirportPaneLayer pane={WINDSOCKS_PANE}>
      {zoom >= ZOOM_THRESHOLD &&
        windsocks.map(({ id, position }) => (
          <Marker key={id} position={position} icon={icon} interactive={false} keyboard={false} />
        ))}
    </AirportPaneLayer>
  );
}
