import type L from "leaflet";
import { twMerge } from "tailwind-merge";
import { CompassButton } from "~/features/airport/components/Map/CompassButton";
import { PhoneMapCredits } from "~/features/airport/components/Map/MapCredits";
import { ThemeButton } from "~/features/airport/components/Map/ThemeButton";

type Props = {
  map: L.Map | null;
};

const BUTTON =
  "pointer-events-auto flex size-12 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 transition-transform active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 motion-reduce:transition-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200";

/** What a phone keeps at the bottom of the map: above the sheet, moving with it, or at the bottom of the screen. */
export function SheetControls({ map }: Props) {
  return (
    <div className="flex items-end justify-between gap-2 px-3 pb-2.5">
      <PhoneMapCredits />
      <div className="flex flex-col gap-2">
        <CompassButton map={map} className={twMerge(BUTTON, "animate-in fade-in zoom-in-75")} />
        <ThemeButton className={BUTTON} />
      </div>
    </div>
  );
}
