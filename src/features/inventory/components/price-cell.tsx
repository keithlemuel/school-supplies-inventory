"use client";

import { useState } from "react";

import { TextInput } from "@/components/form";
import { Button } from "@/components/ui/button";
import { useFormAction } from "@/components/use-form-action";
import { money } from "@/lib/format";
import { setPrice } from "../actions";
import type { PriceLine } from "../price-list";

/**
 * A price on the price list that can be changed in place. On a phone (the
 * max-sm classes) the buttons and the box are taller, sized for a thumb, and
 * a long error wraps under the box instead of running off the screen.
 */
export function PriceCell({ line, label }: { line: PriceLine; label: string }) {
  const { state, pending, onSubmit, action } = useFormAction(setPrice);
  // Editing closes by itself once a save goes through and the stamp moves on.
  // `seen` is the result that was already on screen when the editor opened:
  // only a newer one is shown, so an old error does not greet a fresh edit.
  const [opened, setOpened] = useState<{ stamp: number | undefined; seen: unknown } | null>(null);
  const editing = opened !== null && opened.stamp === state.stamp;
  const error = opened && state !== opened.seen ? state.message : undefined;

  if (!editing) {
    return (
      <span className="flex items-center justify-end gap-1">
        <span className={`tabular ${line.price == null ? "text-muted-foreground" : "font-semibold"}`}>
          {line.price == null ? "No price" : money(line.price)}
        </span>
        <Button variant="ghost" size="sm" onClick={() => setOpened({ stamp: state.stamp, seen: state })} className="px-2 text-link max-sm:h-10 max-sm:px-3">
          {line.price == null ? "Set" : "Change"}
          <span className="sr-only"> price of {label}</span>
        </Button>
      </span>
    );
  }

  return (
    <form action={action} onSubmit={onSubmit} className="flex flex-col items-end gap-1">
      <span className="flex items-center gap-1.5">
        <input type="hidden" name="id" value={line.id} />
        <input type="hidden" name="kind" value={line.kind} />
        <span className="text-muted-foreground">₱</span>
        <TextInput
          name="price"
          defaultValue={line.price ?? ""}
          inputMode="decimal"
          autoComplete="off"
          autoFocus
          aria-label={`Price of ${label}`}
          aria-invalid={Boolean(error) || undefined}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpened(null);
          }}
          className="h-9 w-24 text-right max-sm:h-10"
        />
        <Button type="submit" size="sm" disabled={pending} className="max-sm:h-10">
          {pending ? "Saving…" : "Save"}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setOpened(null)} className="px-2 max-sm:h-10">
          Cancel
        </Button>
      </span>
      {error ? <span className="text-sm font-medium text-destructive max-sm:text-right max-sm:whitespace-normal">{error}</span> : null}
    </form>
  );
}
