import L from "leaflet";
import type { Map as GlMap } from "maplibre-gl";
import type { ReactNode } from "react";
import { LuMinus, LuPlus } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { CompassButton } from "~/features/airport/components/Map/CompassButton";
import { ROUND_BUTTON } from "~/features/airport/components/Map/roundButton";
import { WIDE_PADDING } from "~/features/airport/model/mapView.model";
import { frameSize, frameToContainerPoint } from "~/shared/lib/mapTurn";

const GLOBE_STEP_MS = 250;

type StepProps = {
  label: string;
  onClick: () => void;
  children: ReactNode;
};

function ZoomStep({ label, onClick, children }: StepProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-11 items-center justify-center text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 dark:text-gray-200 dark:hover:bg-gray-800"
    >
      {children}
    </button>
  );
}

type Props = {
  map: L.Map | null;
  /** While the globe is what someone sees, the buttons move it. */
  globe?: GlMap | null;
  panelWidth?: number;
  className?: string;
  /** What stands over the zoom buttons. */
  children?: ReactNode;
};

/** Beside the map, not in it, so that it stays put while the map turns. */
export function ZoomControl({ map, globe = null, panelWidth = WIDE_PADDING.topLeft[0], className, children }: Props) {
  /** Around the middle of what the panel leaves free, which is where the airport is. */
  const zoomBy = (steps: number) => {
    if (globe !== null) {
      globe.easeTo({ zoom: globe.getZoom() + steps, duration: GLOBE_STEP_MS });
      return;
    }
    if (map === null) return;
    const { x, y } = frameSize(map);
    const middle = frameToContainerPoint(map, L.point((panelWidth + x) / 2, y / 2));
    map.setZoomAround(middle, Math.min(Math.max(map.getZoom() + steps, map.getMinZoom()), map.getMaxZoom()));
  };

  return (
    <div className={twMerge("absolute right-5 bottom-5 z-10 hidden flex-col items-center gap-2 md:flex", className)}>
      <CompassButton map={map} className={ROUND_BUTTON} />
      {children}
      <div className="flex flex-col divide-y divide-gray-200 overflow-hidden rounded-full border border-gray-200 bg-white dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-900">
        <ZoomStep label="Zoom in" onClick={() => zoomBy(1)}>
          <LuPlus aria-hidden className="size-5" />
        </ZoomStep>
        <ZoomStep label="Zoom out" onClick={() => zoomBy(-1)}>
          <LuMinus aria-hidden className="size-5" />
        </ZoomStep>
      </div>
    </div>
  );
}
