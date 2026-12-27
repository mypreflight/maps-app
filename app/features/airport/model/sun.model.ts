/** The sun on one day at one place. Near the poles it may not rise or set, or do only one of the two. */
export type SunDay = {
  sunriseAt: number | null;
  sunsetAt: number | null;
  isUpAtNoon: boolean;
};
