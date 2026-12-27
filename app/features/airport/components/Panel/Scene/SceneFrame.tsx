import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
};

/** A picture that keeps its size and is cropped on the left. A narrow phone moves it aside too, clear of the words. Its colours are in airport-scene.css. */
export function SceneFrame({ children }: Props) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 400 112"
      fill="none"
      className="airport-scene absolute top-0 right-0 h-28 w-100 max-w-none max-[22.5rem]:-right-10"
    >
      <rect width="400" height="112" className="scene-sky" />
      {children}
    </svg>
  );
}
