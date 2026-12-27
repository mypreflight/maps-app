import type { Airport } from "~/features/airport/model/airport.model";
import type { SunDay } from "~/features/airport/model/sun.model";
import { DAY_MS } from "~/shared/lib/time";
import { utcOffsetMs } from "~/shared/lib/timezone";

/** Noon on 1 January 2000, which the formulas count their days from. */
const EPOCH = Date.UTC(2000, 0, 1, 12);
/** Below zero, because air bends the light and the sun has a width: it rises when its upper edge shows. */
const HORIZON_ALTITUDE = -0.833;
const EARTH_TILT = 23.4397;
/** The sun moves on between noon and the horizon, so each round looks again at the time the last one found. */
const ROUNDS = 4;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;
const sin = (degrees: number) => Math.sin(toRadians(degrees));
const cos = (degrees: number) => Math.cos(toRadians(degrees));

type Sun = {
  /** The day, with its fraction, on which the sun is at its highest. */
  transit: number;
  declination: number;
};

function sunAt(day: number, meanNoon: number): Sun {
  const anomaly = 357.5291 + 0.98560028 * day;
  const centre = 1.9148 * sin(anomaly) + 0.02 * sin(2 * anomaly) + 0.0003 * sin(3 * anomaly);
  const longitude = anomaly + centre + 282.9372;
  return {
    transit: meanNoon + 0.0053 * sin(anomaly) - 0.0069 * sin(2 * longitude),
    declination: toDegrees(Math.asin(sin(longitude) * sin(EARTH_TILT))),
  };
}

/** How far the sun turns between noon and the horizon, as a cosine. Past 1 it stays below, and past -1 above. */
function horizonCosine(latitude: number, declination: number): number {
  return (sin(HORIZON_ALTITUDE) - sin(latitude) * sin(declination)) / (cos(latitude) * cos(declination));
}

/** The sunrise equation, a minute or two off at most, for the day it is now at the airport. */
export function sunDay(now: number, { location, timezone }: Pick<Airport, "location" | "timezone">): SunDay {
  const { latitude, longitude } = location;
  const offset = utcOffsetMs(now, timezone);
  const localNoon = Math.floor((now + offset) / DAY_MS) * DAY_MS + DAY_MS / 2 - offset;
  const meanNoon = Math.round((localNoon - EPOCH) / DAY_MS + longitude / 360) - longitude / 360;

  const horizonAt = (side: -1 | 1): number | null => {
    let day = meanNoon;
    for (let round = 0; round < ROUNDS; round++) {
      const { transit, declination } = sunAt(day, meanNoon);
      const cosine = horizonCosine(latitude, declination);
      if (Math.abs(cosine) > 1) return null;
      day = transit + (side * toDegrees(Math.acos(cosine))) / 360;
    }
    return EPOCH + day * DAY_MS;
  };

  return {
    sunriseAt: horizonAt(-1),
    sunsetAt: horizonAt(1),
    isUpAtNoon: horizonCosine(latitude, sunAt(meanNoon, meanNoon).declination) < 1,
  };
}
