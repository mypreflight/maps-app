import { SIGN_IN_URL } from "~/consts";
import type { SignedInTab } from "~/features/airport/model/airportTab.model";

/** Signing in leads on to the same airport in the app's Airports library, whose tabs have the same names. */
export function signInLink(airportId: string, tab: SignedInTab): string {
  return `${SIGN_IN_URL}?returnTo=${encodeURIComponent(`/airports-library/${airportId}/${tab}`)}`;
}
