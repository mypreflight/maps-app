import { LuMoon, LuSun } from "react-icons/lu";
import { useThemeSwitch } from "~/shared/hooks/useThemeSwitch";
import { IconSwap } from "~/shared/ui/Display/IconSwap";

type Props = {
  className: string;
};

export function ThemeButton({ className }: Props) {
  const { computedMode, setMode } = useThemeSwitch();
  const isDark = computedMode === "dark";

  return (
    <button
      type="button"
      aria-label={isDark ? "Switch to light" : "Switch to dark"}
      onClick={() => setMode(isDark ? "light" : "dark")}
      className={className}
    >
      <IconSwap
        current={isDark ? "light" : "dark"}
        icons={{ light: <LuSun className="size-5" />, dark: <LuMoon className="size-5" /> }}
      />
    </button>
  );
}
