import type L from "leaflet";
import { useMemo, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { DISUSED_PANE } from "~/features/airport-map/components/chartPanes";
import { PrecisePolyline } from "~/features/airport-map/components/PrecisePolyline";
import { disusedCrosses } from "~/features/airport-map/model/calculation/taxiwayMarks.calculation";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  paths: L.LatLngTuple[][];
};

const WIDTH_M = 23;
const MIN_WIDTH_PX = 1.5;
const CROSS_WIDTH_M = 1;
const CROSSES_FROM_ZOOM = 15;

export function DisusedTaxiways({ paths }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const scale = metersPerPixel(map.getCenter().lat, zoom);
  const crosses = useMemo(() => (zoom >= CROSSES_FROM_ZOOM ? disusedCrosses(paths, scale) : []), [paths, zoom, scale]);

  return (
    <AirportPaneLayer pane={DISUSED_PANE}>
      <PrecisePolyline
        positions={paths}
        className="chart-disused"
        fill={false}
        interactive={false}
        pathOptions={{ weight: Math.max(MIN_WIDTH_PX, WIDTH_M / scale), lineCap: "butt" }}
      />
      <PrecisePolyline
        positions={crosses}
        className="chart-disused-cross"
        fill={false}
        interactive={false}
        pathOptions={{ weight: Math.max(1, CROSS_WIDTH_M / scale) }}
      />
    </AirportPaneLayer>
  );
}
