import type { LatLngTuple } from "leaflet";
import { hasRoomForName } from "~/features/airport-map/model/calculation/apronNamePlace.calculation";
import type { StandLine } from "~/features/airport-map/model/standLine.model";
import type { Gate } from "~/features/gate";
import type { ParkingPosition } from "~/features/parking-position";

export type ReservedName = StandName & {
  clearance: number;
};

export type StandName = {
  id: string;
  name: string;
  position: LatLngTuple;
  alternatives: LatLngTuple[];
};

const METERS_PER_DEGREE = 111_195;
const NAME_BEHIND_STOP_M = 28;
const SLIDE_STEP_M = 8;
const CLEAR_OF_TAXIWAY_M = 22;
const CHARACTER_WIDTH_PX = 7;
const APRON_CHARACTER_WIDTH_PX = 11.5;
const NAME_HEIGHT_PX = 13;
const NAME_GAP_PX = 3;
const GATE_PADDING_PX = 10;

function metersBetween(from: LatLngTuple, to: LatLngTuple): number {
  const shrink = Math.cos((from[0] * Math.PI) / 180);
  return Math.hypot((to[1] - from[1]) * shrink, to[0] - from[0]) * METERS_PER_DEGREE;
}

function lengthOf(path: LatLngTuple[]): number {
  return path.slice(1).reduce((sum, to, index) => sum + metersBetween(path[index], to), 0);
}

function pointAt(path: LatLngTuple[], meters: number): LatLngTuple {
  let remaining = meters;
  for (let index = 1; index < path.length; index++) {
    const [from, to] = [path[index - 1], path[index]];
    const length = metersBetween(from, to);
    if (length > 0 && length >= remaining) {
      const share = remaining / length;
      return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
    }
    remaining -= length;
  }
  return path[path.length - 1];
}

function positionsAlong({ path, parkingEnd }: StandLine): LatLngTuple[] {
  const inwards = path[path.length - 1] === parkingEnd ? [...path].reverse() : path;
  const length = lengthOf(inwards);
  const preferred = parkingEnd === null ? length / 2 : Math.min(NAME_BEHIND_STOP_M, length / 2);
  const last = length - CLEAR_OF_TAXIWAY_M;
  const first = parkingEnd === null ? CLEAR_OF_TAXIWAY_M : 0;
  const others = Array.from({ length: Math.ceil(length / SLIDE_STEP_M) * 2 }, (_, index) => {
    const offset = Math.ceil((index + 1) / 2) * SLIDE_STEP_M;
    return preferred + (index % 2 === 0 ? offset : -offset);
  }).filter((meters) => meters >= first && meters <= last);
  return [preferred, ...others].map((meters) => pointAt(inwards, meters));
}

export function standNames(stands: ParkingPosition[], lines: StandLine[]): StandName[] {
  return stands.flatMap(({ id, name, coordinates }) => {
    const own = lines.filter(({ ref }) => ref === name);
    const line =
      own.find(({ parkingEnd }) => parkingEnd !== null) ?? own.sort((a, b) => lengthOf(b.path) - lengthOf(a.path))[0];
    if (line !== undefined) {
      const [position, ...alternatives] = positionsAlong(line);
      return [{ id, name, position, alternatives }];
    }
    if (coordinates === null) return [];
    return [{ id, name, position: [coordinates.latitude, coordinates.longitude], alternatives: [] }];
  });
}

export function gateNames(gates: Gate[]): StandName[] {
  return gates.flatMap(({ id, name, coordinates }): StandName[] =>
    coordinates ? [{ id, name, position: [coordinates.latitude, coordinates.longitude], alternatives: [] }] : [],
  );
}

function hasRoomBeside(
  candidate: StandName,
  other: StandName,
  scale: number,
  paddingPx: number,
  otherCharacterPx = CHARACTER_WIDTH_PX,
): boolean {
  const [latitude, longitude] = candidate.position;
  const shrink = Math.cos((latitude * Math.PI) / 180);
  const across = (Math.abs(longitude - other.position[1]) * shrink * METERS_PER_DEGREE) / scale;
  const down = (Math.abs(latitude - other.position[0]) * METERS_PER_DEGREE) / scale;
  const width = (other.name.length * otherCharacterPx + candidate.name.length * CHARACTER_WIDTH_PX) / 2 + paddingPx;
  return across > width + NAME_GAP_PX || down > NAME_HEIGHT_PX + paddingPx + NAME_GAP_PX;
}

function mainStandsFirst(a: StandName, b: StandName): number {
  return (
    Number(/[A-Z]$/.test(a.name)) - Number(/[A-Z]$/.test(b.name)) ||
    a.name.localeCompare(b.name, "en", { numeric: true })
  );
}

function placedWithRoom(
  names: StandName[],
  reserved: StandName[],
  aprons: StandName[],
  scale: number,
  paddingPx: number,
): StandName[] {
  const placed: StandName[] = [];
  for (const name of [...names].sort(mainStandsFirst)) {
    const position = [name.position, ...name.alternatives].find((candidate) => {
      const moved = { ...name, position: candidate };
      return (
        reserved.every((plate) => hasRoomBeside(moved, plate, scale, GATE_PADDING_PX)) &&
        aprons.every((apron) => hasRoomBeside(moved, apron, scale, 0, APRON_CHARACTER_WIDTH_PX)) &&
        placed.every((other) => hasRoomBeside(moved, other, scale, paddingPx))
      );
    });
    if (position !== undefined) placed.push({ ...name, position });
  }
  return placed;
}

export function gatesWithRoom(gates: StandName[], scale: number): StandName[] {
  return placedWithRoom(gates, [], [], scale, GATE_PADDING_PX);
}

export function standsWithRoom(
  stands: StandName[],
  gates: StandName[],
  aprons: ReservedName[],
  terminals: StandName[],
  scale: number,
): StandName[] {
  const shownAprons = aprons.filter(({ clearance }) => hasRoomForName(clearance, scale));
  return placedWithRoom(stands, gatesWithRoom(gates, scale), [...shownAprons, ...terminals], scale, 0);
}
