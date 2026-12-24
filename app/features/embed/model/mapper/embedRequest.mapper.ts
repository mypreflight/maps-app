import type { EmbedRequest, EmbedView } from "~/features/embed/model/embed.model";
import type { ThemeMode } from "~/shared/hooks/useThemeSwitch";

const THEMES: ThemeMode[] = ["light", "dark", "auto"];
const LATITUDE_LIMIT = 85;
const LONGITUDE_LIMIT = 180;
const FURTHEST_ZOOM = 1;
const CLOSEST_ZOOM = 20;

function isWithin(value: number, from: number, to: number): boolean {
  return Number.isFinite(value) && value >= from && value <= to;
}

function toView(at: string | null, zoomText: string | null): EmbedView | null {
  if (at === null || zoomText === null) return null;
  const [latitude = Number.NaN, longitude = Number.NaN] = at.split(",").map(Number.parseFloat);
  const zoom = Number.parseFloat(zoomText);
  const isOnMap =
    isWithin(latitude, -LATITUDE_LIMIT, LATITUDE_LIMIT) &&
    isWithin(longitude, -LONGITUDE_LIMIT, LONGITUDE_LIMIT) &&
    isWithin(zoom, FURTHEST_ZOOM, CLOSEST_ZOOM);
  return isOnMap ? { center: [latitude, longitude], zoom } : null;
}

export function toTheme(value: unknown): ThemeMode | null {
  return THEMES.find((theme) => theme === value) ?? null;
}

/** Reads `?airport=EPWA&at=52.171,20.968&zoom=17&theme=dark`. Without a usable view the whole airport is shown. */
export function toEmbedRequest(search: URLSearchParams): EmbedRequest {
  return {
    code: search.get("airport"),
    view: toView(search.get("at"), search.get("zoom")),
    theme: toTheme(search.get("theme")) ?? "auto",
  };
}
