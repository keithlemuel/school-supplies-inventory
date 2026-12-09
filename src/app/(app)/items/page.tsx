import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { cn } from "cn";

import { AgeBadge } from "@/components/age";
import { controlClass } from "@/components/control-class";
import { Empty } from "@/components/empty";
import { LinkButton } from "@/components/link-button";
import { PageHeader } from "@/components/page-header";
import { PageBoundary } from "@/components/page-boundary";
import { Pager } from "@/components/pager";
import { Select } from "@/components/select";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/features/auth/session";
import { categoryOptions, categorySelectOptions } from "@/features/inventory/categories";
import {
  ITEMS_PAGE_SIZE,
  listCategories,
  listItemsPage,
  listOpenBatches,
  type Batch,
  type ItemFilter,
} from "@/features/inventory/queries";
import { count, date, money, qty } from "@/lib/format";

export const metadata: Metadata = { title: "Items" };

const SHOW: { key: ItemFilter["show"]; label: string }[] = [
  { key: undefined, label: "All items" },
  { key: "low", label: "Running low" },
  { key: "old", label: "Has old stock" },
  { key: "out", label: "Out of stock" },
  { key: "archived", label: "Archived" },
];

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

async function Content({ searchParams }: PageProps<"/items">) {
  await getCurrentUser();
  const params = await searchParams;
  const q = one(params.q).trim();
  const category = one(params.category);
  const show = SHOW.find((option) => option.key === one(params.show))?.key;
  const requestedPage = Math.max(1, Number.parseInt(one(params.page), 10) || 1);

  const [categories, { rows: items, total, page }] = await Promise.all([
    listCategories(),
    listItemsPage({ q, category, show }, requestedPage),
  ]);
  // Only the deliveries of the items on this page: a big store has far too many to load them all.
  const batches = await listOpenBatches({ itemIds: items.map((item) => item.id) });
  // What is left of each delivery, per item, oldest first.
  const deliveries = new Map<string, Batch[]>();
  for (const batch of batches) {
    deliveries.set(batch.itemId, [...(deliveries.get(batch.itemId) ?? []), batch]);
  }
  const filtered = Boolean(q || category || show);

  // Changing the search or a filter starts again from the first page; only the pager passes a page.
  const hrefFor = (key: ItemFilter["show"], target = 1) => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (category) next.set("category", category);
    if (key) next.set("show", key);
    if (target > 1) next.set("page", String(target));
    const query = next.toString();
    return query ? `/items?${query}` : "/items";
  };

  return (
    <>
      <PageHeader
        title="Items"
        description="Everything the store sells. On hand is split by delivery, so you can see how much is left from the older stock and how much is new."
        actions={
          <LinkButton href="/items/new">
            <Plus /> Add item
          </LinkButton>
        }
      />

      <form className="flex flex-wrap gap-2">
        {show ? <input type="hidden" name="show" value={show} /> : null}
        <div className="relative min-w-52 flex-1 sm:max-w-sm">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Find an item by name or code"
            aria-label="Find an item by name or code"
            className={cn(controlClass, "h-10 pl-10")}
          />
        </div>
        <Select
          // Keyed on the value so the dropdown follows the address bar when a link changes the filter.
          key={category}
          name="category"
          defaultValue={category}
          aria-label="Category"
          options={categorySelectOptions(categoryOptions(categories), "All categories")}
          className="w-auto min-w-40"
        />
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

      <nav aria-label="Filter items" className="mt-3 flex flex-wrap gap-1.5">
        {SHOW.map((option) => {
          const active = option.key === show;
          return (
            <Link
              key={option.label}
              href={hrefFor(option.key)}
              aria-current={active ? "true" : undefined}
              className={cn(
                "flex h-8 items-center rounded-full border px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/40",
                active ? "border-board bg-board text-white" : "border-input bg-white hover:bg-muted",
              )}
            >
              {option.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-5">
        {items.length === 0 ? (
          filtered ? (
            <Empty title="No items match" action={<LinkButton href="/items" variant="outline">Clear search and filters</LinkButton>}>
              Try a shorter name, or clear the filters.
            </Empty>
          ) : (
            <Empty title="No items yet" action={<LinkButton href="/items/new">Add your first item</LinkButton>}>
              Add each thing you sell once. After that you only record stock going in and out.
            </Empty>
          )
        ) : (
          // One table for every screen. On a phone (below sm) the header row is
          // hidden and each row is laid out as a card instead, so nothing has
          // to scroll sideways; the max-sm classes are that phone layout.
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full text-left text-[0.95rem] max-sm:block">
              <thead className="border-b text-sm text-muted-foreground max-sm:hidden">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Item</th>
                  <th className="px-4 py-2.5 text-right font-semibold">On hand</th>
                  <th className="px-4 py-2.5 font-semibold">Left from each delivery</th>
                  <th className="hidden px-4 py-2.5 text-right font-semibold md:table-cell">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y max-sm:block">
                {items.map((item) => {
                  const itemDeliveries = deliveries.get(item.id) ?? [];
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-muted/50 max-sm:relative max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-x-3 max-sm:gap-y-2 max-sm:px-4 max-sm:py-3"
                    >
                      <td className="px-4 py-3 max-sm:block max-sm:p-0 max-sm:wrap-anywhere">
                        {/* On a phone the link covers the whole card, so a tap anywhere on it opens the item. */}
                        <Link
                          href={`/items/${item.id}`}
                          className="font-semibold underline-offset-4 outline-none hover:underline focus-visible:underline max-sm:after:absolute max-sm:after:inset-0"
                        >
                          {item.name}
                        </Link>
                        <span className="block text-sm text-muted-foreground">
                          {[item.categoryName, item.sku].filter(Boolean).join(", ") || "No category"}
                        </span>
                      </td>
                      <td className="tabular px-4 py-3 text-right whitespace-nowrap max-sm:block max-sm:p-0">
                        <span className={cn("block font-bold", item.onHand === 0 && "text-old")}>{qty(item.onHand, item.unit)}</span>
                        {item.isLow ? <span className="block text-sm font-semibold text-aging">Running low</span> : null}
                      </td>
                      <td
                        className={cn(
                          "px-4 py-3 whitespace-nowrap max-sm:col-span-2 max-sm:block max-sm:p-0",
                          // A card with nothing in stock skips this part rather than showing a dash.
                          itemDeliveries.length === 0 && "max-sm:hidden",
                        )}
                      >
                        <span className="mb-1 block text-sm text-muted-foreground sm:hidden">Left from each delivery</span>
                        <DeliverySplit batches={itemDeliveries} />
                      </td>
                      <td className="tabular hidden px-4 py-3 text-right whitespace-nowrap max-sm:col-span-2 max-sm:block max-sm:p-0 max-sm:text-left md:table-cell">
                        <span className="text-sm text-muted-foreground sm:hidden">Price </span>
                        {money(item.sellingPrice)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager
          page={page}
          total={total}
          pageSize={ITEMS_PAGE_SIZE}
          noun={{ one: "item", many: "items" }}
          hrefFor={(target) => hrefFor(show, target)}
        />
      </div>
    </>
  );
}

/** "20 from Aug 14, 50 from Nov 22": the older stock first, then the newer. */
function DeliverySplit({ batches }: { batches: Batch[] }) {
  if (batches.length === 0) return <span className="text-muted-foreground">—</span>;
  const shown = batches.slice(0, 3);
  const more = batches.length - shown.length;
  return (
    <ul className="flex flex-col gap-1">
      {shown.map((batch) => (
        <li key={batch.id} className="flex items-center gap-2">
          <span className="tabular min-w-10 text-right font-semibold">{count(batch.quantityRemaining)}</span>
          <span className="tabular text-sm text-muted-foreground">from {date(batch.receivedOn)}</span>
          <AgeBadge band={batch.ageBand} className="h-5 px-1.5" />
        </li>
      ))}
      {more > 0 ? (
        <li className="text-sm text-muted-foreground">
          and {more} newer {more === 1 ? "delivery" : "deliveries"}
        </li>
      ) : null}
    </ul>
  );
}

export default function ItemsPage(props: PageProps<"/items">) {
  return (
    <PageBoundary>
      <Content {...props} />
    </PageBoundary>
  );
}
