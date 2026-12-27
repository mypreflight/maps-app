import type { WeatherSource } from "~/features/airport/model/airport.model";
import type { AirportTab } from "~/features/airport/model/airportTab.model";

export type Tokens = {
  accessToken: string;
  refreshToken: string;
};

/** What this site needs to know of the person: a name and an email to show, and whose reports they read first. */
export type Account = {
  id: string;
  name: string;
  email: string;
  defaultWeatherSource: WeatherSource;
  defaultAtisSource: WeatherSource;
};

/** Whose weather and whose ATIS a person reads first, chosen here or in the app's settings. */
export type SourceSetting = "defaultWeatherSource" | "defaultAtisSource";

/** Where on this site someone was when they chose to sign in. */
export type SignInOrigin = {
  path: string;
  tab: AirportTab;
};

/** A sign-in on its way through the app, kept until the browser comes back. */
export type PendingSignIn = SignInOrigin & {
  state: string;
  codeVerifier: string;
};

/** The session has ended: signed out on another device, or not used for a week. */
export class SessionEndedError extends Error {}
