import {
  type AirportWeatherReport,
  WeatherInformationType,
  type WeatherSource,
} from "~/features/airport/model/airport.model";
import { decodeMetar } from "~/features/airport/model/mapper/metar.mapper";
import type { Wind } from "~/features/airport/model/wind.model";

export function metarWind(reports: AirportWeatherReport[], preferred: WeatherSource): Wind | null {
  const metars = reports.filter((report) => report.informationType === WeatherInformationType.Metar);
  const metar = metars.find((report) => report.source === preferred) ?? metars[0];

  if (metar === undefined) {
    return null;
  }

  const wind = decodeMetar(metar.content, new Date(metar.lastFetched)).wind;

  return wind === null ? null : { direction: wind.direction, speed: wind.speed };
}
