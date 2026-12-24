import type L from "leaflet";
import { useEffect } from "react";
import { useMap } from "react-leaflet";

type Props = {
  bounds: L.LatLngBounds;
};

const PADDING: L.PointTuple = [24, 24];

/** Shows the whole airport, for a frame that asks for no view of its own. */
export function EmbedCamera({ bounds }: Props) {
  const map = useMap();

  useEffect(() => {
    map.fitBounds(bounds, { padding: PADDING, animate: false });
  }, [map, bounds]);

  return null;
}
