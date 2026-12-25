import type { AirportMarker } from "~/features/airport/model/airport.model";
import { airportIcon, bySignificance } from "~/features/airport/model/calculation/airportSignificance.calculation";

export type PlacedAirport = {
  airport: AirportMarker;
  x: number;
  y: number;
};

/** Where a label stands beside its icon, in the order the places are tried. */
const LABEL_SIDES = ["below", "above", "right", "left"] as const;

export type LabelSide = (typeof LABEL_SIDES)[number];

type Box = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

/** The sizes of `.airport-marker-label` in `airport-markers.css`. */
const LINE_HEIGHT = 13;
const CODE_WIDTH = 30;
const NAME_LETTER_WIDTH = 5.8;
const GAP_ABOVE_AND_BELOW = 1;
const GAP_BESIDE = 3;
const CELL_SIZE = 128;

function iconBox({ airport, x, y }: PlacedAirport): Box {
  const radius = airportIcon(airport).near / 2;
  return { left: x - radius, right: x + radius, top: y - radius, bottom: y + radius };
}

function labelBox({ airport, x, y }: PlacedAirport, icon: Box, side: LabelSide, showsNames: boolean): Box {
  const width = showsNames ? Math.max(CODE_WIDTH, airport.name.length * NAME_LETTER_WIDTH) : CODE_WIDTH;
  const height = LINE_HEIGHT * (showsNames ? 2 : 1);
  const left = {
    below: x - width / 2,
    above: x - width / 2,
    right: icon.right + GAP_BESIDE,
    left: icon.left - GAP_BESIDE - width,
  };
  const top = {
    below: icon.bottom + GAP_ABOVE_AND_BELOW,
    above: icon.top - GAP_ABOVE_AND_BELOW - height,
    right: y - height / 2,
    left: y - height / 2,
  };
  return { left: left[side], right: left[side] + width, top: top[side], bottom: top[side] + height };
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

/**
 * The airports whose label finds a place that covers no other icon or label, and the side of the icon it stands on. The
 * most significant airports take their room first.
 */
export function placeLabels(placed: PlacedAirport[], showsNames: boolean): Map<string, LabelSide> {
  const taken = new BoxGrid();
  const points = placed
    .toSorted((a, b) => bySignificance(a.airport, b.airport))
    .map((point) => ({ point, icon: iconBox(point) }));
  for (const { icon } of points) taken.add(icon);
  const sides = new Map<string, LabelSide>();

  for (const { point, icon } of points) {
    const side = LABEL_SIDES.find((each) => !taken.touches(labelBox(point, icon, each, showsNames), icon));
    if (side === undefined) continue;
    taken.add(labelBox(point, icon, side, showsNames));
    sides.set(point.airport.id, side);
  }
  return sides;
}
