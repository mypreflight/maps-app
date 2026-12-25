import { AerodromeType, type AirportMarker } from "~/features/airport/model/airport.model";

/** How an airport is drawn: its shape, and its width in pixels close up and far out. */
export type AirportIcon = {
  shape: AerodromeType;
  near: number;
  far: number;
};

const LARGE_HUB_PASSENGERS = 40_000_000;
const LARGE_COMMERCIAL_PASSENGERS = 10_000_000;

const LARGE_HUB: AirportIcon = { shape: AerodromeType.InternationalHub, near: 17, far: 10 };
const HUB: AirportIcon = { shape: AerodromeType.InternationalHub, near: 13.5, far: 8.5 };
const LARGE_COMMERCIAL: AirportIcon = { shape: AerodromeType.Commercial, near: 10, far: 6 };
const COMMERCIAL: AirportIcon = { shape: AerodromeType.Commercial, near: 7.5, far: 3.8 };
const LOCAL: AirportIcon = { shape: AerodromeType.Local, near: 6, far: 2.2 };
const BUSINESS: AirportIcon = { shape: AerodromeType.Business, near: 7.5, far: 2.6 };

/** Leaflet zooms. An icon has its far width up to the first, its near width from the second, and grows in between. */
export const ICONS_GROW_FROM_ZOOM = 3;
export const ICONS_ARE_GROWN_FROM_ZOOM = 6;

/** The most significant first. An airport without a type comes last. */
export const AERODROME_TYPES = [
  AerodromeType.InternationalHub,
  AerodromeType.Commercial,
  AerodromeType.Local,
  AerodromeType.Business,
];

/** An airport without a type has the plainest icon, the one of a local airport. */
export function airportIcon({ aerodromeType, annualPassengers }: AirportMarker): AirportIcon {
  const passengers = annualPassengers?.count ?? 0;
  if (aerodromeType === AerodromeType.InternationalHub) return passengers >= LARGE_HUB_PASSENGERS ? LARGE_HUB : HUB;
  if (aerodromeType === AerodromeType.Commercial) {
    return passengers >= LARGE_COMMERCIAL_PASSENGERS ? LARGE_COMMERCIAL : COMMERCIAL;
  }
  return aerodromeType === AerodromeType.Business ? BUSINESS : LOCAL;
}

/** 0 where the icons are at their smallest, 1 where they are at their largest. */
export function iconGrowth(zoom: number): number {
  const steps = ICONS_ARE_GROWN_FROM_ZOOM - ICONS_GROW_FROM_ZOOM;
  return Math.min(1, Math.max(0, (zoom - ICONS_GROW_FROM_ZOOM) / steps));
}

/** 0 for a hub, counting up to an airport without a type. */
export function significanceRank({ aerodromeType }: AirportMarker): number {
  const rank = AERODROME_TYPES.findIndex((type) => type === aerodromeType);
  return rank === -1 ? AERODROME_TYPES.length : rank;
}

/** The most significant airport first: by type, then by passengers. */
export function bySignificance(a: AirportMarker, b: AirportMarker): number {
  return (
    significanceRank(a) - significanceRank(b) ||
    (b.annualPassengers?.count ?? 0) - (a.annualPassengers?.count ?? 0) ||
    (a.icaoCode < b.icaoCode ? -1 : 1)
  );
}
