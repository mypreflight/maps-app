import type L from "leaflet";
import { useEffect, useRef } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { freeFrame } from "~/features/airport/components/Map/freeFrame";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { airportInView } from "~/features/airport/model/calculation/airportInView.calculation";
import {
  type MapPadding,
  PHONE_AIRPORT_PADDING,
  PHONE_LIST_PADDING,
  START_BOUNDS,
  WIDE_PADDING,
} from "~/features/airport/model/mapView.model";
import { containerToFramePoint, frameToContainerPoint, stopTurning, turnMap } from "~/shared/lib/mapTurn";
import { readSafeArea } from "~/shared/lib/safeArea";

type Props = {
  airports: AirportMarker[];
  isWide: boolean;
  bounds: L.LatLngBounds | null;
  openId: string | null;
  isAirportOpen: boolean;
  onAirportsInView: (airports: AirportMarker[]) => void;
  onAirportInView: (airport: AirportMarker | null) => void;
};

type MapsChoice = {
  airportId: string | null;
};

type View = {
  center: L.LatLng;
  zoom: number;
};

const CLOSEST_ZOOM_ON_OPEN = 17;
const ZOOM_BACK_OUT = 6;

function fitOptions({ topLeft, bottomRight }: MapPadding): L.FitBoundsOptions {
  const covered = readSafeArea();
  return {
    paddingTopLeft: [topLeft[0], topLeft[1] + covered.top],
    paddingBottomRight: [bottomRight[0], bottomRight[1] + covered.bottom],
    maxZoom: CLOSEST_ZOOM_ON_OPEN,
    animate: false,
  };
}

/**
 * Moves the map to the airport someone opens, and opens the airport the map is brought to. An airport the map opened or
 * closed by itself leaves the view alone. One someone picks is shown north up.
 */
export function MapCamera({
  airports,
  isWide,
  bounds,
  openId,
  isAirportOpen,
  onAirportsInView,
  onAirportInView,
}: Props) {
  const map = useMap();
  const listView = useRef<View | null>(null);
  const isPlaced = useRef(false);
  const isFirstView = useRef(true);
  const shownId = useRef<string | null>(null);
  const mapsChoice = useRef<MapsChoice | null>(null);

  const reportInView = () => {
    if (!isPlaced.current || isAirportOpen) return;
    const free = freeFrame(map, isWide);
    const isInView = ({ location }: AirportMarker) =>
      free.contains(containerToFramePoint(map, map.latLngToContainerPoint([location.latitude, location.longitude])));
    onAirportsInView(airports.filter(isInView));
  };

  const follow = () => {
    const isOnItsWay = isAirportOpen ? openId === null || openId !== shownId.current : shownId.current !== null;
    if (!isPlaced.current || isOnItsWay) return;
    const middle = map.containerPointToLatLng(frameToContainerPoint(map, freeFrame(map, isWide).getCenter()));
    const airport = airportInView(airports, middle, map.getZoom(), openId);
    const airportId = airport?.id ?? null;
    if (airportId === openId || mapsChoice.current?.airportId === airportId) return;
    mapsChoice.current = { airportId };
    onAirportInView(airport);
  };

  const settle = () => {
    follow();
    reportInView();
  };

  useMapEvents({ zoom: follow, moveend: settle, resize: reportInView });

  // biome-ignore lint/correctness/useExhaustiveDependencies: the camera follows the open airport, not the panel's width
  useEffect(() => {
    if (!isPlaced.current) {
      map.fitBounds(START_BOUNDS, fitOptions(isWide ? WIDE_PADDING : PHONE_LIST_PADDING));
      isPlaced.current = true;
    }
    if (isAirportOpen && openId === null) return;
    if (mapsChoice.current !== null && mapsChoice.current.airportId === openId) {
      shownId.current = openId;
      listView.current = null;
      return;
    }
    if (openId !== null) {
      if (bounds === null || shownId.current === openId) return;
      mapsChoice.current = null;
      if (shownId.current === null && !isFirstView.current) {
        listView.current = { center: map.getCenter(), zoom: map.getZoom() };
      }
      stopTurning(map);
      turnMap(map, 0);
      map.fitBounds(bounds, fitOptions(isWide ? WIDE_PADDING : PHONE_AIRPORT_PADDING));
      shownId.current = openId;
      return;
    }
    if (shownId.current !== null) {
      const view = listView.current ?? { center: map.getCenter(), zoom: ZOOM_BACK_OUT };
      map.setView(view.center, view.zoom, { animate: false });
    }
    mapsChoice.current = null;
    shownId.current = null;
    isFirstView.current = false;
    listView.current = null;
  }, [map, isAirportOpen, openId, bounds]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the map's own moves report through its events
  useEffect(reportInView, [airports, isAirportOpen, isWide]);

  return null;
}
