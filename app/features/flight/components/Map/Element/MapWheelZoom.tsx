import { useMap } from "react-leaflet";
import { useMapWheelZoom } from "~/features/flight/hooks/useMapWheelZoom";

type Props = {
  redraw?: "every-frame" | "on-rest";
};

export function MapWheelZoom({ redraw = "every-frame" }: Props) {
  useMapWheelZoom(useMap(), { redraw });

  return null;
}
