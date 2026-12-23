import type { LatLngTuple } from "leaflet";
import { placeApronName } from "~/features/airport-map/model/calculation/apronNamePlace.calculation";
import type { StandName } from "~/features/airport-map/model/calculation/standNames.calculation";
import type { Terminal } from "~/features/terminal";

const METERS_PER_DEGREE = 111_195;
const GRID_STEPS = 18;
const CHARACTER_WIDTH_PX = 7;
const GATE_CHARACTER_WIDTH_PX = 9;
const GATE_PADDING_PX = 10;
const NAME_HEIGHT_PX = 15;
const GAP_PX = 3;

export type TerminalName = {
  id: string;
  name: string;
  area: number;
  positions: LatLngTuple[];
};

export type PlacedTerminalName = {
  id: string;
  name: string;
  position: LatLngTuple;
};

function areaOf(path: LatLngTuple[]): number {
  const [latitude, longitude] = path[0];
  return Math.abs(
    path.reduce((sum, from, index) => {
      const to = path[(index + 1) % path.length];
      return sum + (from[1] - longitude) * (to[0] - latitude) - (to[1] - longitude) * (from[0] - latitude);
    }, 0),
  );
}

function contains(path: LatLngTuple[], [latitude, longitude]: LatLngTuple): boolean {
  let inside = false;
  for (let index = 0, previous = path.length - 1; index < path.length; previous = index++) {
    const [y1, x1] = path[index];
    const [y2, x2] = path[previous];
    if (y1 > latitude !== y2 > latitude && longitude < ((x2 - x1) * (latitude - y1)) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

function positionsOn(name: string, path: LatLngTuple[]): LatLngTuple[] {
  const best = placeApronName(name, path, [], []).position;
  const [latitudes, longitudes] = [path.map(([latitude]) => latitude), path.map(([, longitude]) => longitude)];
  const [south, north] = [Math.min(...latitudes), Math.max(...latitudes)];
  const [west, east] = [Math.min(...longitudes), Math.max(...longitudes)];
  const narrowing = Math.cos((best[0] * Math.PI) / 180);
  const distance = ([latitude, longitude]: LatLngTuple) =>
    Math.hypot(latitude - best[0], (longitude - best[1]) * narrowing);
  const others = Array.from(
    { length: GRID_STEPS * GRID_STEPS },
    (_, index): LatLngTuple => [
      south + ((north - south) * (Math.floor(index / GRID_STEPS) + 0.5)) / GRID_STEPS,
      west + ((east - west) * ((index % GRID_STEPS) + 0.5)) / GRID_STEPS,
    ],
  ).filter((position) => contains(path, position));
  return [best, ...others.sort((a, b) => distance(a) - distance(b))];
}

export function terminalNames(terminals: Terminal[]): TerminalName[] {
  const seen = new Set<string>();
  return [...terminals]
    .sort((a, b) => a.fullName.length - b.fullName.length)
    .flatMap(({ id, fullName, shape }) => {
      if (!shape || shape.length < 3 || fullName === "") return [];
      const outline = JSON.stringify(shape);
      if (seen.has(outline) || seen.has(fullName)) return [];
      seen.add(outline).add(fullName);
      const path = shape.map(({ latitude, longitude }): LatLngTuple => [latitude, longitude]);
      return [{ id, name: fullName, area: areaOf(path), positions: positionsOn(fullName, path) }];
    })
    .sort((a, b) => b.area - a.area);
}

function isClear(from: LatLngTuple, to: LatLngTuple, scale: number, width: number, height: number): boolean {
  const narrowing = Math.cos((from[0] * Math.PI) / 180);
  const across = (Math.abs(from[1] - to[1]) * narrowing * METERS_PER_DEGREE) / scale;
  const down = (Math.abs(from[0] - to[0]) * METERS_PER_DEGREE) / scale;
  return across > width + GAP_PX || down > height + GAP_PX;
}

export function terminalNamesWithRoom(
  names: TerminalName[],
  gates: StandName[],
  stands: StandName[],
  scale: number,
): PlacedTerminalName[] {
  const placed: PlacedTerminalName[] = [];
  for (const { id, name, positions } of names) {
    const width = name.length * CHARACTER_WIDTH_PX;
    const candidates = positions.filter(
      (candidate) =>
        placed.every((other) =>
          isClear(
            candidate,
            other.position,
            scale,
            (width + other.name.length * CHARACTER_WIDTH_PX) / 2,
            NAME_HEIGHT_PX,
          ),
        ) &&
        gates.every((gate) =>
          isClear(
            candidate,
            gate.position,
            scale,
            (width + gate.name.length * GATE_CHARACTER_WIDTH_PX + GATE_PADDING_PX) / 2,
            NAME_HEIGHT_PX + 1,
          ),
        ),
    );
    const position =
      candidates.find((candidate) =>
        stands.every((stand) =>
          isClear(
            candidate,
            stand.position,
            scale,
            (width + stand.name.length * CHARACTER_WIDTH_PX) / 2,
            NAME_HEIGHT_PX,
          ),
        ),
      ) ?? candidates[0];
    if (position !== undefined) placed.push({ id, name, position });
  }
  return placed;
}
