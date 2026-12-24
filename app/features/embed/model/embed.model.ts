import type { ThemeMode } from "~/shared/hooks/useThemeSwitch";

export type EmbedView = {
  center: [number, number];
  zoom: number;
};

export type EmbedRequest = {
  code: string | null;
  view: EmbedView | null;
  theme: ThemeMode;
};

/** What the frame tells the page around it. "left" is Escape: the stands alone can be 40 stops for the Tab key. */
export type EmbedMessage = "ready" | "failed" | "left";
