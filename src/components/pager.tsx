import { cn } from "cn";

import { LinkButton } from "@/components/link-button";
import { buttonVariants } from "@/components/ui/button";
import { count } from "@/lib/format";

type PagerProps = {
  /** The page on screen, counting from 1. */
  page: number;
  /** The address of another page of the same list, with its search and filters kept. */
  hrefFor: (page: number) => string;
  /** Lists that run newest first say "Newer" and "Older" instead. */
  previousLabel?: string;
  nextLabel?: string;
} & (
  | { total: number; pageSize: number; noun: { one: string; many: string } }
  // Some lists only know whether there is another page, not how long they are.
  | { hasMore: boolean }
);

/**
 * The line under a long list: how much of it is showing, and the two buttons
 * that move through it. A list that fits on one page gets only its count, and
 * an empty one gets nothing.
 */
export function Pager({ page, hrefFor, previousLabel = "Previous", nextLabel = "Next", ...list }: PagerProps) {
  let summary: string;
  let hasNext: boolean;

  if ("total" in list) {
    const { total, pageSize, noun } = list;
    if (total === 0) return null;
    const things = `${count(total)} ${total === 1 ? noun.one : noun.many}`;
    if (total <= pageSize) return <p className="mt-2 text-sm text-muted-foreground">{things}</p>;
    const last = Math.min(page * pageSize, total);
    summary = `Showing ${count((page - 1) * pageSize + 1)}–${count(last)} of ${things}`;
    hasNext = last < total;
  } else {
    if (page === 1 && !list.hasMore) return null;
    summary = `Page ${count(page)}`;
    hasNext = list.hasMore;
  }

  return (
    <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="flex gap-2 max-sm:w-full">
        <Step href={page > 1 ? hrefFor(page - 1) : null}>{previousLabel}</Step>
        <Step href={hasNext ? hrefFor(page + 1) : null}>{nextLabel}</Step>
      </div>
      <p className="text-sm text-muted-foreground">{summary}</p>
    </nav>
  );
}

function Step({ href, children }: { href: string | null; children: string }) {
  // On a phone the two buttons share the full width and are tall enough for a thumb.
  const phone = "max-sm:h-10 max-sm:flex-1";
  // At either end of the list the button that leads nowhere stays, greyed out,
  // so the other one does not jump to a new spot between pages.
  if (!href) {
    return (
      <span
        role="link"
        aria-disabled="true"
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-50", phone)}
      >
        {children}
      </span>
    );
  }
  return (
    <LinkButton href={href} variant="outline" size="sm" className={phone}>
      {children}
    </LinkButton>
  );
}
