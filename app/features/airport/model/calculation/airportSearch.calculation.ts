import type { AerodromeType, AirportMarker } from "~/features/airport/model/airport.model";
import { AERODROME_TYPES, bySignificance } from "~/features/airport/model/calculation/airportSignificance.calculation";

const MARKS = /\p{Diacritic}/gu;

/** Letters that hold no separate mark, so they need a spelling of their own. */
const PLAIN_LETTERS: Record<string, string> = { ł: "l", ø: "o", đ: "d", ı: "i", ß: "ss", æ: "ae", œ: "oe" };
const LETTERS_WITHOUT_MARKS = /[łøđıßæœ]/g;

export type AirportGroup = {
  /** Null for the airports nobody has sorted yet. */
  type: AerodromeType | null;
  airports: AirportMarker[];
};

/** Small letters without marks, the way a search compares names. */
export function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(MARKS, "")
    .toLowerCase()
    .replace(LETTERS_WITHOUT_MARKS, (letter) => PLAIN_LETTERS[letter]);
}

function answersToCode({ icaoCode, iataCode }: AirportMarker, code: string): boolean {
  return plain(icaoCode) === code || plain(iataCode) === code;
}

export function searchAirports(airports: AirportMarker[], query: string): AirportMarker[] {
  const wanted = plain(query.trim());
  if (wanted === "") return airports;

  return airports.filter(({ icaoCode, iataCode, name, city, country }) =>
    [icaoCode, iataCode, name, city.name, country.name].some((text) => plain(text).includes(wanted)),
  );
}

export function findByCode(airports: AirportMarker[], code: string): AirportMarker | null {
  const wanted = plain(code.trim());
  return airports.find((airport) => answersToCode(airport, wanted)) ?? null;
}

/** The airport Enter opens: the one with that code, otherwise the only one found. */
export function bestMatch(found: AirportMarker[], query: string): AirportMarker | null {
  return findByCode(found, query) ?? (found.length === 1 ? found[0] : null);
}

/** The most significant kind of airport first, and the busiest first in each. A kind with no airport is left out. */
export function groupByType(airports: AirportMarker[]): AirportGroup[] {
  const sorted = airports.toSorted(bySignificance);
  return [...AERODROME_TYPES, null]
    .map((type) => ({ type, airports: sorted.filter(({ aerodromeType }) => (aerodromeType ?? null) === type) }))
    .filter((group) => group.airports.length > 0);
}
