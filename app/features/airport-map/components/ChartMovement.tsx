import { useEffect } from "react";
import { useMap } from "react-leaflet";
import { MapWheelZoom } from "~/features/flight/components/Map/Element/MapWheelZoom";
import { useDrawWhileDragging } from "~/features/flight/hooks/useDrawWhileDragging";

export function ChartMovement() {
  const map = useMap();
  useDrawWhileDragging();

  useEffect(() => {
    const { zoomSnap } = map.options;
    map.options.zoomSnap = 0;
    return () => {
      map.options.zoomSnap = zoomSnap;
      map.scrollWheelZoom?.enable();
    };
  }, [map]);

  return <MapWheelZoom redraw="on-rest" />;
}
