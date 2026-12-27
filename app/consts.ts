export const SITE_TITLE = "MyPreflight Maps";
export const HOME_SCREEN_NAME = "Maps";
export const SITE_URL = "https://maps.mypreflight.io";
export const PRIVACY_URL = "https://mypreflight.io/privacy/";
/** The web app, which signs people in for this site. A local run names its own in `.env.local`. */
export const APP_URL = import.meta.env.VITE_APP_URL ?? "https://app.mypreflight.io";
export const SIGN_IN_URL = `${APP_URL}/sign-in/maps`;
export const AUTHOR = { name: "Oskar Barcz", url: "https://barcz.me" };
export const SITE_HEADING = "Airport maps for flight simulation";
export const SITE_HEADLINE = "MyPreflight Maps: airport maps for flight simulation";
export const SITE_DESCRIPTION =
  "Free airport maps for flight simulation. See the runways, taxiways, terminals, stands and gates of any airport we hold, drawn like a printed chart.";
export const SITE_CARD = {
  path: "/social/maps.jpg",
  alt: "MyPreflight Maps, airport maps for flight simulation, beside the end of runway 33 at Warsaw Chopin.",
};
