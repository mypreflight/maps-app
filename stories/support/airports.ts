import {
  AerodromeType,
  type Airport,
  type AirportMarker,
  type AirportWeatherReport,
  WeatherInformationType,
  WeatherSource,
} from "~/features/airport/model/airport.model";
import { type AirportClosures, ClosureExtent, ClosureFacility } from "~/features/airport/model/closure.model";
import type { AirportRecords } from "~/features/airport-map/model/airportMap.model";
import { type GroundDetail, NO_GROUND_DETAIL } from "~/features/ground-detail/model/groundDetail.model";
import { type Notam, NotamSource } from "~/features/notam/model/notam.model";
import { HOUR_MS } from "~/shared/lib/time";

export const warsaw: AirportMarker = {
  id: "616cbdd7-ccfc-4687-8cf6-1e7236435046",
  icaoCode: "EPWA",
  iataCode: "WAW",
  name: "Warsaw Chopin",
  city: { id: "city-warsaw", name: "Warsaw" },
  country: { code: "PL", name: "Poland" },
  timezone: "Europe/Warsaw",
  location: { latitude: 52.16575, longitude: 20.967123 },
  aerodromeType: AerodromeType.InternationalHub,
  annualPassengers: { count: 24_079_757, year: 2025, source: "Eurostat" },
};

export const dusseldorf: AirportMarker = {
  id: "b1f0a5f4-25b7-4f0e-8d7f-2f6f6f2f0c11",
  icaoCode: "EDDL",
  iataCode: "DUS",
  name: "Düsseldorf",
  city: { id: "city-dusseldorf", name: "Düsseldorf" },
  country: { code: "DE", name: "Germany" },
  timezone: "Europe/Berlin",
  location: { latitude: 51.289453, longitude: 6.766775 },
  aerodromeType: AerodromeType.InternationalHub,
  annualPassengers: { count: 21_010_008, year: 2025, source: "Eurostat" },
};

export const madeira: AirportMarker = {
  id: "0a4bb0b2-33a5-4f1f-a3cb-5a2f5d1b2e22",
  icaoCode: "LPMA",
  iataCode: "FNC",
  name: "Madeira Cristiano Ronaldo",
  city: { id: "city-funchal", name: "Funchal" },
  country: { code: "PT", name: "Portugal" },
  timezone: "Atlantic/Madeira",
  location: { latitude: 32.697889, longitude: -16.774453 },
  aerodromeType: AerodromeType.Commercial,
  annualPassengers: { count: 5_390_975, year: 2025, source: "Eurostat" },
};

export const gdansk: AirportMarker = {
  id: "3c0b3d6e-7f7a-4b43-9f0c-8c0f5b7d6a33",
  icaoCode: "EPGD",
  iataCode: "GDN",
  name: "Gdańsk Lech Wałęsa",
  city: { id: "city-gdansk", name: "Gdańsk" },
  country: { code: "PL", name: "Poland" },
  timezone: "Europe/Warsaw",
  location: { latitude: 54.377569, longitude: 18.466222 },
  aerodromeType: AerodromeType.Commercial,
  annualPassengers: { count: 7_382_025, year: 2025, source: "Eurostat" },
};

export const airports: AirportMarker[] = [madeira, warsaw, gdansk, dusseldorf];

export type HeldAnswer = {
  part: string;
  released: Promise<void>;
};

const EMPTY_RECORDS: AirportRecords = { runways: [], terminals: [], parkingPositions: [], gates: [] };

const warsawGround: GroundDetail = {
  ...NO_GROUND_DETAIL,
  buildings: [
    {
      id: "way/2",
      name: null,
      type: "terminal",
      outlines: [
        [
          [20.968, 52.1712],
          [20.9705, 52.1705],
          [20.9701, 52.1699],
          [20.9676, 52.1706],
          [20.968, 52.1712],
        ],
      ],
    },
  ],
  taxiways: [
    {
      id: "way/1",
      name: "A1",
      path: [
        [20.9601, 52.1702],
        [20.9689, 52.1655],
      ],
      inUse: true,
      oneWay: false,
      color: null,
      maxWingspan: null,
    },
    {
      id: "way/3",
      name: "C3",
      path: [
        [20.9601, 52.1672],
        [20.9689, 52.1625],
      ],
      inUse: true,
      oneWay: false,
      color: null,
      maxWingspan: null,
    },
  ],
};

const hoursAgo = (hours: number) => new Date(Date.now() - hours * HOUR_MS).toISOString();

function icaoTime(hours: number): string {
  const [day, time] = hoursAgo(hours).split("T");
  return `${day.slice(8)}${time.slice(0, 2)}${time.slice(3, 5)}Z`;
}

function reportOf(
  source: WeatherSource,
  informationType: WeatherInformationType,
  content: string,
): AirportWeatherReport {
  return {
    id: `${source}-${informationType}`,
    source,
    informationType,
    content,
    lastFetched: hoursAgo(0),
    publishedAt: null,
    arrivalRunways: [],
    departureRunways: [],
    closures: [],
    hasUnreadClosures: false,
  };
}

/**
 * An ATIS that closes taxiway A1, which the map draws red, and part of taxiway B, which it can only say. The real one is
 * from five hours ago, so nothing of it may show.
 */
export function warsawWeather(): AirportWeatherReport[] {
  const closed = { facility: ClosureFacility.Taxiway, from: null, to: null, isLimited: false, maxWingspan: null };
  return [
    reportOf(
      WeatherSource.AviationWeatherGov,
      WeatherInformationType.Metar,
      `EPWA ${icaoTime(0.3)} 29012KT 9999 BKN014 04/01 Q1009 NOSIG`,
    ),
    {
      ...reportOf(
        WeatherSource.SayIntentions,
        WeatherInformationType.Atis,
        "WARSAW CHOPIN INFORMATION K. LANDING RUNWAY 33. TWY A1 CLSD. TWY B PARTLY CLSD.",
      ),
      closures: [
        { ...closed, name: "A1", extent: ClosureExtent.Whole, text: "TWY A1 CLSD" },
        { ...closed, name: "B", extent: ClosureExtent.Part, text: "TWY B PARTLY CLSD" },
      ],
    },
    {
      ...reportOf(WeatherSource.AtisGuru, WeatherInformationType.Atis, "EPWA ATIS F. TWY D PARTLY CLSD."),
      publishedAt: hoursAgo(5),
      closures: [{ ...closed, name: "D", extent: ClosureExtent.Part, text: "TWY D PARTLY CLSD" }],
    },
  ];
}

export const warsawNotams: Notam[] = [
  {
    notamId: "A5501/26",
    dateCreated: hoursAgo(30),
    dateEffective: hoursAgo(24),
    dateExpire: hoursAgo(-72),
    dateModified: hoursAgo(30),
    dateImported: hoursAgo(1),
    html: "",
    text: "TWY A1 AND C3 CLSD DUE TO WIP.",
    raw: "A5501/26 NOTAMN\nE) TWY A1 AND C3 CLSD DUE TO WIP.",
    nrc: "EPWW",
    qcode: "QMXLC",
    qcodeCategory: "Movement and landing area",
    qcodeSubject: "Taxiway(s)",
    qcodeStatus: "Closed",
    source: NotamSource.Faa,
  },
];

export function warsawClosures(): AirportClosures {
  return {
    at: hoursAgo(0),
    checkedAt: hoursAgo(0.1),
    closures: [
      {
        facility: ClosureFacility.Taxiway,
        name: "A1",
        extent: ClosureExtent.Whole,
        from: null,
        to: null,
        isLimited: false,
        maxWingspan: null,
        notamId: "A5501/26",
        text: "TWY A1 CLSD DUE TO WIP.",
        isClosed: true,
        validFrom: hoursAgo(24),
        validTo: hoursAgo(-72),
        isEndEstimated: false,
        schedule: null,
      },
      {
        facility: ClosureFacility.Taxiway,
        name: "C3",
        extent: ClosureExtent.Whole,
        from: null,
        to: null,
        isLimited: false,
        maxWingspan: null,
        notamId: "A5501/26",
        text: "TWY C3 CLSD DUE TO WIP.",
        isClosed: true,
        validFrom: hoursAgo(24),
        validTo: hoursAgo(-72),
        isEndEstimated: false,
        schedule: null,
      },
    ],
    unreadNotamIds: [],
  };
}

function placeOf({
  aerodromeType: _type,
  annualPassengers: _passengers,
  location,
  ...airport
}: AirportMarker): Airport {
  const { latitude, longitude } = location;
  return {
    ...airport,
    location,
    shape: [
      { latitude: latitude - 0.015, longitude: longitude - 0.02 },
      { latitude: latitude - 0.015, longitude: longitude + 0.02 },
      { latitude: latitude + 0.015, longitude: longitude + 0.02 },
      { latitude: latitude + 0.015, longitude: longitude - 0.02 },
    ],
  };
}

function answerFor(path: string): object | null {
  if (path === "marker") return airports;
  const [id, part] = path.split("?")[0].split("/");
  const airport = airports.find((candidate) => candidate.id === id);
  if (!airport) return null;
  if (part === undefined) return placeOf(airport);
  if (part === "ground-map") return airport === madeira ? NO_GROUND_DETAIL : warsawGround;
  if (part === "weather") return airport === warsaw ? warsawWeather() : [];
  if (part === "notam") return airport === warsaw ? warsawNotams : [];
  if (part === "closure") return { ...warsawClosures(), closures: airport === warsaw ? warsawClosures().closures : [] };
  if (part === "runway") return EMPTY_RECORDS.runways;
  if (part === "terminal") return EMPTY_RECORDS.terminals;
  if (part === "parking-position") return EMPTY_RECORDS.parkingPositions;
  return EMPTY_RECORDS.gates;
}

const SIGNED_IN_ONLY = ["weather", "notam", "closure", "refresh"];

/** Answers the API from the airports above, the weather, NOTAMs and closures only to a token. An address listed as failing answers 500 once, a held one waits for release. */
export function serveAirports(failingOnce: string[] = [], held: HeldAnswer | null = null): () => void {
  const original = window.fetch;
  const failing = new Set(failingOnce);

  window.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    const path = url.split("/api/v1/airport/")[1];
    if (path === undefined) return original(input, init);
    const part = path.split("?")[0].split("/").at(-1) ?? path;
    if (failing.delete(part)) return new Response(null, { status: 500 });
    if (SIGNED_IN_ONLY.includes(part) && !new Headers(init?.headers).has("Authorization")) {
      return new Response(null, { status: 401 });
    }
    if (part === "refresh") return new Response(null, { status: 204 });
    if (part === held?.part) await held.released;
    const answer = answerFor(path);
    return answer === null ? new Response(null, { status: 404 }) : Response.json(answer);
  };

  return () => {
    window.fetch = original;
  };
}
