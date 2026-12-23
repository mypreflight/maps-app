import type { Runway } from "~/features/runway/model/runway.model";

export type RunwayPair = {
  key: string;
  ends: Runway[];
};

export type RunwayLine = {
  key: string;
  positions: [number, number][];
  ends: Runway[];
};

export type RunwayRibbon = {
  key: string;
  polygon: [number, number][];
  centerline: [[number, number], [number, number]];
  width: number;
  ends: Runway[];
};
