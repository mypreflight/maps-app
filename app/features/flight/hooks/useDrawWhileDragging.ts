import { useEffect } from "react";
import { useMap } from "react-leaflet";
import type { DrawingMap } from "~/shared/lib/leafletSetup";

export function useDrawWhileDragging() {
  const map = useMap();

  useEffect(() => {
    const { options } = map as DrawingMap;
    options.drawsWhileDragging = true;
    return () => {
      options.drawsWhileDragging = false;
    };
  }, [map]);
}
