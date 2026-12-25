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
const CELL_SIZE = 128;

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

/** Boxes by the squares they touch, so that each is compared with its neighbours and not with every airport there is. */
class BoxGrid {
  private readonly cells = new Map<string, Box[]>();

  add(box: Box) {
    for (const key of this.keysOf(box)) {
      const cell = this.cells.get(key);
      if (cell === undefined) this.cells.set(key, [box]);
      else cell.push(box);
    }
  }

  touches(box: Box, except: Box): boolean {
    return this.keysOf(box).some((key) =>
      (this.cells.get(key) ?? []).some((other) => other !== except && overlap(box, other)),
    );
  }

  private keysOf({ left, right, top, bottom }: Box): string[] {
    const keys: string[] = [];
    for (let column = Math.floor(left / CELL_SIZE); column <= Math.floor(right / CELL_SIZE); column++) {
      for (let row = Math.floor(top / CELL_SIZE); row <= Math.floor(bottom / CELL_SIZE); row++) {
        keys.push(`${column},${row}`);
      }
    }
    return keys;
  }
}

function byImportance({ airport: a }: PlacedAirport, { airport: b }: PlacedAirport): number {
  return Number(isFlagship(b)) - Number(isFlagship(a)) || (a.icaoCode < b.icaoCode ? -1 : 1);
}

/** The airports whose label runs into no other dot or label. Flagship airports take their room first. */
export function airportsWithLabel(placed: PlacedAirport[], showsNames: boolean): Set<string> {
  const taken = new BoxGrid();
  const points = placed.toSorted(byImportance).map((point) => ({ point, dot: dotBox(point) }));
  for (const { dot } of points) taken.add(dot);
  const labelled = new Set<string>();

  for (const { point, dot } of points) {
    const box = labelBox(point, showsNames);
    if (taken.touches(box, dot)) continue;
    taken.add(box);
    labelled.add(point.airport.id);
  }
  return labelled;
}
