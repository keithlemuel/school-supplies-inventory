"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Search } from "lucide-react";
import { cn } from "cn";

import { controlClass } from "@/components/control-class";
import { useField } from "@/components/form";
import { Button } from "@/components/ui/button";
import { qty } from "@/lib/format";
import type { ItemOption } from "../queries";

/**
 * Type-to-find item chooser. The shop has more items than fit a dropdown, and
 * people know them by name, so this filters as they type. It goes inside a
 * Field, which gives it its label and its error.
 */
export function ItemPicker({
  items,
  value,
  onChange,
}: {
  items: ItemOption[];
  value: string;
  onChange: (id: string) => void;
}) {
  const field = useField();
  const autoId = useId();
  const id = field?.control.id ?? autoId;
  const pickedId = `${id}-picked`;
  const matchesId = `${id}-matches`;

  const [query, setQuery] = useState("");
  const selected = items.find((item) => item.id === value);
  const hasItem = Boolean(selected);

  // Picking an item swaps the search box for the picked item, and Change swaps
  // it back. Whatever was pressed is gone from the page at that moment, which
  // would leave keyboard focus nowhere, so it is handed to what took its
  // place: the Change button, or the search box.
  const searchRef = useRef<HTMLInputElement>(null);
  const changeRef = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (hasItem ? changeRef : searchRef).current?.focus();
  }, [hasItem]);

  function change(itemId: string) {
    moveFocus.current = true;
    onChange(itemId);
  }

  if (selected) {
    return (
      // The Field's label names the whole box here, since there is no text box
      // for it to point at. The box keeps the id the label points to.
      <div
        id={id}
        role="group"
        aria-labelledby={field?.labelId}
        className="flex items-center justify-between gap-3 rounded-md border border-input bg-white px-3 py-2"
      >
        <input type="hidden" name="itemId" value={selected.id} />
        <div id={pickedId} className="min-w-0">
          <p className="truncate font-semibold">{selected.name}</p>
          <p className="tabular text-sm text-muted-foreground">{qty(selected.onHand, selected.unit)} on hand</p>
        </div>
        <Button
          ref={changeRef}
          variant="outline"
          size="sm"
          // Read out after "Change", so landing here says which item was picked, and what is wrong with it if anything.
          aria-describedby={[pickedId, field?.control["aria-describedby"]].filter(Boolean).join(" ")}
          onClick={() => {
            setQuery("");
            change("");
          }}
        >
          Change
        </Button>
      </div>
    );
  }

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = items
    .filter((item) => {
      const haystack = `${item.name} ${item.sku ?? ""}`.toLowerCase();
      return words.every((word) => haystack.includes(word));
    })
    .slice(0, 8);

  return (
    <div>
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={searchRef}
          {...field?.control}
          id={id}
          type="search"
          autoComplete="off"
          placeholder="Type an item name or code"
          aria-controls={matchesId}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // Enter picks the top match instead of sending the half-filled form.
            if (event.key === "Enter") {
              event.preventDefault();
              if (matches[0]) change(matches[0].id);
            }
          }}
          className={cn(controlClass, "h-10 pl-10")}
        />
      </div>
      <ul id={matchesId} className="mt-1.5 max-h-72 overflow-y-auto rounded-md border bg-white">
        {matches.map((item) => (
          <li key={item.id} className="border-b last:border-b-0">
            <button
              type="button"
              onClick={() => change(item.id)}
              className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left outline-none hover:bg-muted focus-visible:bg-muted"
            >
              <span className="min-w-0 truncate font-medium">{item.name}</span>
              <span className="tabular shrink-0 text-sm text-muted-foreground">{qty(item.onHand, item.unit)}</span>
            </button>
          </li>
        ))}
        {matches.length === 0 ? (
          <li className="px-3 py-3 text-sm text-muted-foreground">
            {items.length === 0 ? "No items yet. Add your first item before recording stock." : "No item matches that. Check the spelling, or add it as a new item."}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
