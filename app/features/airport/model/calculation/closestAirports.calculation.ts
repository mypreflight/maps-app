import type { AirportMarker } from "~/features/airport/model/airport.model";
import { isFlagship, plain } from "~/features/airport/model/calculation/airportSearch.calculation";

/** An airport close to what was typed. `letter` is where its code differs, or null when its name was the one compared. */
export type ClosestAirport = {
  airport: AirportMarker;
  code: string;
  letter: number | null;
};

type Ranked = ClosestAirport & {
  distance: number;
};

const SHOWN = 5;
const CODE = /^[a-z]{3,4}$/;
const IATA_LENGTH = 3;
const SHORTEST_NAME = 4;
const LONG_NAME = 8;

/** Each row starts a little further right than the one above it, as on a keyboard. */
const KEY_ROWS = [
  { keys: "qwertyuiop", indent: 0 },
  { keys: "asdfghjkl", indent: 0.25 },
  { keys: "zxcvbnm", indent: 0.75 },
];

export function looksLikeCode(query: string): boolean {
  return CODE.test(plain(query.trim()));
}

function areNeighbours(a: string, b: string): boolean {
  const [first, second] = [a, b].map((key) => {
    const row = KEY_ROWS.findIndex(({ keys }) => keys.includes(key));
    return row === -1 ? null : { row, column: KEY_ROWS[row].keys.indexOf(key) + KEY_ROWS[row].indent };
  });
  if (first === null || second === null) return false;
  return Math.abs(first.row - second.row) <= 1 && Math.abs(first.column - second.column) <= 1;
}

/** How many letters are wrong, missing, extra or swapped with the next one, up to where the typing stopped. */
function typosIn(typed: string, name: string): number {
  let beforeLast: number[] = [];
  let last = Array.from({ length: name.length + 1 }, (_, column) => column);

  for (let row = 1; row <= typed.length; row++) {
    const current = [row];
    for (let column = 1; column <= name.length; column++) {
      const isSame = typed[row - 1] === name[column - 1];
      const isSwapped = typed[row - 1] === name[column - 2] && typed[row - 2] === name[column - 1];
      current.push(
        Math.min(
          last[column] + 1,
          current[column - 1] + 1,
          last[column - 1] + (isSame ? 0 : 1),
          isSwapped ? beforeLast[column - 2] + 1 : Number.POSITIVE_INFINITY,
        ),
      );
    }
    beforeLast = last;
    last = current;
  }

  return Math.min(...last);
}

function byCode(airports: AirportMarker[], typed: string): Ranked[] {
  return airports.flatMap((airport) => {
    const code = typed.length === IATA_LENGTH ? airport.iataCode : airport.icaoCode;
    const letters = plain(code);
    const wrong = [...typed].flatMap((key, letter) => (key === letters[letter] ? [] : [letter]));
    if (letters.length !== typed.length || wrong.length !== 1) return [];
    const [letter] = wrong;
    return [{ airport, code, letter, distance: areNeighbours(typed[letter], letters[letter]) ? 0 : 1 }];
  });
}

function byName(airports: AirportMarker[], typed: string): Ranked[] {
  if (typed.length < SHORTEST_NAME) return [];
  const allowed = typed.length < LONG_NAME ? 1 : 2;

  return airports.flatMap((airport) => {
    const names = [airport.city.name, airport.name, airport.country.name].map(plain);
    const starts = names.flatMap((name) => [name, ...name.split(/[^a-z]+/)]).filter((start) => start[0] === typed[0]);
    const distance = Math.min(...starts.map((start) => typosIn(typed, start)));
    return distance <= allowed ? [{ airport, code: airport.icaoCode, letter: null, distance }] : [];
  });
}

/**
 * What someone probably meant when a search finds nothing. A code one letter off comes first, a key next to the typed
 * one before the rest, and then the names spelled almost the same. Flagship airports lead among equals.
 */
export function closestAirports(airports: AirportMarker[], query: string): ClosestAirport[] {
  const typed = plain(query.trim());
  const codes = CODE.test(typed) ? byCode(airports, typed) : [];
  const ranked = codes.length > 0 ? codes : byName(airports, typed);

  return ranked
    .toSorted(
      (a, b) =>
        a.distance - b.distance ||
        Number(isFlagship(b.airport)) - Number(isFlagship(a.airport)) ||
        a.airport.city.name.localeCompare(b.airport.city.name, "en") ||
        a.airport.icaoCode.localeCompare(b.airport.icaoCode, "en"),
    )
    .slice(0, SHOWN)
    .map(({ airport, code, letter }) => ({ airport, code, letter }));
}
