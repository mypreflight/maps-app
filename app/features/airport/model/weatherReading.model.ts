import type { FlightCategory } from "~/features/airport/model/metar.model";

export enum ReadingKind {
  Wind = "wind",
  Visibility = "visibility",
  Clouds = "clouds",
  Weather = "weather",
  Temperature = "temperature",
  Altimeter = "altimeter",
}

export type WeatherReading = {
  kind: ReadingKind;
  value: string;
  unit: string | null;
  caption: string;
  direction: number | null;
};

export enum TafRow {
  Prevailing = "prevailing",
  Temporary = "temporary",
  Probable = "probable",
}

export type TafSegment = {
  row: TafRow;
  probability: number | null;
  from: Date;
  until: Date;
  category: FlightCategory | null;
  thunderstorm: boolean;
};

export type TafTimeline = {
  from: Date;
  until: Date;
  ticks: Date[];
  segments: TafSegment[];
};

export type TafChangeLine = {
  heading: string;
  summary: string;
};
