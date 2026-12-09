"use client";

import { useEffect, type ReactNode, type RefObject } from "react";
import { cn } from "cn";

/** The look of a panel that is a list of options (Select, Combobox), on top of `panelClass`. */
export const optionListClass =
  "overflow-y-auto overscroll-contain rounded-lg p-1 shadow-[0_12px_32px_-12px_rgb(21_35_29/0.35),0_2px_6px_-2px_rgb(21_35_29/0.12)]";

/**
 * One row in an option list. The row the keyboard or pointer is on is tinted
 * and gets a pencil-yellow mark at its left edge.
 */
export function Option({
  id,
  index,
  active,
  selected,
  onActive,
  onPick,
  className,
  children,
}: {
  id: string;
  index: number;
  /** The keyboard or pointer is on this row. */
  active: boolean;
  /** Read out as the chosen one. */
  selected: boolean;
  onActive: (index: number) => void;
  onPick: (index: number) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <li
      id={id}
      data-index={index}
      role="option"
      aria-selected={selected}
      // Keeps focus on the field the list belongs to, so the keyboard keeps working after a click.
      onPointerDown={(event) => event.preventDefault()}
      onPointerMove={() => onActive(index)}
      onClick={() => onPick(index)}
      className={cn("relative flex cursor-pointer items-center rounded-md py-1.5 select-none", active && "bg-board/8", className)}
    >
      {children}
      {active ? <span aria-hidden className="absolute inset-y-2 left-0 w-0.75 rounded-full bg-pencil" /> : null}
    </li>
  );
}

/** Keeps the highlighted option in view as it moves through a long list. Scrolls the list only, not the page. */
export function useKeepOptionInView(listRef: RefObject<HTMLElement | null>, active: number, open: boolean) {
  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    if (!list || !row) return;
    // The list's own padding, so the first and last rows stop where they sit when the list is not scrolled.
    const padding = parseFloat(getComputedStyle(list).paddingTop) || 0;
    if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop - padding;
    else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight + padding;
  }, [listRef, open, active]);
}
