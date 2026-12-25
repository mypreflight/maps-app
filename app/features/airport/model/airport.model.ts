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
