import type { AirportMarker } from "~/features/airport/model/airport.model";

export function airportPlace({ city, country }: Pick<AirportMarker, "city" | "country">): string {
  return `${city.name}, ${country.name}`;
}

export function countAirports(count: number): string {
  return count === 1 ? "1 airport" : `${count} airports`;
}
