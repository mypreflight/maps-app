import {
  AtisSource,
  DEFAULT_WEATHER_SOURCE,
  WeatherInformationType,
  WeatherSource,
} from "~/features/airport/model/airport.model";

export function allWeatherSources(): WeatherSource[] {
  return [WeatherSource.AviationWeatherGov, WeatherSource.SayIntentions];
}

export function resolveWeatherSource(source: WeatherSource | null | undefined): WeatherSource {
  return source && allWeatherSources().includes(source) ? source : DEFAULT_WEATHER_SOURCE;
}

export function allAtisSources(): AtisSource[] {
  return [AtisSource.SayIntentions, AtisSource.Real];
}

export function allAtisInformationTypes(): WeatherInformationType[] {
  return [WeatherInformationType.Atis, WeatherInformationType.AtisDeparture, WeatherInformationType.AtisArrival];
}
