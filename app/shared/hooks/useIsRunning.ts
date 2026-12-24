import { useEffect, useState } from "react";

/** False while a page is built and for the first render over the built page, where the browser can't be asked anything. */
export function useIsRunning(): boolean {
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => setIsRunning(true), []);

  return isRunning;
}
