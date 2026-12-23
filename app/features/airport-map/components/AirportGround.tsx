import type L from "leaflet";
import { useMemo, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { APRONS_PANE, OUTLINE_PANE, SHOULDER_PANE } from "~/features/airport-map/components/chartPanes";
import { PrecisePolygon, PrecisePolyline } from "~/features/airport-map/components/PrecisePolyline";
import type { Apron } from "~/features/airport-map/model/apron.model";
import type { Pavement } from "~/features/airport-map/model/taxiway.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import type { Runway } from "~/features/runway";
import { computeRunwayRibbons } from "~/features/runway/model/calculation/runwayPairs.calculation";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  outline: L.LatLngTuple[];
  pavement: Pavement[];
  runways: Runway[];
  aprons: Apron[];
};

const SHOULDER_M = 14;
const BAND_M = 8;
const MAX_BAND_PX = 6;
const EDGE_M = 2.4;
const MAX_EDGE_PX = 1.6;

export function AirportGround({ outline, pavement, runways, aprons }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const apronPaths = useMemo(() => aprons.map(({ path }) => path), [aprons]);
  const scale = metersPerPixel(map.getCenter().lat, zoom);
  const weight = (SHOULDER_M * 2) / scale;

  return (
    <>
      <AirportPaneLayer pane={OUTLINE_PANE}>
        <PrecisePolygon positions={outline} className="chart-ground" interactive={false} stroke={false} />
      </AirportPaneLayer>
      <AirportPaneLayer pane={SHOULDER_PANE}>
        {pavement.map(({ id, rings }) => (
          <PrecisePolygon
            key={id}
            positions={rings}
            className="chart-shoulder"
            interactive={false}
            pathOptions={{ weight }}
          />
        ))}
        {computeRunwayRibbons(runways).map(({ key, polygon }) => (
          <PrecisePolygon
            key={key}
            positions={polygon}
            className="chart-shoulder"
            interactive={false}
            pathOptions={{ weight }}
          />
        ))}
      </AirportPaneLayer>
      <AirportPaneLayer pane={APRONS_PANE}>
        <PrecisePolyline
          positions={apronPaths}
          className="chart-apron-band"
          fill={false}
          interactive={false}
          pathOptions={{ weight: 2 * Math.min(MAX_BAND_PX, BAND_M / scale) }}
        />
        <PrecisePolyline
          positions={apronPaths}
          className="chart-apron-edge"
          fill={false}
          interactive={false}
          pathOptions={{ weight: 2 * Math.min(MAX_EDGE_PX, EDGE_M / scale) }}
        />
        {aprons.map(({ id, path }) => (
          <PrecisePolygon key={id} positions={path} className="chart-apron" interactive={false} stroke={false} />
        ))}
      </AirportPaneLayer>
    </>
  );
}
