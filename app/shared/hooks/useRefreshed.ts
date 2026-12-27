import { useEffect, useState } from "react";
import type { Refreshed } from "~/shared/models/refreshed";

/**
 * Reads at once, then again every `everyMs` while the page is visible and whenever it comes back into view. A read that
 * fails keeps the last answer. `read` must be stable: a new one starts over.
 */
export function useRefreshed<T>(read: () => Promise<T>, everyMs: number): Refreshed<T> {
  const [state, setState] = useState<Refreshed<T>>({ status: "loading" });

  useEffect(() => {
    let isCurrent = true;
    setState({ status: "loading" });

    const refresh = () => {
      if (document.visibilityState !== "visible") {
        return;
      }
      read().then(
        (value) => {
          if (isCurrent) {
            setState({ status: "ready", value });
          }
        },
        () => {
          if (isCurrent) {
            setState((current) => (current.status === "ready" ? current : { status: "failed" }));
          }
        },
      );
    };

    refresh();
    const timer = window.setInterval(refresh, everyMs);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      isCurrent = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [read, everyMs]);

  return state;
}
