/**
 * The map at the top edge of a phone. It fades into the bar above it, which is the colour of the page, from the bottom
 * of the logo and the search up.
 */
export function StatusBarShade() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[calc(var(--safe-top)+3.75rem)] bg-linear-to-b from-white to-transparent md:hidden dark:from-gray-900"
      />
      {/* Paints nothing. On a home screen iOS blurs the top of the page, the search included, unless something fixed
          across the top gives it a colour for the strip under the clock. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-40 h-4 bg-white bg-clip-text md:hidden dark:bg-gray-900"
      />
    </>
  );
}
