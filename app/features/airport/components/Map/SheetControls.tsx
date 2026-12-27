import type L from "leaflet";
import type { ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { CompassButton } from "~/features/airport/components/Map/CompassButton";
import { PhoneMapCredits } from "~/features/airport/components/Map/MapCredits";
import { ProjectionButton } from "~/features/airport/components/Map/ProjectionButton";
import { ROUND_BUTTON } from "~/features/airport/components/Map/roundButton";
import { ThemeButton } from "~/features/airport/components/Map/ThemeButton";
import type { MapProjection } from "~/features/airport/model/mapProjection.model";

type Props = {
  map: L.Map | null;
  /** Null while there is nothing to switch. */
  projection: MapProjection | null;
  onProjectionChange: (projection: MapProjection) => void;
  /** Whether the sheet's half circle stands under the buttons, in line with them. */
  hasHandle: boolean;
  filters: ReactNode;
};

/** What a phone keeps at the bottom of the map: above the sheet, moving with it, or at the bottom of the screen. */
export function SheetControls({ map, projection, onProjectionChange, hasHandle, filters }: Props) {
  return (
    <div className="flex items-end justify-between gap-2 px-3 pb-2.5">
      <PhoneMapCredits />
      <div className={twMerge("flex flex-col gap-2", hasHandle && "pb-8.5")}>
        <CompassButton
          map={map}
          className={twMerge(ROUND_BUTTON, "pointer-events-auto animate-in fade-in zoom-in-75")}
        />
        {projection !== null && (
          <ProjectionButton
            projection={projection}
            onChange={onProjectionChange}
            className={twMerge(ROUND_BUTTON, "pointer-events-auto")}
          />
        )}
        {filters}
        <ThemeButton className={twMerge(ROUND_BUTTON, "pointer-events-auto")} />
      </div>
    </div>
  );
}
