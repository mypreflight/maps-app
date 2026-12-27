import {
  CloudCover,
  type CloudLayer,
  FlightCategory,
  type WeatherConditions,
} from "~/features/airport/model/metar.model";

const METRES_PER_STATUTE_MILE = 1609.344;
const CEILING_COVERS = new Set([CloudCover.Broken, CloudCover.Overcast, CloudCover.VerticalVisibility]);

export function ceilingLayer(clouds: CloudLayer[]): CloudLayer | null {
  return (
    clouds
      .filter((layer) => CEILING_COVERS.has(layer.cover) && layer.baseFeet !== null)
      .sort((left, right) => (left.baseFeet ?? 0) - (right.baseFeet ?? 0))[0] ?? null
  );
}

function visibilityMiles(conditions: WeatherConditions): number | null {
  if (conditions.visibility === null) {
    return null;
  }

  return conditions.visibility.statuteMiles ?? conditions.visibility.metres / METRES_PER_STATUTE_MILE;
}

function knowsCeiling(conditions: WeatherConditions): boolean {
  return conditions.cavok || conditions.skyClear || conditions.clouds.length > 0;
}

export function flightCategory(conditions: WeatherConditions): FlightCategory | null {
  const miles = visibilityMiles(conditions);
  const ceiling = ceilingLayer(conditions.clouds)?.baseFeet ?? null;

  if (miles === null && !knowsCeiling(conditions)) {
    return null;
  }

  const lowestCeiling = ceiling ?? Number.POSITIVE_INFINITY;
  const lowestVisibility = miles ?? Number.POSITIVE_INFINITY;

  if (lowestCeiling < 500 || lowestVisibility < 1) {
    return FlightCategory.Lifr;
  }
  if (lowestCeiling < 1000 || lowestVisibility < 3) {
    return FlightCategory.Ifr;
  }
  if (lowestCeiling <= 3000 || lowestVisibility <= 5) {
    return FlightCategory.Mvfr;
  }
  return FlightCategory.Vfr;
}

export function overlayConditions(prevailing: WeatherConditions, change: WeatherConditions): WeatherConditions {
  const reportsSky = change.clouds.length > 0 || change.skyClear || change.cavok;

  return {
    wind: change.wind ?? prevailing.wind,
    calm: change.wind !== null ? change.calm : prevailing.calm,
    visibility: change.visibility ?? prevailing.visibility,
    cavok: change.cavok || (!reportsSky && change.visibility === null && prevailing.cavok),
    phenomena: change.phenomena.length > 0 || change.noSignificantWeather ? change.phenomena : prevailing.phenomena,
    noSignificantWeather: change.noSignificantWeather,
    clouds: reportsSky ? change.clouds : prevailing.clouds,
    skyClear: reportsSky ? change.skyClear : prevailing.skyClear,
    unread: change.unread,
  };
}
