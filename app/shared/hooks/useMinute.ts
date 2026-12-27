import { useSyncExternalStore } from "react";
import { MINUTE_MS } from "~/shared/lib/time";

const CHECK_EVERY_MS = 1000;

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, CHECK_EVERY_MS);
  return () => clearInterval(timer);
}

function currentMinute(): number {
  return Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;
}

/** The minute it is now. Null while a page is built, which would keep the time of the build. */
export function useMinute(): number | null {
  return useSyncExternalStore(subscribe, currentMinute, () => null);
}
