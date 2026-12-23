import L from "leaflet";
import { useMemo } from "react";
import { Marker } from "react-leaflet";
import type { Airport } from "~/features/airport";
import { FAR_LABEL_PANE } from "~/features/airport-map/components/chartPanes";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { escapeHtml } from "~/shared/lib/escapeHtml";

type Props = {
  airport: Airport;
  isAbove: boolean;
};

export function AirportFarLabel({ airport, isAbove }: Props) {
  const { icaoCode, name, shape } = airport;
  const icon = useMemo(() => {
    return L.divIcon({
      html: `<span class="chart-far-label${isAbove ? " chart-far-label--above" : ""}"><span class="chart-far-label__code">${escapeHtml(icaoCode)}</span><span class="chart-far-label__name">${escapeHtml(name)}</span></span>`,
      className: "map-marker",
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
  }, [icaoCode, name, isAbove]);
  const position = useMemo(() => {
    if (shape === null || shape === undefined || shape.length === 0) return null;
    const bounds = L.latLngBounds(shape.map(({ latitude, longitude }) => [latitude, longitude]));
    return L.latLng(isAbove ? bounds.getNorth() : bounds.getSouth(), bounds.getCenter().lng);
  }, [shape, isAbove]);
  if (position === null) return null;

  return (
    <AirportPaneLayer pane={FAR_LABEL_PANE}>
      <Marker position={position} icon={icon} interactive={false} keyboard={false} />
    </AirportPaneLayer>
  );
}
