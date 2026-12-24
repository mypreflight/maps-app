import type { MetaDescriptor } from "react-router";
import { AUTHOR, SITE_CARD, SITE_DESCRIPTION, SITE_HEADLINE, SITE_TITLE, SITE_URL } from "~/consts";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { AirportFacts } from "~/features/airport/model/airportPage.model";
import { airportPlace } from "~/features/airport/model/mapper/airportText.mapper";

type Card = {
  path: string;
  alt: string;
};

const CARD_SIZE = { width: "1200", height: "630" };
const ICAO_ADDRESS = /^[A-Z]{4}$/;
const listing = new Intl.ListFormat("en-GB", { type: "conjunction" });

export function airportTitle({ name, icaoCode, iataCode }: AirportMarker): string {
  return `${name} (${icaoCode}, ${iataCode}) airport map | ${SITE_TITLE}`;
}

function counted(count: number, one: string, many: string): string[] {
  return count === 0 ? [] : [`${count} ${count === 1 ? one : many}`];
}

/** What the map holds, leaving out what the airport has none of. */
export function airportContents({ counts, runways }: AirportFacts): string {
  const contents = [
    ...(runways.length === 0 ? [] : [`${runways.length === 1 ? "runway" : "runways"} ${listing.format(runways)}`]),
    ...counted(counts.terminals, "terminal", "terminals"),
    ...counted(counts.stands, "stand", "stands"),
    ...counted(counts.gates, "gate", "gates"),
  ];
  return listing.format(contents);
}

export function airportDescription(facts: AirportFacts): string {
  const { airport } = facts;
  const contents = airportContents(facts);
  const map = `Map of ${airport.name} (${airport.icaoCode}, ${airport.iataCode}) in ${airportPlace(airport)}`;
  return `${map}, for flight simulation${contents === "" ? "" : `: ${contents}`}.`;
}

function pageHead(title: string, description: string, url: string, card: Card): MetaDescriptor[] {
  const image = SITE_URL + card.path;
  return [
    { title },
    { name: "description", content: description },
    { name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1" },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: SITE_TITLE },
    { property: "og:locale", content: "en_US" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: image },
    { property: "og:image:type", content: "image/jpeg" },
    { property: "og:image:width", content: CARD_SIZE.width },
    { property: "og:image:height", content: CARD_SIZE.height },
    { property: "og:image:alt", content: card.alt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
    { name: "twitter:image:alt", content: card.alt },
  ];
}

export function siteHead(): MetaDescriptor[] {
  return [
    ...pageHead(SITE_HEADLINE, SITE_DESCRIPTION, `${SITE_URL}/`, SITE_CARD),
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: SITE_TITLE,
        url: `${SITE_URL}/`,
        description: SITE_DESCRIPTION,
        applicationCategory: "UtilitiesApplication",
        applicationSubCategory: "Flight simulation",
        operatingSystem: "Web browser",
        image: SITE_URL + SITE_CARD.path,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        author: { "@type": "Person", ...AUTHOR },
        isPartOf: { "@type": "WebSite", name: "MyPreflight", url: "https://mypreflight.io/" },
      },
    },
  ];
}

/**
 * An airport opened while the site runs, which the page names once it knows it. It keeps the canonical address,
 * because search engines run the site too, and `/WAW` and `/epwa` end up here on their way to `/EPWA`.
 */
export function unnamedHead(code: string): MetaDescriptor[] {
  return [
    { title: SITE_TITLE },
    { name: "description", content: SITE_DESCRIPTION },
    ...(ICAO_ADDRESS.test(code) ? [{ tagName: "link", rel: "canonical", href: `${SITE_URL}/${code}` }] : []),
  ];
}

export function airportHead(facts: AirportFacts): MetaDescriptor[] {
  const { airport } = facts;
  const url = `${SITE_URL}/${airport.icaoCode}`;
  const card = {
    path: `/social/${airport.icaoCode}.jpg`,
    alt: `${airport.name} (${airport.icaoCode}, ${airport.iataCode}) seen from above, with its runways and their numbers.`,
  };
  return [
    ...pageHead(airportTitle(airport), airportDescription(facts), url, card),
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "Airport",
        name: airport.name,
        icaoCode: airport.icaoCode,
        iataCode: airport.iataCode,
        address: {
          "@type": "PostalAddress",
          addressLocality: airport.city.name,
          addressCountry: airport.country.code,
        },
        geo: { "@type": "GeoCoordinates", ...airport.location },
        hasMap: url,
        image: SITE_URL + card.path,
      },
    },
  ];
}
