/** On a home screen iOS writes the clock and the battery in white over the map, which a light map would hide. */
export function StatusBarShade() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 z-40 h-(--safe-top) bg-linear-to-b from-gray-900/70 via-gray-900/50 via-65% to-transparent dark:from-gray-950/60 dark:via-gray-950/40"
    />
  );
}
