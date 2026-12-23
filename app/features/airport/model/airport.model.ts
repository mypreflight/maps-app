import type { CityRef } from "~/features/city/model/city.model";
import type { CountryRef } from "~/features/country/model/country.model";
import type { Coordinates } from "~/shared/models/coordinates";

export enum DataQuality {
  Low = "low",
  High = "high",
  Flagship = "flagship",
}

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
  dataQuality: DataQuality;
};
