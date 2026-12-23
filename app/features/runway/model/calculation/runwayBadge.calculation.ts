export const BADGE_OFFSET_PX = 26;
export const BADGE_RADIUS_PX = 24;
const BADGE_WIDTH_PX = 44;
const SMALLEST_BADGE_SCALE = 0.55;
const LARGEST_BADGE_SCALE = 4;

export function badgeScale(zoom: number, runwayWidthPx: number): number {
  const byZoom = Math.min(1, Math.max(SMALLEST_BADGE_SCALE, SMALLEST_BADGE_SCALE + (zoom - 12) * 0.15));

  return Math.min(LARGEST_BADGE_SCALE, Math.max(byZoom, runwayWidthPx / BADGE_WIDTH_PX));
}
