import { useLocation } from "react-router";

const EMBED_PATH = "/embed";

/** Whether this is the page made for a frame on another page. */
export function useIsEmbed(): boolean {
  const { pathname } = useLocation();
  return pathname === EMBED_PATH || pathname === `${EMBED_PATH}/`;
}
