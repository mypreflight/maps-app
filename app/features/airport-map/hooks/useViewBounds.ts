import { useRef, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";

const MARGIN = 0.4;
const REFILL_MARGIN = 0.1;

export function useViewBounds() {
  const map = useMap();
  const [bounds, setBounds] = useState(() => map.getBounds().pad(MARGIN));
  const covered = useRef(bounds);
  const cover = () => {
    covered.current = map.getBounds().pad(MARGIN);
    setBounds(covered.current);
  };
  useMapEvents({
    move: () => {
      if (!covered.current.contains(map.getBounds().pad(REFILL_MARGIN))) cover();
    },
    zoomend: cover,
  });
  return bounds;
}
