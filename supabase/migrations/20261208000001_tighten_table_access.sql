-- Tighten who may touch the tables added after the first migration.
--
-- The first migration removed Supabase's automatic grants, but only from the
-- tables that existed then. Tables created later (item units, customers,
-- delivery receipts and their lines) quietly got the automatic grants back:
-- every privilege, for signed-out visitors too. Row security still hid every
-- row from anyone not signed in, so nothing was readable, but the grants were
-- far wider than the app needs. This puts them back to exactly what is used.

revoke all on public.item_units, public.customers, public.delivery_receipts, public.delivery_receipt_lines
  from anon, authenticated;
revoke all on sequence public.delivery_receipt_number_seq from anon, authenticated;

-- Staff edit an item's bigger units and their prices directly.
grant select, insert, update, delete on public.item_units to authenticated;

-- Customers and receipts are only read directly. They are written by
-- create_delivery_receipt and set_delivery_receipt_paid, which run with their
-- owner's rights and take the next delivery number themselves.
grant select on public.customers, public.delivery_receipts, public.delivery_receipt_lines to authenticated;

-- From here on, a new table, sequence or function gets no access until a
-- migration grants it by name.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon;
