import L from "leaflet";
import { useEffect, useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { type AirportCluster, clusterAirports } from "~/features/airport/model/calculation/airportClusters.calculation";
import { isFlagship } from "~/features/airport/model/calculation/airportSearch.calculation";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";

type Props = {
  airports: AirportMarker[];
  onOpen: (airport: AirportMarker) => void;
};

const TARGET_SIZE = 44;
const CLUSTER_PADDING: L.PointTuple = [96, 96];
const CLOSEST_ZOOM_ON_CLUSTER = 10;

function airportIcon(airport: AirportMarker): L.DivIcon {
  const variant = isFlagship(airport) ? " airport-marker-flagship" : "";
  return L.divIcon({
    className: `airport-marker${variant}`,
    html: `<span class="airport-marker-dot"></span><span class="airport-marker-code">${escapeHtml(airport.icaoCode)}</span>`,
    iconSize: [TARGET_SIZE, TARGET_SIZE],
  });
}

function clusterIcon(count: number): L.DivIcon {
  return L.divIcon({
    className: "airport-marker",
    html: `<span class="airport-marker-cluster">${count}</span>`,
    iconSize: [TARGET_SIZE, TARGET_SIZE],
  });
}

function clustersAt(map: L.Map, airports: AirportMarker[], zoom: number): AirportCluster[] {
  return clusterAirports(
    airports.map((airport) => {
      const { x, y } = map.project([airport.location.latitude, airport.location.longitude], zoom);
      return { airport, x, y };
    }),
  );
}

function keyOf({ airports }: AirportCluster): string {
  return airports.map(({ icaoCode }) => icaoCode).join("-");
}

/** The panel lists the same airports for the keyboard, so the markers stay out of the tab order. */
export function AirportMarkers({ airports, onOpen }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());

  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  useEffect(() => setZoom(map.getZoom()), [map]);

  const clusters = useMemo(() => clustersAt(map, airports, zoom), [map, airports, zoom]);
  const icons = useMemo(
    () =>
      clusters.map(({ airports: together }) =>
        together.length === 1 ? airportIcon(together[0]) : clusterIcon(together.length),
      ),
    [clusters],
  );

  const open = ({ airports: together }: AirportCluster) => {
    if (together.length === 1) {
      onOpen(together[0]);
      return;
    }
    const bounds = L.latLngBounds(
      together.map(({ location }): L.LatLngTuple => [location.latitude, location.longitude]),
    );
    const closest = Math.min(map.getBoundsZoom(bounds, false, L.point(CLUSTER_PADDING)), CLOSEST_ZOOM_ON_CLUSTER);
    map.setView(bounds.getCenter(), Math.max(closest, zoom + 1), { animate: !prefersReducedMotion() });
  };

  return clusters.map((cluster, index) => (
    <Marker
      key={keyOf(cluster)}
      position={map.unproject([cluster.x, cluster.y], zoom)}
      icon={icons[index]}
      keyboard={false}
      eventHandlers={{ click: () => open(cluster) }}
    />
  ));
}
