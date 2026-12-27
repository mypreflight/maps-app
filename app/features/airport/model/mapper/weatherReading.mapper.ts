import { ceilingLayer } from "~/features/airport/model/calculation/flightCategory.calculation";
import {
  CloudCover,
  type CloudLayer,
  ConvectiveCloud,
  type DecodedMetar,
  type DecodedTaf,
  type Phenomenon,
  type ReportedVisibility,
  type ReportedWind,
  type TafChange,
  TafChangeKind,
  type WeatherConditions,
} from "~/features/airport/model/metar.model";
import { ReadingKind, type TafChangeLine, type WeatherReading } from "~/features/airport/model/weatherReading.model";
import { padZero } from "~/shared/lib/time";

const COMPASS_POINTS = [
  "north",
  "north-northeast",
  "northeast",
  "east-northeast",
  "east",
  "east-southeast",
  "southeast",
  "south-southeast",
  "south",
  "south-southwest",
  "southwest",
  "west-southwest",
  "west",
  "west-northwest",
  "northwest",
  "north-northwest",
];

const DESCRIPTORS: Record<string, string> = {
  MI: "shallow",
  PR: "partial",
  BC: "patches of",
  DR: "low drifting",
  BL: "blowing",
  FZ: "freezing",
};

const PHENOMENA: Record<string, string> = {
  DZ: "drizzle",
  RA: "rain",
  SN: "snow",
  SG: "snow grains",
  IC: "ice crystals",
  PL: "ice pellets",
  GR: "hail",
  GS: "small hail",
  UP: "unknown precipitation",
  BR: "mist",
  FG: "fog",
  FU: "smoke",
  VA: "volcanic ash",
  DU: "dust",
  SA: "sand",
  HZ: "haze",
  PY: "spray",
  PO: "dust whirls",
  SQ: "squalls",
  FC: "funnel cloud",
  SS: "sandstorm",
  DS: "duststorm",
};

const COVER_NAMES: Record<CloudCover, string> = {
  [CloudCover.Few]: "a few clouds",
  [CloudCover.Scattered]: "scattered clouds",
  [CloudCover.Broken]: "broken clouds",
  [CloudCover.Overcast]: "overcast",
  [CloudCover.VerticalVisibility]: "sky obscured, vertical visibility",
};

const INTENSITY_NAMES: Record<Phenomenon["intensity"], string> = {
  light: "Light",
  moderate: "Moderate",
  heavy: "Heavy",
};

const NUMBER = new Intl.NumberFormat("en-GB");

function capitalised(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function feet(value: number): string {
  return `${NUMBER.format(value)}ft`;
}

function degrees(value: number): string {
  return `${padZero(value, 3)}°`;
}

export function compassPoint(direction: number): string {
  return COMPASS_POINTS[Math.round(direction / 22.5) % 16];
}

function codePairs(code: string): string[] {
  return code.match(/.{2}/g) ?? [];
}

export function describePhenomenon(phenomenon: Phenomenon): string {
  const pairs = codePairs(phenomenon.code);
  const [first, ...rest] = pairs;
  const nouns = (first === "TS" || first === "SH" || DESCRIPTORS[first] !== undefined ? rest : pairs)
    .map((pair) => PHENOMENA[pair] ?? pair)
    .join(" and ");
  const described =
    first === "TS"
      ? nouns === ""
        ? "thunderstorm"
        : `thunderstorm with ${nouns}`
      : first === "SH"
        ? nouns === ""
          ? "showers"
          : `${nouns} showers`
        : DESCRIPTORS[first] !== undefined
          ? `${DESCRIPTORS[first]} ${nouns}`
          : nouns;

  return phenomenon.inVicinity ? `${described} nearby` : described;
}

function phenomenaWords(phenomena: Phenomenon[]): string {
  return phenomena
    .map((phenomenon) =>
      phenomenon.intensity === "moderate"
        ? describePhenomenon(phenomenon)
        : `${phenomenon.intensity} ${describePhenomenon(phenomenon)}`,
    )
    .join(", ");
}

function windValue(wind: ReportedWind, calm: boolean): string {
  if (calm) {
    return "Calm";
  }

  const direction = wind.direction === null ? "VRB" : degrees(wind.direction);
  const gust = wind.gust === null ? "" : `G${wind.gust}`;

  return `${direction} ${wind.speed}${gust}`;
}

function windCaption(wind: ReportedWind, calm: boolean): string {
  if (calm) {
    return "Wind calm";
  }

  const variation =
    wind.variableFrom !== null && wind.variableTo !== null
      ? `varying ${degrees(wind.variableFrom)}–${degrees(wind.variableTo)}`
      : null;

  if (wind.gust !== null) {
    return [`Gusts to ${wind.gust} kt`, variation].filter(Boolean).join(", ");
  }

  const from = wind.direction === null ? "Variable direction" : `Wind from the ${compassPoint(wind.direction)}`;

  return [from, variation].filter(Boolean).join(", ");
}

function windReading(conditions: WeatherConditions): WeatherReading | null {
  if (conditions.wind === null) {
    return null;
  }

  return {
    kind: ReadingKind.Wind,
    value: windValue(conditions.wind, conditions.calm),
    unit: conditions.calm ? null : "kt",
    caption: windCaption(conditions.wind, conditions.calm),
    direction: conditions.calm ? null : conditions.wind.direction,
  };
}

function kilometres(metres: number): string {
  return metres % 1000 === 0 ? `${metres / 1000}` : `${Math.round(metres / 100) / 10}`;
}

function visibilityCaption(visibility: ReportedVisibility): string {
  if (visibility.statuteMiles !== null) {
    const miles = visibility.statuteMiles;
    const unit = miles === 1 ? "statute mile" : "statute miles";
    const prefix = visibility.lessThan ? "less than " : "";
    return `Visibility ${prefix}${miles} ${unit}${visibility.orMore ? " or more" : ""}`;
  }

  if (visibility.orMore) {
    return "Visibility 10 kilometres or more";
  }

  return visibility.metres < 1000
    ? `Visibility ${visibility.metres} metres`
    : `Visibility ${kilometres(visibility.metres)} kilometres`;
}

function visibilityReading(conditions: WeatherConditions): WeatherReading | null {
  if (conditions.cavok) {
    return {
      kind: ReadingKind.Visibility,
      value: "CAVOK",
      unit: null,
      caption: "Visibility 10 km or more, no cloud below 5,000ft",
      direction: null,
    };
  }

  const visibility = conditions.visibility;

  if (visibility === null) {
    return null;
  }

  if (visibility.statuteMiles !== null) {
    return {
      kind: ReadingKind.Visibility,
      value: `${visibility.lessThan ? "<" : ""}${visibility.statuteMiles}`,
      unit: "SM",
      caption: visibilityCaption(visibility),
      direction: null,
    };
  }

  return visibility.orMore
    ? { kind: ReadingKind.Visibility, value: "10", unit: "km", caption: visibilityCaption(visibility), direction: null }
    : {
        kind: ReadingKind.Visibility,
        value: NUMBER.format(visibility.metres),
        unit: "m",
        caption: visibilityCaption(visibility),
        direction: null,
      };
}

function layerWords(layer: CloudLayer): string {
  const name = layer.convective === ConvectiveCloud.Cumulonimbus ? "cumulonimbus" : COVER_NAMES[layer.cover];
  const towering = layer.convective === ConvectiveCloud.ToweringCumulus ? " (towering cumulus)" : "";

  return layer.baseFeet === null ? `${name}${towering}` : `${name}${towering} at ${feet(layer.baseFeet)}`;
}

function cloudCaption(clouds: CloudLayer[], ceiling: CloudLayer | null): string {
  if (ceiling === null) {
    const lowest = clouds[0];
    const name = lowest.convective === ConvectiveCloud.Cumulonimbus ? "cumulonimbus" : COVER_NAMES[lowest.cover];
    return `${capitalised(name)}, no ceiling`;
  }

  const above = clouds.filter((layer) => layer !== ceiling && (layer.baseFeet ?? 0) > (ceiling.baseFeet ?? 0));

  return ["Ceiling", ...above.map(layerWords)].join(" · ");
}

function cloudReading(conditions: WeatherConditions): WeatherReading | null {
  if (conditions.cavok) {
    return {
      kind: ReadingKind.Clouds,
      value: "No cloud",
      unit: null,
      caption: "None below 5,000ft",
      direction: null,
    };
  }

  if (conditions.clouds.length === 0) {
    return conditions.skyClear
      ? { kind: ReadingKind.Clouds, value: "Clear", unit: null, caption: "No cloud reported", direction: null }
      : null;
  }

  const ceiling = ceilingLayer(conditions.clouds);
  const shown = ceiling ?? conditions.clouds[0];
  const base = shown.baseFeet === null ? "" : ` ${NUMBER.format(shown.baseFeet)}`;

  return {
    kind: ReadingKind.Clouds,
    value: `${shown.cover}${base}`,
    unit: shown.baseFeet === null ? null : "ft",
    caption: cloudCaption(conditions.clouds, ceiling),
    direction: null,
  };
}

function weatherReading(conditions: WeatherConditions): WeatherReading {
  const [first, ...rest] = conditions.phenomena;

  if (first === undefined) {
    return {
      kind: ReadingKind.Weather,
      value: "None reported",
      unit: null,
      caption: "No rain, snow, mist or storm",
      direction: null,
    };
  }

  const others = rest.map(describePhenomenon);
  const intensity = first.intensity === "moderate" ? null : INTENSITY_NAMES[first.intensity];
  const caption = [intensity, ...others, ...conditions.phenomena.map(phenomenonCode)].filter(Boolean).join(" · ");

  return {
    kind: ReadingKind.Weather,
    value: capitalised(describePhenomenon(first)),
    unit: null,
    caption,
    direction: null,
  };
}

function phenomenonCode(phenomenon: Phenomenon): string {
  const prefix = phenomenon.inVicinity
    ? "VC"
    : phenomenon.intensity === "light"
      ? "-"
      : phenomenon.intensity === "heavy"
        ? "+"
        : "";
  return `${prefix}${phenomenon.code}`;
}

function temperatureReading(metar: DecodedMetar): WeatherReading | null {
  if (metar.temperature === null) {
    return null;
  }

  return {
    kind: ReadingKind.Temperature,
    value: `${metar.temperature}`,
    unit: "°C",
    caption: metar.dewPoint === null ? "Temperature" : `Temperature · dew point ${metar.dewPoint}°C`,
    direction: null,
  };
}

function altimeterReading(metar: DecodedMetar): WeatherReading | null {
  const altimeter = metar.altimeter;

  if (altimeter === null) {
    return null;
  }

  return altimeter.reportedIn === "inHg"
    ? {
        kind: ReadingKind.Altimeter,
        value: altimeter.inchesOfMercury.toFixed(2),
        unit: "inHg",
        caption: `Altimeter · QNH ${altimeter.hectopascals} hPa`,
        direction: null,
      }
    : {
        kind: ReadingKind.Altimeter,
        value: `${altimeter.hectopascals}`,
        unit: "hPa",
        caption: `QNH · ${altimeter.inchesOfMercury.toFixed(2)} inHg`,
        direction: null,
      };
}

export function metarReadings(metar: DecodedMetar): WeatherReading[] {
  return [
    windReading(metar),
    visibilityReading(metar),
    cloudReading(metar),
    weatherReading(metar),
    temperatureReading(metar),
    altimeterReading(metar),
  ].filter((reading): reading is WeatherReading => reading !== null);
}

function windWords(conditions: WeatherConditions): string | null {
  const wind = conditions.wind;

  if (wind === null) {
    return null;
  }
  if (conditions.calm) {
    return "wind calm";
  }

  const direction = wind.direction === null ? "variable" : degrees(wind.direction);
  const gust = wind.gust === null ? "" : ` gusting ${wind.gust}`;

  return `wind ${direction} ${wind.speed}kt${gust}`;
}

function visibilityWords(visibility: ReportedVisibility | null): string | null {
  if (visibility === null) {
    return null;
  }
  if (visibility.statuteMiles !== null) {
    if (visibility.orMore) {
      return `visibility more than ${Math.min(visibility.statuteMiles, 6)} SM`;
    }
    return `visibility ${visibility.lessThan ? "less than " : ""}${visibility.statuteMiles} SM`;
  }
  if (visibility.orMore) {
    return "visibility 10 km or more";
  }
  return visibility.metres < 1000
    ? `visibility ${visibility.metres} m`
    : `visibility ${kilometres(visibility.metres)} km`;
}

function skyWords(conditions: WeatherConditions): string | null {
  if (conditions.skyClear) {
    return "no cloud";
  }

  const ceiling = ceilingLayer(conditions.clouds);
  const convective = conditions.clouds.find((layer) => layer.convective === ConvectiveCloud.Cumulonimbus);
  const parts = [
    convective !== undefined && convective !== ceiling ? layerWords(convective) : null,
    ceiling === null
      ? conditions.clouds[0] === undefined
        ? null
        : layerWords(conditions.clouds[0])
      : ceiling.baseFeet === null
        ? "ceiling"
        : `ceiling ${feet(ceiling.baseFeet)}`,
  ];

  return parts.filter(Boolean).join(" · ") || null;
}

export function conditionsSummary(conditions: WeatherConditions): string {
  if (conditions.cavok) {
    return [windWords(conditions), "CAVOK"].filter(Boolean).join(" · ");
  }

  const weather = conditions.noSignificantWeather ? "no significant weather" : phenomenaWords(conditions.phenomena);

  return [windWords(conditions), visibilityWords(conditions.visibility), weather || null, skyWords(conditions)]
    .filter(Boolean)
    .join(" · ");
}

function hour(moment: Date): string {
  const minutes = moment.getUTCMinutes();

  return minutes === 0 ? `${padZero(moment.getUTCHours())}z` : `${padZero(moment.getUTCHours())}:${padZero(minutes)}z`;
}

function dayHour(moment: Date, firstDay: number): string {
  return moment.getUTCDate() === firstDay ? hour(moment) : `${padZero(moment.getUTCDate())} ${hour(moment)}`;
}

function changeHeading(change: TafChange, firstDay: number): string {
  const period = `${dayHour(change.from, firstDay)}–${dayHour(change.until, change.from.getUTCDate())}`;

  switch (change.kind) {
    case TafChangeKind.From:
      return `From ${padZero(change.from.getUTCDate())} ${hour(change.from)}`;
    case TafChangeKind.Becoming:
      return `Becoming ${period}`;
    case TafChangeKind.Temporary:
      return change.probability === null ? `Temporarily ${period}` : `${change.probability}%, temporarily ${period}`;
    case TafChangeKind.Probable:
      return `${change.probability}% chance ${period}`;
  }
}

export function tafChangeLines(taf: DecodedTaf): TafChangeLine[] {
  const firstDay = taf.validFrom.getUTCDate();
  const base: TafChangeLine = {
    heading: `From ${padZero(firstDay)} ${hour(taf.validFrom)}`,
    summary: conditionsSummary(taf.base),
  };

  return [
    base,
    ...taf.changes.map((change) => ({
      heading: changeHeading(change, firstDay),
      summary: conditionsSummary(change.conditions),
    })),
  ];
}
