import { useMemo, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { JET_BRIDGES_PANE } from "~/features/airport-map/components/chartPanes";
import { PrecisePolygon, PrecisePolyline } from "~/features/airport-map/components/PrecisePolyline";
import { jetBridgeShapes } from "~/features/airport-map/model/calculation/jetBridges.calculation";
import type { JetBridge } from "~/features/airport-map/model/jetBridge.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  bridges: JetBridge[];
};

const ZOOM_THRESHOLD = 15;
const TUNNEL_WIDTH_M = 4;
const CAB_WIDTH_M = 6;
const MIN_TUNNEL_WIDTH_PX = 1.5;
const EDGE_PX = 0.8;

export function JetBridges({ bridges }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const { outlines, walkways, arms, cabs } = useMemo(() => jetBridgeShapes(bridges), [bridges]);
  const scale = metersPerPixel(map.getCenter().lat, zoom);
  const tunnel = Math.max(MIN_TUNNEL_WIDTH_PX, TUNNEL_WIDTH_M / scale);
  const cab = Math.max(MIN_TUNNEL_WIDTH_PX, CAB_WIDTH_M / scale);
  const strips = [
    { key: "arm-edge", positions: arms, className: "chart-jet-bridge-edge", weight: tunnel + 2 * EDGE_PX },
    { key: "cab-edge", positions: cabs, className: "chart-jet-bridge-edge", weight: cab + 2 * EDGE_PX },
    { key: "walkway-edge", positions: walkways, className: "chart-jet-bridge-edge", weight: tunnel + 2 * EDGE_PX },
    { key: "arm", positions: arms, className: "chart-jet-bridge-arm", weight: tunnel },
    { key: "cab", positions: cabs, className: "chart-jet-bridge-arm", weight: cab },
    { key: "walkway", positions: walkways, className: "chart-jet-bridge-walkway", weight: tunnel },
  ];

  return (
    <AirportPaneLayer pane={JET_BRIDGES_PANE}>
      {zoom >= ZOOM_THRESHOLD && (
        <>
          {strips.map(({ key, positions, className, weight }) => (
            <PrecisePolyline
              key={key}
              positions={positions}
              className={className}
              fill={false}
              interactive={false}
              pathOptions={{ weight, lineCap: "butt", lineJoin: "round" }}
            />
          ))}
          <PrecisePolygon positions={outlines} className="chart-jet-bridge" interactive={false} weight={EDGE_PX} />
        </>
      )}
    </AirportPaneLayer>
  );
}
