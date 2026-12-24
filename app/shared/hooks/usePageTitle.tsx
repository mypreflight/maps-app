import { useEffect } from "react";
import { useLocation } from "react-router";

/** Null keeps the title the page has, for as long as its own isn't known yet. */
export const usePageTitle = (title: string | null) => {
  const { key } = useLocation();

  // biome-ignore lint/correctness/useExhaustiveDependencies: every move writes the route's own title first
  useEffect(() => {
    if (title !== null) document.title = title;
  }, [title, key]);
};
