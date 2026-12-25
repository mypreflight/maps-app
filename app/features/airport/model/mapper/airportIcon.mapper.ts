import { AerodromeType } from "~/features/airport/model/airport.model";
import type { AirportIcon } from "~/features/airport/model/calculation/airportSignificance.calculation";

type IconPart = {
  tag: "circle" | "rect";
  className: string;
};

/** What each icon is made of. `airport-markers.css` gives the parts their size and colour. */
export const ICON_PARTS: Record<AerodromeType, IconPart[]> = {
  [AerodromeType.InternationalHub]: [
    { tag: "circle", className: "airport-icon-ring" },
    { tag: "circle", className: "airport-icon-core" },
  ],
  [AerodromeType.Commercial]: [{ tag: "circle", className: "airport-icon-disc" }],
  [AerodromeType.Local]: [{ tag: "circle", className: "airport-icon-ring" }],
  [AerodromeType.Business]: [{ tag: "rect", className: "airport-icon-diamond" }],
};

/** The middle of the picture is 0, 0, so that its parts need no place of their own. */
export const ICON_VIEW_BOX = "-10 -10 20 20";

/** The icon as text, for a marker Leaflet makes. */
export function airportIconHtml({ shape, near, far }: AirportIcon): string {
  const parts = ICON_PARTS[shape].map(({ tag, className }) => `<${tag} class="${className}"/>`).join("");
  return `<svg class="airport-icon airport-marker-icon" viewBox="${ICON_VIEW_BOX}" style="--near:${near};--far:${far}">${parts}</svg>`;
}
