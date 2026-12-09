"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useState, type RefObject } from "react";
import { cn } from "cn";

/** Air kept between an open panel and what it must not run into: the phone's bars, or the side of the screen. */
const EDGE_GAP = 16;

export type Placement = { side: "above" | "below"; align: "start" | "end" };

const BELOW: Placement = { side: "below", align: "start" };

/**
 * How much of the top and bottom of the screen the phone header and tab bar
 * take up. They are found by their `data-covers` mark and measured, because
 * the tab bar is taller on phones with a home indicator and neither bar is
 * there on a desktop.
 */
function coveredEdges() {
  let top = 0;
  let bottom = 0;
  for (const bar of document.querySelectorAll<HTMLElement>("[data-covers]")) {
    const rect = bar.getBoundingClientRect();
    if (rect.height === 0) continue;
    if (bar.dataset.covers === "top") top = Math.max(top, rect.bottom);
    else bottom = Math.max(bottom, window.innerHeight - rect.top);
  }
  return { top, bottom };
}

/**
 * A panel goes below its trigger, or above it when it would run under the
 * bottom of the screen and fits whole overhead (below the phone header). When
 * it fits neither way it stays below and the page is scrolled to show it. It
 * lines up with the trigger's right edge when it would spill off the right side.
 */
function placePanel(trigger: HTMLElement, width: number, height: number): Placement {
  const rect = trigger.getBoundingClientRect();
  const covered = coveredEdges();
  const below = window.innerHeight - covered.bottom - EDGE_GAP - rect.bottom;
  const above = rect.top - covered.top - EDGE_GAP;
  return {
    side: below < height && above >= height ? "above" : "below",
    align: rect.left + width > window.innerWidth - EDGE_GAP ? "end" : "start",
  };
}

/**
 * Decides where an open panel goes from its real size on screen, measured
 * before the browser paints it, so it never shows in the wrong place first.
 * The side is picked once per opening and kept, so the panel does not jump
 * about while it is in use.
 *
 * `canGrowBy` says how much taller the panel can still get while open (more
 * suggestions, a month with more weeks). Room is kept for that from the start.
 */
export function usePanelPlacement(
  triggerRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
  open: boolean,
  canGrowBy?: (panel: HTMLElement) => number,
): Placement {
  const [placed, setPlaced] = useState<Placement | null>(null);
  const growth = useEffectEvent((panel: HTMLElement) => canGrowBy?.(panel) ?? 0);

  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!open || !trigger || !panel) return;
    // offsetWidth and offsetHeight ignore the opening animation, which starts the panel slightly shrunk.
    setPlaced(placePanel(trigger, panel.offsetWidth, panel.offsetHeight + growth(panel)));
    return () => setPlaced(null);
  }, [open, triggerRef, panelRef]);

  // A panel that fits neither above nor below opened past the bottom of the screen: bring it into view.
  useEffect(() => {
    const panel = panelRef.current;
    if (!placed || !panel) return;
    const overflow = panel.getBoundingClientRect().bottom + EDGE_GAP - (window.innerHeight - coveredEdges().bottom);
    if (overflow > 0) window.scrollBy({ top: overflow, behavior: "smooth" });
  }, [placed, panelRef]);

  return placed ?? BELOW;
}

/** Floats a panel over the page, on the side and edge of its trigger that `usePanelPlacement` picked. */
export function panelClass(placement: Placement) {
  return cn(
    "pop-in absolute z-40 border border-input bg-white",
    placement.side === "above" ? "bottom-full mb-1.5 origin-bottom" : "top-full mt-1.5 origin-top",
    placement.align === "end" ? "right-0" : "left-0",
  );
}

/** Closes an open panel when someone presses outside it, or tabs out of it. */
export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    const onFocusIn = (event: FocusEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [ref, open, onClose]);
}
