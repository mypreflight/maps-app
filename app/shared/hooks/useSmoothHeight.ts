import { type RefObject, useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";

const MOTION: KeyframeAnimationOptions = { duration: 300, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };

/** Lets an element grow or shrink to what it holds whenever `shown` changes, rather than jump. */
export function useSmoothHeight(ref: RefObject<HTMLElement | null>, shown: string) {
  const height = useRef<number | null>(null);
  const motion = useRef<Animation | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the element is measured again when it shows something else
  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const from = motion.current?.playState === "running" ? element.offsetHeight : height.current;
    motion.current?.cancel();
    const to = element.offsetHeight;
    height.current = to;
    if (from === null || from === to || prefersReducedMotion()) return;
    motion.current = element.animate([{ height: `${from}px` }, { height: `${to}px` }], MOTION);
  }, [ref, shown]);
}
