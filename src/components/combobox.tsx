"use client";

import { useCallback, useId, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "cn";

import { controlClass } from "@/components/control-class";
import { useField } from "@/components/form";
import { Option, optionListClass, useKeepOptionInView } from "@/components/option-list";
import { panelClass, useDismiss, usePanelPlacement } from "@/components/popover";

export type Suggestion = {
  /** What goes in the box when it is picked. */
  value: string;
  /** A short second line on the right, such as what is on hand or an address. */
  detail?: string;
};

const MAX_SHOWN = 8;

/**
 * A text box with our own suggestion list, in place of the browser's
 * `<datalist>`. Anything can be typed; the list only offers what matches, by
 * every word typed, so "bond long" finds "Bond paper, long". Inside a Field
 * it takes the Field's label, error and hint; on its own, give it an
 * `aria-label`.
 */
export function Combobox({
  id,
  name,
  value,
  onChange,
  suggestions,
  placeholder,
  "aria-label": ariaLabel,
}: {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: Suggestion[];
  placeholder?: string;
  "aria-label"?: string;
}) {
  const field = useField();
  const autoId = useId();
  const baseId = id ?? field?.control.id ?? autoId;
  const listId = `${baseId}-list`;

  // Asked to open (the box has focus). The list only shows while it also has something to offer.
  const [wanted, setWanted] = useState(false);
  const [active, setActive] = useState(-1);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const words = value.toLowerCase().split(/\s+/).filter(Boolean);
  const exact = suggestions.some((option) => option.value.toLowerCase() === value.trim().toLowerCase());
  const matches = suggestions
    .filter((option) => words.every((word) => option.value.toLowerCase().includes(word)))
    .slice(0, MAX_SHOWN);
  // Nothing to offer once the box already holds one of the suggestions exactly.
  const open = wanted && matches.length > 0 && !(exact && matches.length === 1);

  const close = useCallback(() => {
    setWanted(false);
    setActive(-1);
  }, []);
  useDismiss(rootRef, wanted, close);
  const placement = usePanelPlacement(inputRef, listRef, open, (list) => {
    // Deleting what was typed brings rows back, up to the most the list ever shows.
    const row = list.querySelector<HTMLElement>('[role="option"]');
    return row ? (Math.min(suggestions.length, MAX_SHOWN) - matches.length) * row.offsetHeight : 0;
  });
  useKeepOptionInView(listRef, active, open);

  const show = () => setWanted(true);

  function pick(index: number) {
    const option = matches[index];
    if (!option) return;
    onChange(option.value);
    close();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      show();
      setActive((index) => Math.min(matches.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
    } else if (event.key === "Enter") {
      // Enter picks the highlighted suggestion instead of sending the half-filled form.
      if (open && active >= 0) {
        event.preventDefault();
        pick(active);
      }
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      close();
    } else if (event.key === "Tab") {
      close();
    }
  }

  return (
    <div ref={rootRef} className="relative w-full">
      <input
        ref={inputRef}
        {...field?.control}
        id={baseId}
        name={name}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-label={ariaLabel}
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? `${baseId}-opt-${active}` : undefined}
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setActive(-1);
          show();
        }}
        onFocus={show}
        onClick={show}
        onKeyDown={onKeyDown}
        className={cn(controlClass, "h-10", open && "border-ring ring-3 ring-ring/25")}
      />

      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={ariaLabel ? `${ariaLabel}: suggestions` : "Suggestions"}
        hidden={!open}
        className={cn(panelClass(placement), optionListClass, "max-h-90 w-full")}
      >
        {matches.map((option, index) => (
          <Option
            key={`${option.value}-${index}`}
            id={`${baseId}-opt-${index}`}
            index={index}
            active={index === active}
            selected={index === active}
            onActive={setActive}
            onPick={pick}
            className="min-h-10 justify-between gap-3 pr-2.5 pl-3"
          >
            <Highlight text={option.value} words={words} />
            {option.detail ? (
              <span className="tabular max-w-[45%] shrink-0 truncate text-sm text-muted-foreground">{option.detail}</span>
            ) : null}
          </Option>
        ))}
      </ul>
    </div>
  );
}

/** The suggestion with the typed words in bold, so it is clear why it matched. */
function Highlight({ text, words }: { text: string; words: string[] }) {
  if (words.length === 0) return <span className="min-w-0 truncate">{text}</span>;
  const pattern = new RegExp(`(${words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return (
    <span className="min-w-0 truncate">
      {text.split(pattern).map((part, index) =>
        index % 2 === 1 ? (
          <strong key={index} className="font-bold text-board">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </span>
  );
}
