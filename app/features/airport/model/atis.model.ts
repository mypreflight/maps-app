export type AtisEnd = "departure" | "arrival";

export type RunwayUse = {
  arrival: boolean;
  departure: boolean;
};

export type RunwaysInUse = {
  arrival: string[];
  departure: string[];
};

export type RunwayAtisState = "reported" | "missing" | "not-read";
