import { useEffect, useState } from "react";
import { toTheme } from "~/features/embed/model/mapper/embedRequest.mapper";
import type { ThemeMode } from "~/shared/hooks/useThemeSwitch";

const FLOWBITE_THEME_EVENT = "flowbite-theme-mode-sync";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * Follows the theme of the page around the frame. Flowbite's own switch would store it, and a frame on mypreflight.io
 * shares its storage with this site, so it would change the theme a visitor chose here.
 */
export function useEmbedTheme(initial: ThemeMode) {
  const [theme, setTheme] = useState(initial);

  useEffect(() => {
    const follow = ({ source, data }: MessageEvent) => {
      const next = source === window.parent ? toTheme(data?.theme) : null;
      if (next !== null) setTheme(next);
    };
    window.addEventListener("message", follow);
    return () => window.removeEventListener("message", follow);
  }, []);

  useEffect(() => {
    const system = window.matchMedia(DARK_QUERY);
    const show = () => {
      document.documentElement.classList.toggle("dark", theme === "auto" ? system.matches : theme === "dark");
      document.dispatchEvent(new CustomEvent(FLOWBITE_THEME_EVENT, { detail: theme }));
    };
    show();
    system.addEventListener("change", show);
    return () => system.removeEventListener("change", show);
  }, [theme]);
}
