/**
 * The map at the top edge of a phone. In a browser it fades into the bar above it, which is the colour of the page, from
 * the bottom of the logo and the search up. On a home screen it goes on under the clock and the battery, which iOS
 * writes in white, so there it is darkened instead.
 */
export function StatusBarShade() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[calc(var(--safe-top)+3.75rem)] bg-linear-to-b from-white to-transparent md:hidden [@media(display-mode:standalone)]:hidden dark:from-gray-900"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-40 h-(--safe-top) bg-linear-to-b from-gray-900/70 via-gray-900/50 via-65% to-transparent dark:from-gray-950/60 dark:via-gray-950/40"
      />
    </>
  );
}
