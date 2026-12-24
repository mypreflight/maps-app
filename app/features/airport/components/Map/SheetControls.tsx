import { PhoneMapCredits } from "~/features/airport/components/Map/MapCredits";
import { ThemeButton } from "~/features/airport/components/Map/ThemeButton";

/** What a phone keeps just above the sheet, moving with it. */
export function SheetControls() {
  return (
    <div className="flex items-end justify-between gap-2 px-2 pb-2">
      <PhoneMapCredits />
      <ThemeButton className="pointer-events-auto flex size-11 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-sm transition-transform active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 motion-reduce:transition-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200" />
    </div>
  );
}
