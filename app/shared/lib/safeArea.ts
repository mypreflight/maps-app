export type SafeArea = {
  top: number;
  bottom: number;
};

/** What the status bar and the home indicator cover, in pixels. Zero wherever the browser keeps the page clear of them. */
export function readSafeArea(): SafeArea {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => Number.parseFloat(style.getPropertyValue(name)) || 0;
  return { top: read("--safe-top"), bottom: read("--safe-bottom") };
}
