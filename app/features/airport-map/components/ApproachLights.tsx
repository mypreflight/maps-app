import { useMemo, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { APPROACH_LIGHTS_PANE } from "~/features/airport-map/components/chartPanes";
import { PrecisePolyline } from "~/features/airport-map/components/PrecisePolyline";
import type { ApproachLight } from "~/features/airport-map/model/approachLight.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  lights: ApproachLight[];
};

const ZOOM_THRESHOLD = 14;
const LIGHT_WIDTH_M = 1.6;
const MIN_LIGHT_WIDTH_PX = 2;
const OUTLINE_PX = 1.5;

function dotsAt(lights: ApproachLight[]) {
  return lights.map(({ position }) => [position, position]);
}

export function ApproachLights({ lights }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const layers = useMemo(
    () => ({
      outline: dotsAt(lights),
      white: dotsAt(lights.filter(({ color }) => color === "white")),
      red: dotsAt(lights.filter(({ color }) => color === "red")),
    }),
    [lights],
  );
  const width = Math.max(MIN_LIGHT_WIDTH_PX, LIGHT_WIDTH_M / metersPerPixel(map.getCenter().lat, zoom));

  return (
    <AirportPaneLayer pane={APPROACH_LIGHTS_PANE}>
      {zoom >= ZOOM_THRESHOLD && (
        <>
          <PrecisePolyline
            positions={layers.outline}
            className="chart-approach-light--outline"
            fill={false}
            interactive={false}
            noClip
            pathOptions={{ weight: width + OUTLINE_PX }}
          />
          <PrecisePolyline
            positions={layers.white}
            className="chart-approach-light--white"
            fill={false}
            interactive={false}
            noClip
            pathOptions={{ weight: width }}
          />
          <PrecisePolyline
            positions={layers.red}
            className="chart-approach-light--red"
            fill={false}
            interactive={false}
            noClip
            pathOptions={{ weight: width }}
          />
        </>
      )}
    </AirportPaneLayer>
  );
}
