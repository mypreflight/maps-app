import { AtisSource, DEFAULT_ATIS_SOURCE, WeatherSource } from "~/features/airport/model/airport.model";

const ATIS_SOURCE_OF_PROVIDER: Partial<Record<WeatherSource, AtisSource>> = {
  [WeatherSource.SayIntentions]: AtisSource.SayIntentions,
  [WeatherSource.FaaDatis]: AtisSource.Real,
  [WeatherSource.AtisGuru]: AtisSource.Real,
};

export function resolveAtisSource(provider: WeatherSource | null | undefined): AtisSource {
  return (provider && ATIS_SOURCE_OF_PROVIDER[provider]) ?? DEFAULT_ATIS_SOURCE;
}

export function atisSourceProvider(source: AtisSource): WeatherSource {
  return source === AtisSource.Real ? WeatherSource.FaaDatis : WeatherSource.SayIntentions;
}
