import {
  type Altimeter,
  CloudCover,
  type CloudLayer,
  type ConvectiveCloud,
  type DecodedMetar,
  type DecodedTaf,
  type MetarTrend,
  type Phenomenon,
  type ReportedVisibility,
  type ReportedWind,
  type TafChange,
  TafChangeKind,
  TrendKind,
  type WeatherConditions,
} from "~/features/airport/model/metar.model";
import { DAY_MS, HOUR_MS, MINUTE_MS } from "~/shared/lib/time";

const METRES_PER_STATUTE_MILE = 1609.344;
const HPA_PER_INHG = 33.8639;

const TO_KNOTS: Record<string, number> = {
  KT: 1,
  MPS: 1.943844,
  KMH: 0.539957,
};

const WIND = /^(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?(KT|MPS|KMH)$/;
const WIND_VARIATION = /^(\d{3})V(\d{3})$/;
const METRIC_VISIBILITY = /^(\d{4})(?:N|NE|E|SE|S|SW|W|NW|NDV)?$/;
const STATUTE_VISIBILITY = /^([PM])?(\d+)?(?:(\d)\/(\d{1,2}))?SM$/;
const WHOLE_MILES = /^\d$/;
const CLOUD = /^(FEW|SCT|BKN|OVC)(\d{3}|\/{3})(CB|TCU|\/{3})?$/;
const VERTICAL_VISIBILITY = /^VV(\d{3}|\/{3})$/;
const SKY_CLEAR = /^(SKC|CLR|NSC|NCD)$/;
const TEMPERATURE = /^(M?\d{2})\/(M?\d{2})?$/;
const ALTIMETER = /^([AQ])(\d{4})$/;
const PHENOMENON =
  /^([-+]|VC)?((?:MI|PR|BC|DR|BL|SH|TS|FZ)?(?:DZ|RA|SN|SG|IC|PL|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PY|PO|SQ|FC|SS|DS)*)$/;
const DESCRIPTOR_ONLY = /^(TS|SH)$/;
const DAY_TIME = /^(\d{2})(\d{2})(\d{2})Z$/;
const VALIDITY = /^(\d{2})(\d{2})\/(\d{2})(\d{2})$/;
const FROM_GROUP = /^FM(\d{2})(\d{2})(\d{2})$/;
const PROBABILITY = /^PROB(\d{2})$/;
const METAR_END = new Set(["RMK", "NOSIG", "BECMG", "TEMPO"]);
const TREND_TIME = /^(FM|TL|AT)\d{4}$/;
const SKIPPED = new Set(["METAR", "SPECI", "TAF", "AMD", "COR", "AUTO", "CNL", "NIL"]);

function emptyConditions(): WeatherConditions {
  return {
    wind: null,
    calm: false,
    visibility: null,
    cavok: false,
    phenomena: [],
    noSignificantWeather: false,
    clouds: [],
    skyClear: false,
    unread: [],
  };
}

function toKnots(value: string, unit: string): number {
  return Math.round(Number(value) * TO_KNOTS[unit]);
}

function parseWind(token: string): ReportedWind | null {
  const match = token.match(WIND);

  if (!match) {
    return null;
  }

  return {
    direction: match[1] === "VRB" ? null : Number(match[1]),
    speed: toKnots(match[2], match[4]),
    gust: match[3] === undefined ? null : toKnots(match[3], match[4]),
    variableFrom: null,
    variableTo: null,
  };
}

function metricVisibility(metres: number): ReportedVisibility {
  return { metres, statuteMiles: null, orMore: metres >= 9999, lessThan: false };
}

function statuteVisibility(miles: number, qualifier: string | undefined): ReportedVisibility {
  return {
    metres: Math.round(miles * METRES_PER_STATUTE_MILE),
    statuteMiles: miles,
    orMore: qualifier === "P" || miles >= 10,
    lessThan: qualifier === "M",
  };
}

function parseStatuteMiles(token: string, wholeMiles: number): ReportedVisibility | null {
  const match = token.match(STATUTE_VISIBILITY);

  if (!match || (match[2] === undefined && match[3] === undefined)) {
    return null;
  }

  const whole = match[2] !== undefined ? Number(match[2]) : 0;
  const fraction = match[3] !== undefined ? Number(match[3]) / Number(match[4]) : 0;

  return statuteVisibility(wholeMiles + whole + fraction, match[1]);
}

function parseCloud(token: string): CloudLayer | null {
  const layer = token.match(CLOUD);

  if (layer) {
    return {
      cover: layer[1] as CloudCover,
      baseFeet: layer[2].startsWith("/") ? null : Number(layer[2]) * 100,
      convective: layer[3] === "CB" || layer[3] === "TCU" ? (layer[3] as ConvectiveCloud) : null,
    };
  }

  const vertical = token.match(VERTICAL_VISIBILITY);

  if (vertical) {
    return {
      cover: CloudCover.VerticalVisibility,
      baseFeet: vertical[1].startsWith("/") ? null : Number(vertical[1]) * 100,
      convective: null,
    };
  }

  return null;
}

function parsePhenomenon(token: string): Phenomenon | null {
  const match = token.match(PHENOMENON);

  if (!match || match[2] === "" || (match[2].length % 2 !== 0 && !DESCRIPTOR_ONLY.test(match[2]))) {
    return null;
  }

  return {
    code: match[2],
    intensity: match[1] === "-" ? "light" : match[1] === "+" ? "heavy" : "moderate",
    inVicinity: match[1] === "VC",
  };
}

function readConditionToken(conditions: WeatherConditions, tokens: string[], index: number): number {
  const token = tokens[index];
  const wind = parseWind(token);

  if (wind !== null) {
    conditions.wind = wind;
    conditions.calm = wind.speed === 0 && wind.gust === null;
    return index + 1;
  }

  const variation = token.match(WIND_VARIATION);

  if (variation && conditions.wind !== null) {
    conditions.wind = { ...conditions.wind, variableFrom: Number(variation[1]), variableTo: Number(variation[2]) };
    return index + 1;
  }

  if (token === "CAVOK") {
    conditions.cavok = true;
    conditions.visibility = metricVisibility(9999);
    return index + 1;
  }

  if (WHOLE_MILES.test(token) && index + 1 < tokens.length) {
    const combined = parseStatuteMiles(tokens[index + 1], Number(token));

    if (combined !== null) {
      conditions.visibility = combined;
      return index + 2;
    }
  }

  const statute = parseStatuteMiles(token, 0);

  if (statute !== null) {
    conditions.visibility = statute;
    return index + 1;
  }

  const metric = token.match(METRIC_VISIBILITY);

  if (metric && conditions.visibility === null) {
    conditions.visibility = metricVisibility(Number(metric[1]));
    return index + 1;
  }

  if (SKY_CLEAR.test(token)) {
    conditions.skyClear = true;
    return index + 1;
  }

  if (token === "NSW") {
    conditions.noSignificantWeather = true;
    return index + 1;
  }

  const cloud = parseCloud(token);

  if (cloud !== null) {
    conditions.clouds.push(cloud);
    return index + 1;
  }

  const phenomenon = parsePhenomenon(token);

  if (phenomenon !== null) {
    conditions.phenomena.push(phenomenon);
  } else {
    conditions.unread.push(token);
  }

  return index + 1;
}

function utcDate(reference: Date, day: number, hour: number, minute: number): Date {
  const candidate = Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth(), day, 0, 0) + hour * HOUR_MS;
  const shifted =
    candidate - reference.getTime() > 2 * DAY_MS
      ? Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth() - 1, day) + hour * HOUR_MS
      : reference.getTime() - candidate > 25 * DAY_MS
        ? Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth() + 1, day) + hour * HOUR_MS
        : candidate;

  return new Date(shifted + minute * MINUTE_MS);
}

function dayTime(token: string, reference: Date): Date | null {
  const match = token.match(DAY_TIME);

  return match ? utcDate(reference, Number(match[1]), Number(match[2]), Number(match[3])) : null;
}

function validity(token: string, reference: Date): [Date, Date] | null {
  const match = token.match(VALIDITY);

  if (!match) {
    return null;
  }

  const from = utcDate(reference, Number(match[1]), Number(match[2]), 0);
  const untilDay = utcDate(reference, Number(match[3]), 0, 0);
  const until = new Date(untilDay.getTime() + Number(match[4]) * HOUR_MS);

  return [from, until.getTime() <= from.getTime() ? new Date(until.getTime() + 30 * DAY_MS) : until];
}

function tokensOf(content: string): string[] {
  return content.toUpperCase().replace(/=/g, " ").trim().split(/\s+/).filter(Boolean);
}

function parseAltimeter(token: string): Altimeter | null {
  const match = token.match(ALTIMETER);

  if (!match) {
    return null;
  }

  if (match[1] === "A") {
    const inchesOfMercury = Number(match[2]) / 100;
    return { inchesOfMercury, hectopascals: Math.round(inchesOfMercury * HPA_PER_INHG), reportedIn: "inHg" };
  }

  const hectopascals = Number(match[2]);
  return { hectopascals, inchesOfMercury: Math.round((hectopascals / HPA_PER_INHG) * 100) / 100, reportedIn: "hPa" };
}

function temperatureValue(value: string): number {
  return value.startsWith("M") ? -Number(value.slice(1)) : Number(value);
}

function observationIndex(tokens: string[]): number {
  const found = tokens.findIndex((token) => DAY_TIME.test(token));

  return found === -1 ? tokens.findIndex((token) => !SKIPPED.has(token)) : found;
}

function isRunwayGroup(token: string): boolean {
  return token.startsWith("R") && token.includes("/");
}

export function decodeMetar(content: string, reference: Date): DecodedMetar {
  const tokens = tokensOf(content);
  const conditions = emptyConditions();
  const start = observationIndex(tokens);
  const observedAt = start === -1 ? null : dayTime(tokens[start], reference);
  let temperature: number | null = null;
  let dewPoint: number | null = null;
  let altimeter: Altimeter | null = null;
  let index = start + 1;

  while (index < tokens.length && !METAR_END.has(tokens[index])) {
    const token = tokens[index];
    const pressure = parseAltimeter(token);
    const temperatures = token.match(TEMPERATURE);

    if (SKIPPED.has(token)) {
      index += 1;
    } else if (isRunwayGroup(token)) {
      conditions.unread.push(token);
      index += 1;
    } else if (pressure !== null) {
      altimeter = altimeter ?? pressure;
      index += 1;
    } else if (temperatures) {
      temperature = temperatureValue(temperatures[1]);
      dewPoint = temperatures[2] === undefined ? null : temperatureValue(temperatures[2]);
      index += 1;
    } else {
      index = readConditionToken(conditions, tokens, index);
    }
  }

  return { ...conditions, observedAt, temperature, dewPoint, altimeter, trends: metarTrends(tokens, index) };
}

function metarTrends(tokens: string[], start: number): MetarTrend[] {
  const trends: MetarTrend[] = [];
  let index = start;

  while (index < tokens.length && tokens[index] !== "RMK") {
    const token = tokens[index];

    if (token === "NOSIG") {
      trends.push({ kind: TrendKind.NoSignificantChange, conditions: emptyConditions() });
      index += 1;
    } else if (token === "TEMPO" || token === "BECMG") {
      const conditions = emptyConditions();
      trends.push({ kind: token === "TEMPO" ? TrendKind.Temporary : TrendKind.Becoming, conditions });
      index += 1;

      while (index < tokens.length && !METAR_END.has(tokens[index])) {
        index = TREND_TIME.test(tokens[index]) ? index + 1 : readConditionToken(conditions, tokens, index);
      }
    } else {
      index += 1;
    }
  }

  return trends;
}

type TafGroupStart = {
  kind: TafChangeKind;
  probability: number | null;
  from: Date;
  until: Date;
  next: number;
};

function groupStart(tokens: string[], index: number, reference: Date, validUntil: Date): TafGroupStart | null {
  const token = tokens[index];
  const fromGroup = token.match(FROM_GROUP);

  if (fromGroup) {
    const from = utcDate(reference, Number(fromGroup[1]), Number(fromGroup[2]), Number(fromGroup[3]));
    return { kind: TafChangeKind.From, probability: null, from, until: validUntil, next: index + 1 };
  }

  const probability = token.match(PROBABILITY);

  if (!probability && token !== "BECMG" && token !== "TEMPO") {
    return null;
  }

  const periodIndex = probability && tokens[index + 1] === "TEMPO" ? index + 2 : index + 1;
  const period = periodIndex < tokens.length ? validity(tokens[periodIndex], reference) : null;

  if (period === null) {
    return null;
  }

  return {
    kind: changeKind(token, tokens[index + 1]),
    probability: probability ? Number(probability[1]) : null,
    from: period[0],
    until: period[1],
    next: periodIndex + 1,
  };
}

function changeKind(token: string, next: string | undefined): TafChangeKind {
  if (token === "BECMG") {
    return TafChangeKind.Becoming;
  }
  if (token === "TEMPO" || next === "TEMPO") {
    return TafChangeKind.Temporary;
  }
  return TafChangeKind.Probable;
}

function isTafExtra(token: string): boolean {
  return /^(TX|TN)M?\d{2}\/\d{4}Z$/.test(token) || /^QNH\d{4}/.test(token) || token === "RMK";
}

export function decodeTaf(content: string, reference: Date): DecodedTaf | null {
  const tokens = tokensOf(content);
  let index = 0;
  let issuedAt: Date | null = null;
  let period: [Date, Date] | null = null;

  while (index < tokens.length && period === null) {
    const token = tokens[index];
    issuedAt = issuedAt ?? dayTime(token, reference);
    period = validity(token, reference);
    index += 1;
  }

  if (period === null) {
    return null;
  }

  const base = emptyConditions();
  const changes: TafChange[] = [];
  let current = base;

  while (index < tokens.length) {
    if (tokens[index] === "RMK") {
      break;
    }

    const start = groupStart(tokens, index, reference, period[1]);

    if (start !== null) {
      const conditions = emptyConditions();
      changes.push({
        kind: start.kind,
        probability: start.probability,
        from: start.from,
        until: start.until,
        conditions,
      });
      current = conditions;
      index = start.next;
    } else if (isTafExtra(tokens[index])) {
      index += 1;
    } else {
      index = readConditionToken(current, tokens, index);
    }
  }

  return { issuedAt, validFrom: period[0], validUntil: period[1], base, changes };
}
