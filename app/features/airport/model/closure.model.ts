export enum ClosureFacility {
  Airport = "airport",
  Runway = "runway",
  Taxiway = "taxiway",
  Stand = "stand",
  Apron = "apron",
}

export enum ClosureExtent {
  Whole = "whole",
  Between = "between",
  Part = "part",
}

export type GroundClosure = {
  facility: ClosureFacility;
  name: string;
  extent: ClosureExtent;
  from: string | null;
  to: string | null;
  isLimited: boolean;
  maxWingspan: number | null;
};

/** What an ATIS closes, with its own words for it; null when no single sentence says so. */
export type AtisClosure = GroundClosure & {
  text: string | null;
};

export type NotamClosure = GroundClosure & {
  notamId: string;
  text: string;
  isClosed: boolean | null;
  validFrom: string;
  validTo: string | null;
  isEndEstimated: boolean;
  schedule: string | null;
};

export type AirportClosures = {
  at: string;
  checkedAt: string | null;
  closures: NotamClosure[];
  unreadNotamIds: string[];
};

export enum ClosureSourceKind {
  Atis = "atis",
  Notam = "notam",
}

/** Who closes something: the ATIS by its report's id, a NOTAM by its number. */
export type ClosureSource = {
  kind: ClosureSourceKind;
  id: string;
  /** "ATIS K" or "NOTAM A5501/26". */
  name: string;
};

/** A closure in force, with who says so and in which words. */
export type ReportedClosure = GroundClosure & {
  source: ClosureSource;
  text: string | null;
  /** When a NOTAM's closure ends; null when no end is stated, and for an ATIS. */
  validTo: string | null;
  isEndEstimated: boolean;
  isCertain: boolean;
  schedule: string | null;
};

export type ReportedClosures = {
  closures: ReportedClosure[];
  /** Who closes something nobody could read. */
  unread: ClosureSource[];
  /** Whether the NOTAMs could not be read at all, so only the ATIS speaks. */
  isMissingNotams: boolean;
};
