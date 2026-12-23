import { useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { STAND_LINES_PANE } from "~/features/airport-map/components/chartPanes";
import { PrecisePolyline } from "~/features/airport-map/components/PrecisePolyline";
import type { StandLine } from "~/features/airport-map/model/standLine.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  lines: StandLine[];
};

const ZOOM_THRESHOLD = 15;
const LINE_WIDTH_M = 0.6;
const MIN_LINE_WIDTH_PX = 0.9;

export function StandLines({ lines }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const scale = metersPerPixel(map.getCenter().lat, zoom);
  return (
    <AirportPaneLayer pane={STAND_LINES_PANE}>
      {zoom >= ZOOM_THRESHOLD && (
        <PrecisePolyline
          positions={lines.map(({ path }) => path)}
          className="chart-stand-line"
          fill={false}
          interactive={false}
          pathOptions={{ weight: Math.max(MIN_LINE_WIDTH_PX, LINE_WIDTH_M / scale) }}
        />
      )}
    </AirportPaneLayer>
  );
}
