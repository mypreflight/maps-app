import { twMerge } from "tailwind-merge";
import { APP_URL } from "~/consts";
import { ThemeButton } from "~/features/airport/components/Map/ThemeButton";

const ACTION =
  "flex h-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 pointer-coarse:h-11 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800";

/** The buttons over a wide map. On a phone they sit on the sheet. */
export function MapActions() {
  return (
    <div className="absolute top-[calc(var(--safe-top)+1rem)] right-4 z-20 hidden gap-3 md:flex">
      <ThemeButton className={twMerge(ACTION, "w-11")} />
      <a href={APP_URL} className={twMerge(ACTION, "px-3.5")}>
        Open MyPreflight
      </a>
    </div>
  );
}
