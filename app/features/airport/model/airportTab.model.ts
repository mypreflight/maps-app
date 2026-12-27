export type AirportTab = "info" | "weather" | "notams";

/** What the app has and this site only shows to someone signed in. */
export type SignedInTab = Exclude<AirportTab, "info">;

export const AIRPORT_TABS: AirportTab[] = ["info", "weather", "notams"];

export const TAB_NAMES: Record<AirportTab, string> = {
  info: "Info",
  weather: "Weather",
  notams: "NOTAMs",
};
