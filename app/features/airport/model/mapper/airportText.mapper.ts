import { AerodromeType, type AirportMarker, type AnnualPassengers } from "~/features/airport/model/airport.model";

const TYPE_NAMES: Record<AerodromeType, string> = {
  [AerodromeType.InternationalHub]: "International hub",
  [AerodromeType.Commercial]: "Commercial airport",
  [AerodromeType.Local]: "Local airport",
  [AerodromeType.Business]: "Business jet airport",
};
const MILLION = 1_000_000;
const rounded = new Intl.NumberFormat("en-GB", { maximumSignificantDigits: 3 });

export function airportPlace({ city, country }: Pick<AirportMarker, "city" | "country">): string {
  return `${city.name}, ${country.name}`;
}

export function countAirports(count: number): string {
  return count === 1 ? "1 airport" : `${count} airports`;
}

export function airportTypeName(type: AerodromeType): string {
  return TYPE_NAMES[type];
}

/** Rounded, because the sources count in different ways: some count boardings only, which are doubled. */
export function passengersInYear({ count, year }: Pick<AnnualPassengers, "count" | "year">): string {
  const passengers = Number(count.toPrecision(3));
  const amount = passengers < MILLION ? rounded.format(passengers) : `${rounded.format(passengers / MILLION)} million`;
  return `${amount} passengers in ${year}`;
}
