"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { fromDbError, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();

/** One line as the order form sends it. Everything is re-checked here against the database. */
type SubmittedLine = {
  description?: unknown;
  itemId?: unknown;
  unitId?: unknown;
  unit?: unknown;
  quantity?: unknown;
  price?: unknown;
};

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** The same ceiling the database enforces. */
const MAX_LINES = 200;

/** Stands in for a lookup that had nothing to look up. */
const NO_ROWS = { data: [], error: null };

/**
 * Saves an order: writes the delivery receipt and takes its inventory items
 * out of stock in one step. Lines that are not inventory items are only
 * written on the receipt.
 */
export async function createOrder(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const customerName = text(formData, "customerName");
  const customerAddress = text(formData, "customerAddress");
  const number = text(formData, "number");
  const deliveredOn = text(formData, "deliveredOn");
  const errors: Record<string, string> = {};
  if (!customerName) errors.customerName = "Enter who the order is for.";
  else if (customerName.length > 120) errors.customerName = "Keep the name under 120 characters.";
  if (customerAddress.length > 200) errors.customerAddress = "Keep the address under 200 characters.";
  if (number.length > 20) errors.number = "Keep the delivery number under 20 characters.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveredOn)) errors.deliveredOn = "Pick a date.";

  let submitted: SubmittedLine[] = [];
  try {
    const parsed: unknown = JSON.parse(text(formData, "lines") || "[]");
    // Anything that is not a plain object is dropped, so a hand-made request cannot crash the checks below.
    if (Array.isArray(parsed)) {
      submitted = parsed.filter((line): line is SubmittedLine => typeof line === "object" && line !== null);
    }
  } catch {
    // Treated as an empty order below.
  }
  // Rows left completely blank are ignored.
  submitted = submitted.filter((line) => str(line.description) || str(line.quantity) || str(line.price));
  if (submitted.length === 0) errors.lines = "Add at least one item.";
  else if (submitted.length > MAX_LINES) errors.lines = `An order can hold at most ${MAX_LINES} lines. Split it into two orders.`;
  if (Object.keys(errors).length > 0) return { ok: false, fieldErrors: errors, message: "Check the highlighted fields." };

  const supabase = await createClient();

  // Units and multipliers come from the database, never from the browser.
  const itemIds = [...new Set(submitted.map((line) => str(line.itemId)).filter(Boolean))];
  // Lines that came without an item: their descriptions are looked up too, so
  // a line that names a stocked item cannot slip through as plain text.
  const typedNames = [...new Set(submitted.filter((line) => !str(line.itemId)).map((line) => str(line.description)).filter(Boolean))];
  const [itemsResult, unitsResult, namedResult] = await Promise.all([
    itemIds.length ? supabase.from("items").select("id, name, unit").in("id", itemIds) : NO_ROWS,
    itemIds.length ? supabase.from("item_units").select("id, item_id, name, contains").in("item_id", itemIds) : NO_ROWS,
    typedNames.length ? supabase.from("items").select("name").eq("is_archived", false).in("name", typedNames) : NO_ROWS,
  ]);
  // If a lookup fails the order must not go ahead: every line would look like
  // plain text and the order would be saved without taking anything off stock.
  if (itemsResult.error || unitsResult.error || namedResult.error) {
    return { ok: false, message: "The order could not be checked against the item list. Nothing was saved. Try again." };
  }
  const items = itemsResult.data as { id: string; name: string; unit: string }[];
  const units = unitsResult.data as { id: string; item_id: string; name: string; contains: number }[];
  const stockedNames = new Set((namedResult.data as { name: string }[]).map((row) => row.name));

  const lines = [];
  for (const [index, line] of submitted.entries()) {
    const where = `Line ${index + 1}`;
    const description = str(line.description);
    const quantityText = str(line.quantity);
    const priceText = str(line.price);
    if (!description) return lineError(`${where}: enter what the item is.`);
    if (description.length > 120) return lineError(`${where}: keep the description under 120 characters.`);
    if (!/^\d+(\.\d{1,2})?$/.test(priceText)) return lineError(`${where}: enter the unit price, like 35 or 35.50.`);

    const item = items.find((candidate) => candidate.id === str(line.itemId));
    if (item) {
      if (!/^\d+$/.test(quantityText) || Number(quantityText) < 1) {
        return lineError(`${where}: enter a whole number for the quantity of ${item.name}.`);
      }
      const unitId = str(line.unitId);
      const unit = unitId ? units.find((candidate) => candidate.id === unitId && candidate.item_id === item.id) : null;
      if (unitId && !unit) return lineError(`${where}: that unit was changed or removed. Reload the page and try again.`);
      lines.push({
        item_id: item.id,
        description,
        unit: unit?.name ?? item.unit,
        quantity: Number(quantityText),
        unit_price: Number(priceText),
        stock_quantity: Number(quantityText) * (unit?.contains ?? 1),
      });
    } else {
      if (!/^\d+(\.\d{1,2})?$/.test(quantityText) || Number(quantityText) <= 0) {
        return lineError(`${where}: enter the quantity, like 2 or 0.5.`);
      }
      if (str(line.itemId)) {
        return lineError(`${where}: that item is no longer in the item list. Remove the line and add it again.`);
      }
      if (stockedNames.has(description)) {
        return lineError(`${where}: "${description}" is in the item list. Pick it from the suggestions so it comes off stock.`);
      }
      const unit = str(line.unit);
      if (!unit) return lineError(`${where}: enter the unit, such as pc, set or kilo.`);
      if (unit.length > 20) return lineError(`${where}: keep the unit short, such as pc, set or kilo.`);
      lines.push({
        item_id: null,
        description,
        unit,
        quantity: Number(quantityText),
        unit_price: Number(priceText),
        stock_quantity: null,
      });
    }
  }

  const { data: id, error } = await supabase.rpc("create_delivery_receipt", {
    p_customer_name: customerName,
    p_customer_address: customerAddress,
    p_delivered_on: deliveredOn,
    p_number: number,
    p_lines: lines,
  });
  if (error) return fromDbError(error);

  revalidatePath("/", "layout");
  redirect(`/orders/${id}`);
}

function lineError(message: string): ActionResult {
  return { ok: false, message: "Check the items on the order.", fieldErrors: { lines: message } };
}

/** Marks an order paid (today) or back to unpaid. */
export async function setOrderPaid(id: string, paid: boolean): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_delivery_receipt_paid", { p_receipt_id: id, p_paid: paid });
  if (error) throw new Error(`Could not update the order: ${error.message}`);
  revalidatePath("/orders", "layout");
}
