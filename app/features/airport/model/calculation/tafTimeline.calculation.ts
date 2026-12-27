import { flightCategory, overlayConditions } from "~/features/airport/model/calculation/flightCategory.calculation";
import {
  type DecodedTaf,
  type TafChange,
  TafChangeKind,
  type WeatherConditions,
} from "~/features/airport/model/metar.model";
import { TafRow, type TafSegment, type TafTimeline } from "~/features/airport/model/weatherReading.model";
import { HOUR_MS } from "~/shared/lib/time";

const TICK_HOURS = 6;

type PrevailingStep = {
  from: Date;
  conditions: WeatherConditions;
};

function hasThunderstorm(conditions: WeatherConditions): boolean {
  return conditions.phenomena.some((phenomenon) => phenomenon.code.includes("TS"));
}

function isPrevailing(change: TafChange): boolean {
  return change.kind === TafChangeKind.From || change.kind === TafChangeKind.Becoming;
}

function prevailingSteps(taf: DecodedTaf): PrevailingStep[] {
  const steps: PrevailingStep[] = [{ from: taf.validFrom, conditions: taf.base }];

  for (const change of taf.changes.filter(isPrevailing)) {
    const previous = steps[steps.length - 1].conditions;
    const conditions =
      change.kind === TafChangeKind.From ? change.conditions : overlayConditions(previous, change.conditions);
    steps.push({ from: change.from, conditions });
  }

  return steps;
}

function prevailingAt(steps: PrevailingStep[], moment: Date): WeatherConditions {
  return steps.filter((step) => step.from.getTime() <= moment.getTime()).at(-1)?.conditions ?? steps[0].conditions;
}

function ticks(from: Date, until: Date): Date[] {
  const step = TICK_HOURS * HOUR_MS;
  const first = Math.ceil(from.getTime() / step) * step;
  const found: Date[] = [];

  for (let moment = first; moment <= until.getTime(); moment += step) {
    found.push(new Date(moment));
  }

  return found;
}

export function tafTimeline(taf: DecodedTaf): TafTimeline {
  const steps = prevailingSteps(taf);
  const prevailing: TafSegment[] = steps.map((step, index) => ({
    row: TafRow.Prevailing,
    probability: null,
    from: step.from,
    until: steps[index + 1]?.from ?? taf.validUntil,
    category: flightCategory(step.conditions),
    thunderstorm: hasThunderstorm(step.conditions),
  }));

  const passing: TafSegment[] = taf.changes
    .filter((change) => !isPrevailing(change))
    .map((change) => {
      const conditions = overlayConditions(prevailingAt(steps, change.from), change.conditions);

      return {
        row: change.probability === null ? TafRow.Temporary : TafRow.Probable,
        probability: change.probability,
        from: change.from,
        until: change.until,
        category: flightCategory(conditions),
        thunderstorm: hasThunderstorm(change.conditions),
      };
    });

  return {
    from: taf.validFrom,
    until: taf.validUntil,
    ticks: ticks(taf.validFrom, taf.validUntil),
    segments: [...prevailing, ...passing].filter((segment) => segment.until.getTime() > segment.from.getTime()),
  };
}

export function mergedPrevailing(segments: TafSegment[]): TafSegment[] {
  const merged: TafSegment[] = [];

  for (const segment of segments) {
    const last = merged.at(-1);
    const continues =
      last !== undefined &&
      segment.row === TafRow.Prevailing &&
      last.row === TafRow.Prevailing &&
      last.category === segment.category &&
      last.thunderstorm === segment.thunderstorm;

    if (continues) {
      merged[merged.length - 1] = { ...last, until: segment.until };
    } else {
      merged.push(segment);
    }
  }

  return merged;
}
