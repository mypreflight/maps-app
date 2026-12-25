import type L from "leaflet";
import { twMerge } from "tailwind-merge";
import { CompassButton } from "~/features/airport/components/Map/CompassButton";
import { PhoneMapCredits } from "~/features/airport/components/Map/MapCredits";
import { ROUND_BUTTON } from "~/features/airport/components/Map/roundButton";
import { ThemeButton } from "~/features/airport/components/Map/ThemeButton";

type Props = {
  map: L.Map | null;
};

/** What a phone keeps at the bottom of the map: above the sheet, moving with it, or at the bottom of the screen. */
export function SheetControls({ map }: Props) {
  return (
    <div className="flex items-end justify-between gap-2 px-3 pb-2.5">
      <PhoneMapCredits />
      <div className="flex flex-col gap-2">
        <CompassButton
          map={map}
          className={twMerge(ROUND_BUTTON, "pointer-events-auto animate-in fade-in zoom-in-75")}
        />
        <ThemeButton className={twMerge(ROUND_BUTTON, "pointer-events-auto")} />
      </div>
    </div>
  );
}
