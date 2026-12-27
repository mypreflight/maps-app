export enum CloudCover {
  Few = "FEW",
  Scattered = "SCT",
  Broken = "BKN",
  Overcast = "OVC",
  VerticalVisibility = "VV",
}

export enum ConvectiveCloud {
  Cumulonimbus = "CB",
  ToweringCumulus = "TCU",
}

export enum FlightCategory {
  Vfr = "VFR",
  Mvfr = "MVFR",
  Ifr = "IFR",
  Lifr = "LIFR",
}

export enum TafChangeKind {
  From = "from",
  Becoming = "becoming",
  Temporary = "temporary",
  Probable = "probable",
}

export enum TrendKind {
  NoSignificantChange = "no_significant_change",
  Becoming = "becoming",
  Temporary = "temporary",
}

export type ReportedWind = {
  direction: number | null;
  speed: number;
  gust: number | null;
  variableFrom: number | null;
  variableTo: number | null;
};

export type ReportedVisibility = {
  metres: number;
  statuteMiles: number | null;
  orMore: boolean;
  lessThan: boolean;
};

export type CloudLayer = {
  cover: CloudCover;
  baseFeet: number | null;
  convective: ConvectiveCloud | null;
};

export type Phenomenon = {
  code: string;
  intensity: "light" | "moderate" | "heavy";
  inVicinity: boolean;
};

export type WeatherConditions = {
  wind: ReportedWind | null;
  calm: boolean;
  visibility: ReportedVisibility | null;
  cavok: boolean;
  phenomena: Phenomenon[];
  noSignificantWeather: boolean;
  clouds: CloudLayer[];
  skyClear: boolean;
  unread: string[];
};

export type MetarTrend = {
  kind: TrendKind;
  conditions: WeatherConditions;
};

export type Altimeter = {
  hectopascals: number;
  inchesOfMercury: number;
  reportedIn: "hPa" | "inHg";
};

export type DecodedMetar = WeatherConditions & {
  observedAt: Date | null;
  temperature: number | null;
  dewPoint: number | null;
  altimeter: Altimeter | null;
  trends: MetarTrend[];
};

export type TafChange = {
  kind: TafChangeKind;
  probability: number | null;
  from: Date;
  until: Date;
  conditions: WeatherConditions;
};

export type DecodedTaf = {
  issuedAt: Date | null;
  validFrom: Date;
  validUntil: Date;
  base: WeatherConditions;
  changes: TafChange[];
};

export type TafPeriod = {
  from: Date;
  until: Date;
  category: FlightCategory | null;
};
