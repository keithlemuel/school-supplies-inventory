import "server-only";

import { allRows } from "@/lib/supabase/all-rows";
import { createClient } from "@/lib/supabase/server";
import { categoryPath, type Category } from "./categories";
import type { ItemUnit } from "./units";

export type Settings = { agingAfterDays: number; oldAfterDays: number };

export async function getSettings(): Promise<Settings> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("settings")
    .select("aging_after_days, old_after_days")
    .single();
  if (error) throw new Error(`Could not load settings: ${error.message}`);
  return { agingAfterDays: data.aging_after_days, oldAfterDays: data.old_after_days };
}

export async function listCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await allRows((from, to) =>
    supabase.from("categories").select("id, name, parent_id", { count: "exact" }).order("name").order("id").range(from, to),
  );
  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return data;
}

const ITEM_COLUMNS =
  "id, name, sku, unit, category_id, category_name, selling_price, reorder_level, notes, is_archived, on_hand, old_quantity, aging_quantity, stock_value, oldest_received_on, oldest_age_days, open_batches, is_low, parent_category_id, parent_category_name, updated_at";

/** One row of the item_stock view. Views report every column as nullable; these never are. */
export type ItemStock = {
  id: string;
  name: string;
  sku: string | null;
  unit: string;
  categoryId: string | null;
  /** The full path when the item is in a subcategory: "Pens › Markers". */
  categoryName: string | null;
  sellingPrice: number | null;
  reorderLevel: number;
  notes: string | null;
  isArchived: boolean;
  onHand: number;
  oldQuantity: number;
  agingQuantity: number;
  stockValue: number;
  oldestReceivedOn: string | null;
  oldestAgeDays: number | null;
  openBatches: number;
  isLow: boolean;
  /** When the item was last saved. Sent back with an edit so a stale form cannot overwrite a newer one. */
  updatedAt: string;
};

type ItemStockRow = {
  id: string | null;
  name: string | null;
  sku: string | null;
  unit: string | null;
  category_id: string | null;
  category_name: string | null;
  selling_price: number | null;
  reorder_level: number | null;
  notes: string | null;
  is_archived: boolean | null;
  on_hand: number | null;
  old_quantity: number | null;
  aging_quantity: number | null;
  stock_value: number | null;
  oldest_received_on: string | null;
  oldest_age_days: number | null;
  open_batches: number | null;
  is_low: boolean | null;
  updated_at: string | null;
  parent_category_id: string | null;
  parent_category_name: string | null;
};

function toItem(row: ItemStockRow): ItemStock {
  return {
    id: row.id ?? "",
    name: row.name ?? "",
    sku: row.sku,
    unit: row.unit ?? "pc",
    categoryId: row.category_id,
    categoryName: categoryPath(row.parent_category_name, row.category_name),
    sellingPrice: row.selling_price,
    reorderLevel: row.reorder_level ?? 0,
    notes: row.notes,
    isArchived: row.is_archived ?? false,
    onHand: row.on_hand ?? 0,
    oldQuantity: row.old_quantity ?? 0,
    agingQuantity: row.aging_quantity ?? 0,
    stockValue: Number(row.stock_value ?? 0),
    oldestReceivedOn: row.oldest_received_on,
    oldestAgeDays: row.oldest_age_days,
    openBatches: row.open_batches ?? 0,
    isLow: row.is_low ?? false,
    updatedAt: row.updated_at ?? "",
  };
}

export type ItemFilter = { q?: string; category?: string; show?: "low" | "old" | "out" | "archived" };

/** How many items one page of a long list shows. */
export const ITEMS_PAGE_SIZE = 50;

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** The items that match a filter, in name order. The caller says which slice of them to read. */
function itemsQuery(supabase: Supabase, filter: ItemFilter) {
  // Characters that mean something in a filter expression are dropped from the search text.
  // Every word has to appear, in any order, so "ballpen blue" finds "Ballpen, blue".
  const words = (filter.q?.replace(/[%_,()*\\"]/g, " ").split(/\s+/).filter(Boolean) ?? []).slice(0, 6);

  let query = supabase
    .from("item_stock")
    .select(ITEM_COLUMNS, { count: "exact" })
    .eq("is_archived", filter.show === "archived")
    .order("name")
    // Two items can share a name; the id keeps their order fixed, so an item
    // cannot repeat or go missing between pages.
    .order("id");

  // Picking a main category also finds the items in its subcategories.
  if (filter.category && /^[0-9a-f-]{36}$/i.test(filter.category)) {
    query = query.or(`category_id.eq.${filter.category},parent_category_id.eq.${filter.category}`);
  }
  if (filter.show === "low") query = query.eq("is_low", true);
  if (filter.show === "old") query = query.gt("old_quantity", 0);
  if (filter.show === "out") query = query.eq("on_hand", 0);
  for (const word of words) {
    query = query.or(`name.ilike.%${word}%,sku.ilike.%${word}%`);
  }
  return query;
}

/** Every item that matches, in name order. Reads past Supabase's 1,000-row limit. */
export async function listItems(filter: ItemFilter = {}): Promise<ItemStock[]> {
  const supabase = await createClient();
  const { data, error } = await allRows((from, to) => itemsQuery(supabase, filter).range(from, to));
  if (error) throw new Error(`Could not load items: ${error.message}`);
  return data.map(toItem);
}

/**
 * One page of the items that match, with how many match in all. For screens
 * that list items, so a store with thousands of them loads only the page
 * being looked at. `page` in the answer is the page actually read.
 */
export async function listItemsPage(
  filter: ItemFilter = {},
  page = 1,
): Promise<{ rows: ItemStock[]; total: number; page: number }> {
  const supabase = await createClient();
  const read = (target: number) =>
    itemsQuery(supabase, filter).range((target - 1) * ITEMS_PAGE_SIZE, target * ITEMS_PAGE_SIZE - 1);

  let current = Math.max(1, Math.floor(page) || 1);
  let result = await read(current);

  // A page past the end, say from an old link or after items were archived,
  // comes back as an error or as nothing. Show the last page there is instead
  // of a dead end.
  if (current > 1 && (result.error?.code === "PGRST103" || result.data?.length === 0)) {
    current = 1;
    result = await read(1);
    const last = Math.ceil((result.count ?? 0) / ITEMS_PAGE_SIZE);
    if (!result.error && last > 1) {
      current = last;
      result = await read(last);
    }
  }

  if (result.error) throw new Error(`Could not load items: ${result.error.message}`);
  return { rows: result.data.map(toItem), total: result.count ?? result.data.length, page: current };
}

export async function getItem(id: string): Promise<ItemStock | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("item_stock").select(ITEM_COLUMNS).eq("id", id).maybeSingle();
  if (error) {
    // A malformed id in the address bar is the same as an item that does not exist.
    if (error.code === "22P02") return null;
    throw new Error(`Could not load the item: ${error.message}`);
  }
  return data ? toItem(data) : null;
}

export type Batch = {
  id: string;
  itemId: string;
  itemName: string;
  unit: string;
  receivedOn: string;
  quantityReceived: number;
  quantityRemaining: number;
  unitCost: number | null;
  supplier: string | null;
  ageDays: number;
  ageBand: "new" | "aging" | "old";
  remainingValue: number;
};

const BATCH_COLUMNS =
  "id, item_id, item_name, unit, received_on, quantity_received, quantity_remaining, unit_cost, supplier, age_days, age_band, remaining_value";

/**
 * Batches that still have stock, oldest first. Narrow to one item, to the
 * items on one page of a list (`itemIds`), or to archived-free shop-wide
 * lists. With `limit` only the oldest few are read; without it, all of them,
 * past Supabase's 1,000-row limit.
 */
export async function listOpenBatches(
  options: { itemId?: string; itemIds?: string[]; bands?: Batch["ageBand"][]; limit?: number } = {},
): Promise<Batch[]> {
  // The ids travel in the request's address, so this is for a page of items, not a whole store.
  if (options.itemIds?.length === 0) return [];
  const supabase = await createClient();
  const build = () => {
    let query = supabase
      .from("batch_ages")
      .select(BATCH_COLUMNS, { count: "exact" })
      .order("received_on")
      .order("created_at")
      .order("id");
    if (options.itemId) query = query.eq("item_id", options.itemId);
    else if (options.itemIds) query = query.in("item_id", options.itemIds);
    else query = query.eq("is_archived", false);
    if (options.bands) query = query.in("age_band", options.bands);
    return query;
  };

  const { data, error } = options.limit
    ? await build().limit(options.limit)
    : await allRows((from, to) => build().range(from, to));
  if (error) throw new Error(`Could not load stock batches: ${error.message}`);
  return (data ?? []).map((row) => ({
    id: row.id ?? "",
    itemId: row.item_id ?? "",
    itemName: row.item_name ?? "",
    unit: row.unit ?? "pc",
    receivedOn: row.received_on ?? "",
    quantityReceived: row.quantity_received ?? 0,
    quantityRemaining: row.quantity_remaining ?? 0,
    unitCost: row.unit_cost,
    supplier: row.supplier,
    ageDays: row.age_days ?? 0,
    ageBand: row.age_band === "old" || row.age_band === "aging" ? row.age_band : "new",
    remainingValue: Number(row.remaining_value ?? 0),
  }));
}

/** How many deliveries with stock left fall in one age band, without loading them. */
export async function countOpenBatches(band: Batch["ageBand"]): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("batch_ages")
    .select("id", { count: "exact", head: true })
    .eq("is_archived", false)
    .eq("age_band", band);
  if (error) throw new Error(`Could not count stock batches: ${error.message}`);
  return count ?? 0;
}

export type Movement = {
  id: string;
  itemId: string;
  itemName: string;
  unit: string;
  direction: "in" | "out";
  reason: string;
  quantity: number;
  occurredOn: string;
  note: string | null;
  by: string | null;
  batchReceivedOn: string | null;
};

const HISTORY_PAGE_SIZE = 50;

export async function listMovements(
  options: { itemId?: string; direction?: "in" | "out"; reason?: string; limit?: number; page?: number } = {},
): Promise<{ rows: Movement[]; hasMore: boolean }> {
  const supabase = await createClient();
  const limit = options.limit ?? HISTORY_PAGE_SIZE;
  const from = ((options.page ?? 1) - 1) * limit;

  let query = supabase
    .from("stock_movements")
    .select(
      "id, item_id, direction, reason, quantity, occurred_on, note, items(name, unit), profiles(full_name), stock_batches(received_on)",
    )
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    // Entries saved together share a timestamp; the id keeps their order
    // fixed, so a row cannot repeat or go missing between pages.
    .order("id")
    // One extra row tells us whether there is a next page.
    .range(from, from + limit);
  if (options.itemId) query = query.eq("item_id", options.itemId);
  if (options.direction) query = query.eq("direction", options.direction);
  if (options.reason) query = query.eq("reason", options.reason);

  const { data, error } = await query;
  if (error) throw new Error(`Could not load the stock history: ${error.message}`);
  const rows = data.slice(0, limit).map((row) => ({
    id: row.id,
    itemId: row.item_id,
    itemName: row.items?.name ?? "",
    unit: row.items?.unit ?? "pc",
    direction: row.direction === "in" ? ("in" as const) : ("out" as const),
    reason: row.reason,
    quantity: row.quantity,
    occurredOn: row.occurred_on,
    note: row.note,
    by: row.profiles?.full_name ?? null,
    batchReceivedOn: row.stock_batches?.received_on ?? null,
  }));
  return { rows, hasMore: data.length > limit };
}

/** The bigger units of every item (or of one item), smallest first, keyed by item id. */
export async function listUnitsByItem(itemId?: string): Promise<Map<string, ItemUnit[]>> {
  const supabase = await createClient();
  const { data, error } = await allRows((from, to) => {
    let query = supabase
      .from("item_units")
      .select("id, item_id, name, contains, selling_price", { count: "exact" })
      .order("contains")
      .order("id");
    if (itemId) query = query.eq("item_id", itemId);
    return query.range(from, to);
  });
  if (error) throw new Error(`Could not load item units: ${error.message}`);
  const byItem = new Map<string, ItemUnit[]>();
  for (const row of data) {
    const unit = { id: row.id, name: row.name, contains: row.contains, price: row.selling_price };
    byItem.set(row.item_id, [...(byItem.get(row.item_id) ?? []), unit]);
  }
  return byItem;
}

/** The short list the stock forms search through. */
export async function listItemOptions() {
  const [items, units] = await Promise.all([listItems(), listUnitsByItem()]);
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    sku: item.sku,
    unit: item.unit,
    onHand: item.onHand,
    oldestReceivedOn: item.oldestReceivedOn,
    units: (units.get(item.id) ?? []).map(({ id, name, contains }) => ({ id, name, contains })),
  }));
}
export type ItemOption = Awaited<ReturnType<typeof listItemOptions>>[number];
