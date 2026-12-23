import { LuMoon, LuSun } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { APP_URL } from "~/consts";
import { useThemeSwitch } from "~/shared/hooks/useThemeSwitch";
import { IconSwap } from "~/shared/ui/Display/IconSwap";

const ACTION =
  "flex h-11 items-center justify-center rounded-lg border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 md:h-9 md:pointer-coarse:h-11 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800";

export function MapActions() {
  const { computedMode, setMode } = useThemeSwitch();
  const isDark = computedMode === "dark";

  return (
    <div className="absolute top-9 right-2 z-20 flex gap-2 md:top-4 md:right-4 md:gap-3">
      <button
        type="button"
        aria-label={isDark ? "Switch to light" : "Switch to dark"}
        onClick={() => setMode(isDark ? "light" : "dark")}
        className={twMerge(ACTION, "w-11")}
      >
        <IconSwap
          current={isDark ? "light" : "dark"}
          icons={{ light: <LuSun className="size-5" />, dark: <LuMoon className="size-5" /> }}
        />
      </button>
      <a href={APP_URL} className={twMerge(ACTION, "px-3.5")}>
        Open MyPreflight
      </a>
    </div>
  );
}
