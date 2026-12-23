import type { Point, Ring, RunwayThreshold } from "~/features/runway/model/runwayMarkings.model";
import { pointAtDistance } from "~/shared/lib/greatCircle";

const LENGTH_M = 9 * 1852;
const HALF_ANGLE_DEG = 3;
const NOTCH_SHARE = 0.35;
const LABEL_SHARES = [0.45, 0.75];

const MORSE: Record<string, string> = {
  A: ".-",
  B: "-...",
  C: "-.-.",
  D: "-..",
  E: ".",
  F: "..-.",
  G: "--.",
  H: "....",
  I: "..",
  J: ".---",
  K: "-.-",
  L: ".-..",
  M: "--",
  N: "-.",
  O: "---",
  P: ".--.",
  Q: "--.-",
  R: ".-.",
  S: "...",
  T: "-",
  U: "..-",
  V: "...-",
  W: ".--",
  X: "-..-",
  Y: "-.--",
  Z: "--..",
};

export type IlsFeather = {
  shaded: Ring;
  open: Ring;
  tip: Point;
  end: Point;
  labels: Point[];
  labelBearing: number;
};

export function ilsFeather({ position, outbound }: RunwayThreshold): IlsFeather {
  const reach = LENGTH_M * Math.tan((HALF_ANGLE_DEG * Math.PI) / 180);
  const far = pointAtDistance(position, outbound, LENGTH_M);
  const notch = pointAtDistance(position, outbound, LENGTH_M - reach * NOTCH_SHARE);
  return {
    shaded: [position, pointAtDistance(far, outbound - 90, reach), notch],
    open: [position, notch, pointAtDistance(far, outbound + 90, reach)],
    tip: position,
    end: far,
    labels: LABEL_SHARES.map((share) =>
      pointAtDistance(pointAtDistance(position, outbound, LENGTH_M * share), outbound - 90, reach * share),
    ),
    labelBearing: outbound - 90,
  };
}

export function morseCode(ident: string): string {
  return [...ident.toUpperCase()]
    .map((letter) => (MORSE[letter] ?? "").replaceAll(".", "·").replaceAll("-", "–"))
    .join("  ");
}
