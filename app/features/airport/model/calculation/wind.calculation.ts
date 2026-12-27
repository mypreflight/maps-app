import type { Wind, WindComponents } from "~/features/airport/model/wind.model";

export function windComponents(wind: Wind, runwayHeading: number): WindComponents | null {
  if (wind.direction === null) {
    return null;
  }

  const angle = ((wind.direction - runwayHeading) * Math.PI) / 180;

  return {
    along: Math.round(wind.speed * Math.cos(angle)) || 0,
    across: Math.round(wind.speed * Math.sin(angle)) || 0,
  };
}
