import { useMemo, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { ONEWAY_PANE } from "~/features/airport-map/components/chartPanes";
import { PrecisePolygon } from "~/features/airport-map/components/PrecisePolyline";
import { onewayArrows } from "~/features/airport-map/model/calculation/taxiwayMarks.calculation";
import type { HoldingPoint, RunwayStrip, Taxiway, TaxiwayColor } from "~/features/airport-map/model/taxiway.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  taxiways: Taxiway[];
  holdingPoints: HoldingPoint[];
  runways: RunwayStrip[];
};

const ZOOM_THRESHOLD = 15;
const COLORS: TaxiwayColor[] = ["yellow", "orange", "blue", "green", "red"];

export function OnewayArrows({ taxiways, holdingPoints, runways }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const scale = metersPerPixel(map.getCenter().lat, zoom);
  const arrows = useMemo(
    () =>
      zoom < ZOOM_THRESHOLD
        ? []
        : COLORS.map((color) => ({
            color,
            rings: onewayArrows(
              taxiways.filter((taxiway) => taxiway.color === color),
              holdingPoints,
              runways,
              scale,
            ),
          })).filter(({ rings }) => rings.length > 0),
    [taxiways, holdingPoints, runways, zoom, scale],
  );

  return (
    <AirportPaneLayer pane={ONEWAY_PANE}>
      {arrows.map(({ color, rings }) => (
        <PrecisePolygon
          key={color}
          positions={rings}
          className={`chart-oneway chart-oneway--${color}`}
          interactive={false}
          weight={1}
        />
      ))}
    </AirportPaneLayer>
  );
}
