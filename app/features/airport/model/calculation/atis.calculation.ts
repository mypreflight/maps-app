import {
  type AirportWeatherReport,
  AtisSource,
  WeatherInformationType,
  WeatherSource,
} from "~/features/airport/model/airport.model";
import type { AtisEnd, RunwayUse } from "~/features/airport/model/atis.model";
import { allAtisInformationTypes, allAtisSources } from "~/features/airport/model/calculation/airport.calculation";
import { HOUR_MS } from "~/shared/lib/time";

/** An ATIS is renewed about every hour, so an older one no longer says what is in use or closed. */
const CURRENT_FOR_MS = 6 * HOUR_MS;

const ATIS_TYPES_FOR: Record<AtisEnd, WeatherInformationType[]> = {
  departure: [WeatherInformationType.AtisDeparture, WeatherInformationType.Atis],
  arrival: [WeatherInformationType.AtisArrival, WeatherInformationType.Atis],
};

const PROVIDERS: Record<AtisSource, WeatherSource[]> = {
  [AtisSource.SayIntentions]: [WeatherSource.SayIntentions],
  [AtisSource.Real]: [WeatherSource.FaaDatis, WeatherSource.AtisGuru],
};

function providerReports(reports: AirportWeatherReport[], provider: WeatherSource, end: AtisEnd | null) {
  const fromProvider = reports.filter((report) => report.source === provider);
  const types = end === null ? allAtisInformationTypes() : ATIS_TYPES_FOR[end];
  const found = types.flatMap((type) => fromProvider.filter((report) => report.informationType === type));

  return end === null ? found : found.slice(0, 1);
}

function issuedAt(report: AirportWeatherReport): number {
  return new Date(report.publishedAt ?? report.lastFetched).getTime();
}

export function isCurrentAtis(report: AirportWeatherReport, now: Date): boolean {
  return now.getTime() - issuedAt(report) < CURRENT_FOR_MS;
}

export function atisAgeHours(report: AirportWeatherReport, now: Date): number {
  return Math.floor((now.getTime() - issuedAt(report)) / HOUR_MS);
}

function newestIssue(reports: AirportWeatherReport[]): number {
  return Math.max(...reports.map(issuedAt));
}

export function atisReports(
  reports: AirportWeatherReport[],
  source: AtisSource,
  end: AtisEnd | null,
): AirportWeatherReport[] {
  const candidates = PROVIDERS[source]
    .map((provider) => providerReports(reports, provider, end))
    .filter((found) => found.length > 0);

  return candidates.sort((left, right) => newestIssue(right) - newestIssue(left))[0] ?? [];
}

export function atisSources(reports: AirportWeatherReport[], end: AtisEnd | null): AtisSource[] {
  return allAtisSources().filter((source) => atisReports(reports, source, end).length > 0);
}

export function preferredAtisSource(available: AtisSource[], preferred: AtisSource): AtisSource | null {
  return available.includes(preferred) ? preferred : (available[0] ?? null);
}

export function runwayUse(report: AirportWeatherReport | null, runwayId: string): RunwayUse {
  return {
    arrival: report?.arrivalRunways.includes(runwayId) ?? false,
    departure: report?.departureRunways.includes(runwayId) ?? false,
  };
}

export function runwaysInUse(report: AirportWeatherReport, end: AtisEnd): string[] {
  return end === "departure" ? report.departureRunways : report.arrivalRunways;
}
