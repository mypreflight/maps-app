import L from "leaflet";
import { useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { useViewBounds } from "~/features/airport-map/hooks/useViewBounds";
import type { AreaName } from "~/features/airport-map/model/calculation/airportNames.calculation";
import { hasRoomForName } from "~/features/airport-map/model/calculation/apronNamePlace.calculation";
import { labelsWithRoom } from "~/features/airport-map/model/calculation/taxiwayLabels.calculation";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  names: AreaName[];
  className: string;
  fromZoom: number;
};

export function AreaNames({ names, className, fromZoom }: Props) {
  const map = useMap();
  const view = useViewBounds();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const shown = useMemo(() => {
    if (zoom < fromZoom || names.length === 0) return [];
    const scale = metersPerPixel(names[0].position[0], zoom);
    return labelsWithRoom(
      names.filter(({ clearance }) => hasRoomForName(clearance, scale)),
      scale,
    ).map((name) => ({
      ...name,
      icon: L.divIcon({
        html: `<span class="${className}">${escapeHtml(name.ref)}</span>`,
        className: "map-marker",
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
    }));
  }, [names, className, fromZoom, zoom]);

  return (
    <>
      {shown
        .filter(({ position }) => view.contains(position))
        .map(({ key, position, icon }) => (
          <Marker key={key} position={position} icon={icon} interactive={false} keyboard={false} />
        ))}
    </>
  );
}
