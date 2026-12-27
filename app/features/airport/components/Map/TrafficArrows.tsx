import { useMemo, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import type { RunwaysInUse } from "~/features/airport/model/atis.model";
import { chevronScale, trafficArrows } from "~/features/airport/model/calculation/trafficArrows.calculation";
import { ILS_PANE } from "~/features/airport-map/components/chartPanes";
import { PrecisePolyline } from "~/features/airport-map/components/PrecisePolyline";
import type { Runway } from "~/features/runway";
import {
  BADGE_OFFSET_PX,
  BADGE_RADIUS_PX,
  badgeScale,
} from "~/features/runway/model/calculation/runwayBadge.calculation";
import { computeRunwayRibbons } from "~/features/runway/model/calculation/runwayPairs.calculation";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  runways: Runway[];
  runwaysInUse: RunwaysInUse;
  closedRunwayIds: string[];
};

const CLEAR_OF_BADGE_PX = 8;
const LINE_PX = 3;
const CASING_PX = 5.5;

/** Which way the traffic goes: chevrons in to a runway in use for landing, and out over the far end of one for takeoff. A closed runway is red, so it has none. */
export function TrafficArrows({ runways, runwaysInUse, closedRunwayIds }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const ribbons = useMemo(() => computeRunwayRibbons(runways), [runways]);
  const arrows = useMemo(
    () =>
      ribbons
        .filter(({ ends }) => !ends.some(({ id }) => closedRunwayIds.includes(id)))
        .flatMap((ribbon) => {
          const metresPerPx = metersPerPixel(ribbon.centerline[0][0], zoom);
          const badge = (BADGE_OFFSET_PX + BADGE_RADIUS_PX) * badgeScale(zoom, ribbon.width / metresPerPx);
          return trafficArrows(ribbon, runwaysInUse, metresPerPx, (badge + CLEAR_OF_BADGE_PX) * metresPerPx);
        }),
    [ribbons, runwaysInUse, closedRunwayIds, zoom],
  );

  if (arrows.length === 0) return null;

  const metresPerPx = metersPerPixel(ribbons[0].centerline[0][0], zoom);
  const growth = chevronScale(metresPerPx) / metresPerPx;

  return (
    <>
      <PrecisePolyline
        key={`casing-${zoom}`}
        pane={ILS_PANE.name}
        positions={arrows}
        className="chart-traffic-casing"
        fill={false}
        interactive={false}
        weight={CASING_PX * growth}
      />
      <PrecisePolyline
        key={`line-${zoom}`}
        pane={ILS_PANE.name}
        positions={arrows}
        className="chart-traffic"
        fill={false}
        interactive={false}
        weight={LINE_PX * growth}
      />
    </>
  );
}
