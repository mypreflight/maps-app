import type { AirportMarker } from "~/features/airport/model/airport.model";
import { isFlagship } from "~/features/airport/model/calculation/airportSearch.calculation";

export type PlacedAirport = {
  airport: AirportMarker;
  x: number;
  y: number;
};

type Box = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

const DOT_RADIUS = 6;
const LABEL_GAP = 9;
const LINE_HEIGHT = 16;
const CODE_WIDTH = 36;
const NAME_LETTER_WIDTH = 6.5;

function dotBox({ x, y }: PlacedAirport): Box {
  return { left: x - DOT_RADIUS, right: x + DOT_RADIUS, top: y - DOT_RADIUS, bottom: y + DOT_RADIUS };
}

function labelBox({ airport, x, y }: PlacedAirport, showsNames: boolean): Box {
  const width = showsNames ? Math.max(CODE_WIDTH, airport.name.length * NAME_LETTER_WIDTH) : CODE_WIDTH;
  const top = y + LABEL_GAP;
  return { left: x - width / 2, right: x + width / 2, top, bottom: top + LINE_HEIGHT * (showsNames ? 2 : 1) };
}

function overlap(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/** The airports whose label runs into no other dot or label. Flagship airports take their room first. */
export function airportsWithLabel(placed: PlacedAirport[], showsNames: boolean): Set<string> {
  const dots = placed.map((point) => ({ point, box: dotBox(point) }));
  const byImportance = placed.toSorted(
    (a, b) =>
      Number(isFlagship(b.airport)) - Number(isFlagship(a.airport)) ||
      a.airport.icaoCode.localeCompare(b.airport.icaoCode),
  );
  const taken: Box[] = [];
  const labelled = new Set<string>();

  for (const point of byImportance) {
    const box = labelBox(point, showsNames);
    const isBlocked =
      taken.some((other) => overlap(box, other)) || dots.some((dot) => dot.point !== point && overlap(box, dot.box));
    if (isBlocked) continue;
    taken.push(box);
    labelled.add(point.airport.id);
  }
  return labelled;
}
