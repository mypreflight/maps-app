import L from "leaflet";
import { type ReactNode, useEffect, useRef } from "react";
import { LuMinus, LuPlus } from "react-icons/lu";
import { useMap } from "react-leaflet";
import { twMerge } from "tailwind-merge";
import { WIDE_PADDING } from "~/features/airport/model/mapView.model";

type Props = {
  panelWidth?: number;
  className?: string;
};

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
      className="flex size-9 items-center justify-center text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 pointer-coarse:size-11 dark:text-gray-200 dark:hover:bg-gray-800"
    >
      {children}
    </button>
  );
}

export function ZoomControl({ panelWidth = WIDE_PADDING.topLeft[0], className }: Props) {
  const map = useMap();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) L.DomEvent.disableClickPropagation(ref.current);
  }, []);

  /** Around the middle of what the panel leaves free, which is where the airport is. */
  const zoomBy = (steps: number) => {
    const { x, y } = map.getSize();
    const middle = L.point((panelWidth + x) / 2, y / 2);
    map.setZoomAround(middle, Math.min(Math.max(map.getZoom() + steps, map.getMinZoom()), map.getMaxZoom()));
  };

  return (
    <div
      ref={ref}
      className={twMerge(
        "absolute right-4 bottom-9 z-[1000] hidden flex-col divide-y divide-gray-200 overflow-hidden rounded-lg border border-gray-200 bg-white md:flex dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-900",
        className,
      )}
    >
      <ZoomStep label="Zoom in" onClick={() => zoomBy(1)}>
        <LuPlus aria-hidden className="size-5" />
      </ZoomStep>
      <ZoomStep label="Zoom out" onClick={() => zoomBy(-1)}>
        <LuMinus aria-hidden className="size-5" />
      </ZoomStep>
    </div>
  );
}
