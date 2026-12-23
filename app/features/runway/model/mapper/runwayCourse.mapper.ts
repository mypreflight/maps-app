import type { Runway } from "~/features/runway/model/runway.model";

export function runwayCourse(runway: Pick<Runway, "magneticHeading">): string {
  return `${String(Math.round(runway.magneticHeading) % 360).padStart(3, "0")}°`;
}
