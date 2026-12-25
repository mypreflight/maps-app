import { type PointerEvent, type RefObject, useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";

type Drag = {
  startY: number;
  startHeight: number;
  lastY: number;
  lastTime: number;
  /** Pixels a millisecond, downwards. */
  speed: number;
  hasMoved: boolean;
};

const TAP_SLOP = 6;
const FLICK_SPEED = 0.4;
const SETTLE = "height 360ms cubic-bezier(0.32, 0.72, 0, 1)";

function fullHeight(body: HTMLElement): number {
  const limit = Number.parseFloat(getComputedStyle(body).maxHeight);
  return Number.isNaN(limit) ? body.scrollHeight : Math.min(body.scrollHeight, limit);
}

function settle(body: HTMLElement, isExpanded: boolean) {
  const from = body.offsetHeight;
  const to = isExpanded ? fullHeight(body) : 0;
  const rest = isExpanded ? "auto" : "0px";
  body.style.visibility = "visible";
  if (prefersReducedMotion() || Math.abs(from - to) < 1) {
    body.style.transition = "none";
    body.style.height = rest;
    if (!isExpanded) body.style.visibility = "hidden";
    return;
  }
  body.style.transition = "none";
  body.style.height = `${from}px`;
  body.getBoundingClientRect();
  body.style.transition = SETTLE;
  body.style.height = `${to}px`;
}

/** Lets a finger pull a sheet's body open and shut. A flick wins over how far the sheet was pulled. */
export function useSheetDrag(
  body: RefObject<HTMLDivElement | null>,
  isExpanded: boolean,
  onExpandedChange: (isExpanded: boolean) => void,
) {
  const drag = useRef<Drag | null>(null);
  const wasDragged = useRef(false);
  const isPlaced = useRef(false);

  useLayoutEffect(() => {
    const element = body.current;
    if (element === null) return;
    if (isPlaced.current) {
      settle(element, isExpanded);
    } else {
      element.style.height = isExpanded ? "auto" : "0px";
      element.style.visibility = isExpanded ? "visible" : "hidden";
      isPlaced.current = true;
    }
    /** Once open, the sheet follows its contents, which may still be loading. Folded, nothing in it can be reached. */
    const rest = (event: TransitionEvent) => {
      if (event.target !== element) return;
      if (isExpanded) element.style.height = "auto";
      else element.style.visibility = "hidden";
    };
    element.addEventListener("transitionend", rest);
    return () => element.removeEventListener("transitionend", rest);
  }, [body, isExpanded]);

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    wasDragged.current = false;
    if (body.current === null || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      startY: event.clientY,
      startHeight: body.current.offsetHeight,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      speed: 0,
      hasMoved: false,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    const element = body.current;
    if (current === null || element === null) return;
    const pulled = event.clientY - current.startY;
    if (!current.hasMoved && Math.abs(pulled) < TAP_SLOP) return;
    current.hasMoved = true;
    const elapsed = event.timeStamp - current.lastTime;
    if (elapsed > 0) current.speed = (event.clientY - current.lastY) / elapsed;
    current.lastY = event.clientY;
    current.lastTime = event.timeStamp;
    element.style.transition = "none";
    element.style.visibility = "visible";
    element.style.height = `${Math.min(Math.max(current.startHeight - pulled, 0), fullHeight(element))}px`;
  };

  const release = () => {
    const current = drag.current;
    const element = body.current;
    drag.current = null;
    if (current === null || element === null || !current.hasMoved) return;
    wasDragged.current = true;
    const isFlick = Math.abs(current.speed) > FLICK_SPEED;
    const opens = isFlick ? current.speed < 0 : element.offsetHeight > fullHeight(element) / 2;
    if (opens === isExpanded) settle(element, isExpanded);
    else onExpandedChange(opens);
  };

  /** The browser ends a drag with a click, which isn't a tap. */
  const onClick = () => {
    if (!wasDragged.current) onExpandedChange(!isExpanded);
    wasDragged.current = false;
  };

  return { onPointerDown, onPointerMove, onPointerUp: release, onPointerCancel: release, onClick };
}
