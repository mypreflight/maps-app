import { useMemo, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { CONSTRUCTION_PANE } from "~/features/airport-map/components/chartPanes";
import { PrecisePolygon, PrecisePolyline } from "~/features/airport-map/components/PrecisePolyline";
import type { ConstructionSite } from "~/features/airport-map/model/constructionSite.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import type { ConstructionType } from "~/features/ground-detail/model/groundDetail.model";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  sites: ConstructionSite[];
};

const TAXIWAY_WIDTH_M = 23;
const MIN_TAXIWAY_WIDTH_PX = 1.5;
const EDGE_PX = 1;

export function ConstructionSites({ sites }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const { areas, buildings, taxiways } = useMemo(() => {
    const pathsOf = (wanted: ConstructionType) => sites.filter(({ kind }) => kind === wanted).map(({ path }) => path);
    return { areas: pathsOf("area"), buildings: pathsOf("building"), taxiways: pathsOf("taxiway") };
  }, [sites]);
  const width = Math.max(MIN_TAXIWAY_WIDTH_PX, TAXIWAY_WIDTH_M / metersPerPixel(map.getCenter().lat, zoom));

  return (
    <AirportPaneLayer pane={CONSTRUCTION_PANE}>
      <PrecisePolygon positions={areas} className="chart-construction" interactive={false} weight={EDGE_PX} />
      <PrecisePolyline
        positions={taxiways}
        className="chart-construction-edge"
        fill={false}
        interactive={false}
        pathOptions={{ weight: width + 2 * EDGE_PX, lineCap: "butt" }}
      />
      <PrecisePolyline
        positions={taxiways}
        className="chart-construction-strip"
        fill={false}
        interactive={false}
        pathOptions={{ weight: width, lineCap: "butt" }}
      />
      <PrecisePolygon
        positions={buildings}
        className="chart-construction chart-construction--building"
        interactive={false}
        weight={EDGE_PX}
      />
    </AirportPaneLayer>
  );
}
