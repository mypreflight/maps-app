import { useEmbedTheme } from "~/features/embed/hooks/useEmbedTheme";
import type { ThemeMode } from "~/shared/hooks/useThemeSwitch";

type Props = {
  initial: ThemeMode;
};

/** Stands after `MapTileLayer` inside the map, because the basemap hears only a theme announced once it is there. */
export function EmbedTheme({ initial }: Props) {
  useEmbedTheme(initial);

  return null;
}
