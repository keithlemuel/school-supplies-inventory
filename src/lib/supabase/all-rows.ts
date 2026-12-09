import type { PostgrestError } from "@supabase/supabase-js";

type Page<T> = { data: T[] | null; error: PostgrestError | null; count: number | null };

/**
 * Reads every row of a query, however many there are. Supabase hands back at
 * most 1,000 rows per request, so a single request silently drops the rest:
 * this keeps asking for the next slice until it has them all.
 *
 * `page` must build the query fresh each time, with `{ count: "exact" }` in
 * its select and an order that never ties (end with the id), then apply
 * `.range(from, to)`.
 */
export async function allRows<T>(
  page: (from: number, to: number) => PromiseLike<Page<T>>,
): Promise<{ data: T[]; error: PostgrestError | null }> {
  const SLICE = 1000;
  const rows: T[] = [];
  for (;;) {
    const { data, error, count } = await page(rows.length, rows.length + SLICE - 1);
    if (error) return { data: rows, error };
    rows.push(...(data ?? []));
    // Stop when the server says that is all of them, or it has nothing more to give.
    if (!data || data.length === 0 || count == null || rows.length >= count) {
      return { data: rows, error: null };
    }
  }
}
