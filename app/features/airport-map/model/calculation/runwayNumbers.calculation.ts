import type { Point } from "~/features/runway/model/runwayMarkings.model";
import { pointAtDistance } from "~/shared/lib/greatCircle";

export const NUMBER_HEIGHT_M = 27;
export const NUMBER_STROKE_M = 4.2;

const FULL_SIZE_RUNWAY_M = 45;
const NUMBER_WIDTH_M = 12;
const NUMBER_SPACING_M = 4.5;
const LETTER_GAP_M = 8;
const NUMBER_START_M = 48;
const CLEAR_OF_CENTERLINE_M = 12;
const CURVE_STEPS = 6;

const W = NUMBER_WIDTH_M - NUMBER_STROKE_M;
const H = NUMBER_HEIGHT_M - NUMBER_STROKE_M;
const R = W / 2;
const MIDDLE = H * 0.52;

type Spot = [number, number];

function arc([x, y]: Spot, from: number, to: number): Spot[] {
  return Array.from({ length: CURVE_STEPS + 1 }, (_, index) => {
    const angle = ((from + ((to - from) * index) / CURVE_STEPS) * Math.PI) / 180;
    return [x + Math.cos(angle) * R, y + Math.sin(angle) * R];
  });
}

const TOP_LOOP: Spot = [R, H - R];
const LOWER_LOOP_TOP: Spot = [R, MIDDLE - R];
const BOTTOM_LOOP: Spot = [R, R];

const SIX: Spot[] = [
  ...arc(TOP_LOOP, 20, 180),
  ...arc(BOTTOM_LOOP, 180, 360),
  ...arc(LOWER_LOOP_TOP, 0, 90),
  [0, MIDDLE - R * 0.8],
];

const GLYPHS: Record<string, Spot[][]> = {
  "0": [[...arc(TOP_LOOP, 0, 180), ...arc(BOTTOM_LOOP, 180, 360), [W, H - R]]],
  "1": [
    [
      [R * 0.1, H - 4.5],
      [R * 1.2, H - 0.6],
      [R * 1.2, -NUMBER_STROKE_M / 2],
    ],
  ],
  "2": [[...arc(TOP_LOOP, 170, 0), [W, H * 0.62], [0, H * 0.14], [0, 0], [W + NUMBER_STROKE_M / 2, 0]]],
  "3": [
    [...arc(TOP_LOOP, 170, 0), [W, MIDDLE + R * 0.7], [W * 0.75, MIDDLE], [R * 0.7, MIDDLE]],
    [[W * 0.75, MIDDLE], [W, MIDDLE - R * 0.7], ...arc(BOTTOM_LOOP, 0, -170)],
  ],
  "4": [
    [
      [W * 0.75, -NUMBER_STROKE_M / 2],
      [W * 0.75, H],
      [0, H * 0.3],
      [W + NUMBER_STROKE_M / 2, H * 0.3],
    ],
  ],
  "5": [
    [
      [W + NUMBER_STROKE_M / 2, H],
      [0, H],
      [0, MIDDLE - 0.6],
      ...arc([R, MIDDLE - R + 0.9], 125, 0),
      ...arc(BOTTOM_LOOP, 0, -170),
    ],
  ],
  "6": [SIX],
  "7": [
    [
      [-NUMBER_STROKE_M / 2, H],
      [W, H],
      [W * 0.3, -NUMBER_STROKE_M / 2],
    ],
  ],
  "8": [
    [...arc(TOP_LOOP, 0, 180), ...arc([R, MIDDLE + R], 180, 360), [W, H - R]],
    [...arc(LOWER_LOOP_TOP, 0, 180), ...arc(BOTTOM_LOOP, 180, 360), [W, MIDDLE - R]],
  ],
  "9": [SIX.map(([x, y]): Spot => [W - x, H - y])],
  L: [
    [
      [0, H + NUMBER_STROKE_M / 2],
      [0, 0],
      [W + NUMBER_STROKE_M / 2, 0],
    ],
  ],
  C: [[...arc(TOP_LOOP, 10, 180), ...arc(BOTTOM_LOOP, 180, 350)]],
  R: [
    [[0, -NUMBER_STROKE_M / 2], [0, H], [R, H], ...arc(TOP_LOOP, 90, 0), ...arc([R, MIDDLE + R], 0, -90), [0, MIDDLE]],
    [
      [R, MIDDLE],
      [W, -NUMBER_STROKE_M / 2],
    ],
  ],
};

type Line = { text: string; along: number };

function linesOf(designator: string): Line[] {
  const number = designator.replace(/\D/g, "");
  const letter = designator.replace(/\d/g, "");
  if (letter === "") return [{ text: number, along: NUMBER_START_M }];
  return [
    { text: letter, along: NUMBER_START_M },
    { text: number, along: NUMBER_START_M + NUMBER_HEIGHT_M + LETTER_GAP_M },
  ];
}

export function numberSize(runwayWidth: number): number {
  return Math.min(1, runwayWidth / FULL_SIZE_RUNWAY_M);
}

export function centerlineStartAfterNumber(designator: string, size: number): number {
  const last = Math.max(...linesOf(designator).map(({ along }) => along));
  return NUMBER_START_M + (last - NUMBER_START_M + NUMBER_HEIGHT_M) * size + CLEAR_OF_CENTERLINE_M;
}

export function runwayNumberStrokes(threshold: Point, inbound: number, designator: string, size: number): Point[][] {
  return linesOf(designator).flatMap(({ text, along }) => {
    const characters = [...text];
    const width = characters.length * NUMBER_WIDTH_M + (characters.length - 1) * NUMBER_SPACING_M;
    return characters.flatMap((character, index) => {
      const left = -width / 2 + index * (NUMBER_WIDTH_M + NUMBER_SPACING_M) + NUMBER_STROKE_M / 2;
      return (GLYPHS[character] ?? []).map((stroke) =>
        stroke.map(([x, y]) =>
          pointAtDistance(
            pointAtDistance(
              threshold,
              inbound,
              NUMBER_START_M + (along - NUMBER_START_M + NUMBER_STROKE_M / 2 + y) * size,
            ),
            inbound + 90,
            (left + x) * size,
          ),
        ),
      );
    });
  });
}
