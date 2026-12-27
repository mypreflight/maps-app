import {
  ClosureExtent,
  ClosureFacility,
  type ClosureSource,
  type ReportedClosure,
} from "~/features/airport/model/closure.model";
import { closureName } from "~/features/airport/model/mapper/closureName.mapper";

/** One ATIS or NOTAM that says it, in its own words, and until when. */
export type ClosureStatement = {
  source: ClosureSource;
  text: string | null;
  validTo: string | null;
  isEndEstimated: boolean;
};

export type ClosureLine = {
  place: string;
  words: string;
  statements: ClosureStatement[];
};

type NamedClosure = {
  facility: ClosureFacility;
  name: string;
  words: string;
  statements: ClosureStatement[];
};

const RUNWAY_NAME = /^\d{2}[LCR]?$/;

const FACILITY_NAMES: Record<ClosureFacility, [one: string, many: string]> = {
  [ClosureFacility.Airport]: ["Airport", "Airport"],
  [ClosureFacility.Runway]: ["Runway", "Runways"],
  [ClosureFacility.Taxiway]: ["Taxiway", "Taxiways"],
  [ClosureFacility.Stand]: ["Stand", "Stands"],
  [ClosureFacility.Apron]: ["Apron", "Aprons"],
};

function placeName(name: string): string {
  const written = closureName(name);
  return RUNWAY_NAME.test(written) ? `runway ${written}` : written;
}

function stretchWords({ extent, from, to }: ReportedClosure): string | null {
  if (extent === ClosureExtent.Between && from !== null && to !== null) {
    return `between ${placeName(from)} and ${placeName(to)}`;
  }

  return extent === ClosureExtent.Whole ? null : "in part";
}

function trafficWords({ isLimited, maxWingspan }: ReportedClosure): string | null {
  if (maxWingspan !== null) {
    return `to wingspans over ${maxWingspan} m`;
  }

  return isLimited ? "to some traffic" : null;
}

export function closureWords(closure: ReportedClosure): string {
  const words = [closure.isCertain ? "Closed" : "May be closed", stretchWords(closure), trafficWords(closure)]
    .filter((part) => part !== null)
    .join(" ");

  return closure.schedule === null ? words : `${words}, ${closure.schedule}`;
}

function gathered<T>(items: T[], keyOf: (item: T) => string): T[][] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item]);
  }

  return [...groups.values()];
}

function statementsOf(lines: NamedClosure[]): ClosureStatement[] {
  return gathered(
    lines.flatMap(({ statements }) => statements),
    ({ source, text }) => [source.name, text].join("|"),
  ).map(([statement]) => statement);
}

function saidBy({ statements }: NamedClosure): string {
  return [...new Set(statements.map(({ source }) => source.name))].join(", ");
}

/** One line per closure: everyone who says the same of one place, then every place they say it of. */
export function closureLines(closures: ReportedClosure[]): ClosureLine[] {
  const named = closures.map(
    (closure): NamedClosure => ({
      facility: closure.facility,
      name: closureName(closure.name),
      words: closureWords(closure),
      statements: [
        {
          source: closure.source,
          text: closure.text,
          validTo: closure.validTo,
          isEndEstimated: closure.isEndEstimated,
        },
      ],
    }),
  );
  const places = gathered(named, ({ facility, name, words }) => [facility, name, words].join("|")).map((same) => ({
    ...same[0],
    statements: statementsOf(same),
  }));

  return gathered(places, (line) => [line.facility, line.words, saidBy(line)].join("|")).map((alike) => {
    const [{ facility, words }] = alike;
    const [one, many] = FACILITY_NAMES[facility];
    const names = alike.map(({ name }) => name).join(", ");
    return {
      place: facility === ClosureFacility.Airport ? one : `${alike.length === 1 ? one : many} ${names}`,
      words,
      statements: statementsOf(alike),
    };
  });
}
