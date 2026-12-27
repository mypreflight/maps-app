import type { AtisClosure } from "~/features/airport/model/closure.model";
import type { CityRef } from "~/features/city/model/city.model";
import type { CountryRef } from "~/features/country/model/country.model";
import type { Coordinates } from "~/shared/models/coordinates";

/** What an airport is mostly used for. Operations decide, so it doesn't follow from the passengers alone. */
export enum AerodromeType {
  InternationalHub = "international_hub",
  Commercial = "commercial",
  Local = "local",
  Business = "business",
}

export type AnnualPassengers = {
  count: number;
  year: number;
  source: string;
};

export type Airport = {
  id: string;
  icaoCode: string;
  iataCode: string;
  city: CityRef;
  name: string;
  country: CountryRef;
  timezone: string;
  location: {
    longitude: number;
    latitude: number;
  };
  shape: Coordinates[] | null;
};

export type AirportMarker = Omit<Airport, "shape"> & {
  /** Null for an airport nobody has sorted yet, such as one just imported. An older API leaves both out. */
  aerodromeType?: AerodromeType | null;
  annualPassengers?: AnnualPassengers | null;
};

export enum WeatherSource {
  AviationWeatherGov = "aviation_weather_gov",
  SayIntentions = "say_intentions",
  Vatsim = "vatsim",
  FaaDatis = "faa_datis",
  AtisGuru = "atis_guru",
}

export const DEFAULT_WEATHER_SOURCE = WeatherSource.AviationWeatherGov;

export enum AtisSource {
  SayIntentions = "say_intentions",
  Real = "real",
}

export const DEFAULT_ATIS_SOURCE = AtisSource.SayIntentions;

export enum WeatherInformationType {
  Atis = "atis",
  AtisArrival = "atis_arrival",
  AtisDeparture = "atis_departure",
  Metar = "metar",
  Taf = "taf",
}

export type AirportWeatherReport = {
  id: string;
  source: WeatherSource;
  informationType: WeatherInformationType;
  content: string;
  lastFetched: string;
  publishedAt: string | null;
  arrivalRunways: string[];
  departureRunways: string[];
  closures: AtisClosure[];
  hasUnreadClosures: boolean;
};
