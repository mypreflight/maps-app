import L from "leaflet";
import { useEffect, useRef } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import {
  type MapPadding,
  PHONE_AIRPORT_PADDING,
  PHONE_LIST_PADDING,
  START_BOUNDS,
  WIDE_PADDING,
} from "~/features/airport/model/mapView.model";

type Props = {
  airports: AirportMarker[];
  isWide: boolean;
  bounds: L.LatLngBounds | null;
  isAirportOpen: boolean;
  onAirportsInView: (airports: AirportMarker[]) => void;
};

type View = {
  center: L.LatLng;
  zoom: number;
};

const CLOSEST_ZOOM_ON_OPEN = 17;
const ZOOM_BACK_OUT = 6;

function fitOptions({ topLeft, bottomRight }: MapPadding): L.FitBoundsOptions {
  return {
    paddingTopLeft: topLeft,
    paddingBottomRight: bottomRight,
    maxZoom: CLOSEST_ZOOM_ON_OPEN,
    animate: false,
  };
}

/** The part of the map the panel leaves free. */
function visibleBounds(map: L.Map, isWide: boolean): L.LatLngBounds {
  const { x, y } = map.getSize();
  const left = isWide ? WIDE_PADDING.topLeft[0] : 0;
  const bottom = isWide ? y : y - PHONE_LIST_PADDING.bottomRight[1];
  return L.latLngBounds(map.containerPointToLatLng([left, 0]), map.containerPointToLatLng([x, bottom]));
}

export function MapCamera({ airports, isWide, bounds, isAirportOpen, onAirportsInView }: Props) {
  const map = useMap();
  const listView = useRef<View | null>(null);
  const isPlaced = useRef(false);
  const isAtAirport = useRef(false);
  const isFirstView = useRef(true);

  const reportInView = () => {
    if (!isPlaced.current || isAirportOpen) return;
    const visible = visibleBounds(map, isWide);
    onAirportsInView(airports.filter(({ location }) => visible.contains([location.latitude, location.longitude])));
  };

  useMapEvents({ moveend: reportInView, resize: reportInView });

  // biome-ignore lint/correctness/useExhaustiveDependencies: the camera follows the open airport, not the panel's width
  useEffect(() => {
    if (!isPlaced.current) {
      map.fitBounds(START_BOUNDS, fitOptions(isWide ? WIDE_PADDING : PHONE_LIST_PADDING));
      isPlaced.current = true;
    }
    if (isAirportOpen) {
      if (bounds === null) return;
      if (!isAtAirport.current && !isFirstView.current) {
        listView.current = { center: map.getCenter(), zoom: map.getZoom() };
      }
      map.fitBounds(bounds, fitOptions(isWide ? WIDE_PADDING : PHONE_AIRPORT_PADDING));
      isAtAirport.current = true;
      return;
    }
    if (isAtAirport.current) {
      const view = listView.current ?? { center: map.getCenter(), zoom: ZOOM_BACK_OUT };
      map.setView(view.center, view.zoom, { animate: false });
    }
    isAtAirport.current = false;
    isFirstView.current = false;
    listView.current = null;
  }, [map, isAirportOpen, bounds]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the map's own moves report through its events
  useEffect(reportInView, [airports, isAirportOpen, isWide]);

  return null;
}
