-- Fixes and hardening from the December 2026 code review.
--
--   1. Staff allowlist: being signed in is no longer enough. An account has to
--      be marked as staff (profiles.is_staff) before it can see or change
--      anything, so a stray sign-up can do nothing, and a person is removed by
--      unticking one box.
--   2. Sanity limits on quantities, costs, dates and text lengths, checked in
--      the database so they hold however a request arrives.
--   3. Delivery numbers keep working past 9999, and two people saving at once
--      get a clear message.
--   4. Editing an item no longer replaces its bigger units, so a price list
--      that is already open keeps pointing at the right rows.
--   5. Cost per unit keeps four decimals (a box of 12 for 100.00 is 8.3333
--      each), and the stock totals can no longer overflow.

-- ---------------------------------------------------------------------------
-- 1. Staff allowlist
-- ---------------------------------------------------------------------------

alter table public.profiles add column is_staff boolean not null default false;

-- Everyone who already has an account was created by the owner.
update public.profiles set is_staff = true;

-- True when the person making the request is signed in and marked as staff.
-- Runs with its owner's rights so the access rules can use it without the
-- caller needing to read profiles first.
create function public.is_staff() returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_staff);
$$;

revoke execute on function public.is_staff() from public, anon;
grant execute on function public.is_staff() to authenticated, service_role;

-- New accounts are staff only when created through the admin tools with
-- app_metadata {"staff": true} (scripts/create-user.mjs does this). A person
-- cannot set app_metadata for themselves. An account added in the Supabase
-- dashboard starts switched off: tick is_staff on its profiles row.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_username text := lower(trim(coalesce(new.raw_user_meta_data ->> 'username', '')));
begin
  if v_username = '' then
    v_username := left(regexp_replace(lower(split_part(new.email, '@', 1)), '[^a-z0-9._-]', '', 'g'), 30);
    if length(v_username) < 3 or v_username !~ '^[a-z0-9]' then
      v_username := 'user-' || left(new.id::text, 6);
    end if;
    if exists (select 1 from public.profiles where username = v_username) then
      v_username := left(v_username, 25) || '-' || left(new.id::text, 4);
    end if;
  end if;

  insert into public.profiles (id, email, username, full_name, is_staff)
  values (
    new.id,
    lower(new.email),
    v_username,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), v_username), 80),
    coalesce(new.raw_app_meta_data ->> 'staff', '') = 'true'
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Supabase writes app_metadata just after it creates the account, so the
-- staff mark is also picked up when it changes. It only reacts to a change in
-- the mark itself: unticking is_staff by hand stays unticked.
create function public.handle_user_staff_change() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.profiles
  set is_staff = coalesce(new.raw_app_meta_data ->> 'staff', '') = 'true'
  where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_staff_changed
  after update of raw_app_meta_data on auth.users
  for each row
  when ((old.raw_app_meta_data ->> 'staff') is distinct from (new.raw_app_meta_data ->> 'staff'))
  execute function public.handle_user_staff_change();

revoke execute on function public.handle_user_staff_change() from public, anon, authenticated;

-- Every access rule now asks "is this person staff?" instead of "is anyone
-- signed in?". The sub-select lets Postgres work the answer out once per
-- query instead of once per row.
alter policy "staff read profiles" on public.profiles using ((select public.is_staff()));
alter policy "staff read settings" on public.settings using ((select public.is_staff()));
alter policy "staff edit settings" on public.settings using ((select public.is_staff())) with check ((select public.is_staff()));
alter policy "staff read categories" on public.categories using ((select public.is_staff()));
alter policy "staff add categories" on public.categories with check ((select public.is_staff()));
alter policy "staff edit categories" on public.categories using ((select public.is_staff())) with check ((select public.is_staff()));
alter policy "staff delete categories" on public.categories using ((select public.is_staff()));
alter policy "staff read items" on public.items using ((select public.is_staff()));
alter policy "staff add items" on public.items with check ((select public.is_staff()));
alter policy "staff edit items" on public.items using ((select public.is_staff())) with check ((select public.is_staff()));
alter policy "staff read batches" on public.stock_batches using ((select public.is_staff()));
alter policy "staff read movements" on public.stock_movements using ((select public.is_staff()));
alter policy "staff read item units" on public.item_units using ((select public.is_staff()));
alter policy "staff add item units" on public.item_units with check ((select public.is_staff()));
alter policy "staff edit item units" on public.item_units using ((select public.is_staff())) with check ((select public.is_staff()));
alter policy "staff delete item units" on public.item_units using ((select public.is_staff()));
alter policy "staff read customers" on public.customers using ((select public.is_staff()));
alter policy "staff read delivery receipts" on public.delivery_receipts using ((select public.is_staff()));
alter policy "staff read delivery receipt lines" on public.delivery_receipt_lines using ((select public.is_staff()));

-- ---------------------------------------------------------------------------
-- 2. Limits on text, so nothing absurd can be stored
-- ---------------------------------------------------------------------------

-- Names end up in the price list spreadsheet, so they may not hold control
-- characters (tabs, line breaks) either.
alter table public.items
  add constraint items_name_sane check (char_length(name) <= 120 and name !~ '[[:cntrl:]]'),
  add constraint items_sku_sane check (char_length(sku) <= 40 and sku !~ '[[:cntrl:]]'),
  add constraint items_unit_sane check (char_length(unit) between 1 and 20 and unit !~ '[[:cntrl:]]'),
  add constraint items_notes_sane check (char_length(notes) <= 500);

alter table public.categories
  add constraint categories_name_sane check (char_length(name) between 1 and 40 and name !~ '[[:cntrl:]]');

alter table public.item_units
  add constraint item_units_name_sane check (char_length(name) <= 20 and name !~ '[[:cntrl:]]'),
  add constraint item_units_contains_sane check (contains <= 1000000),
  add constraint item_units_price_sane check (selling_price <= 10000000);

alter table public.items
  add constraint items_price_sane check (selling_price <= 10000000),
  add constraint items_reorder_sane check (reorder_level <= 1000000);

alter table public.stock_batches
  add constraint stock_batches_text_sane check (char_length(supplier) <= 120 and char_length(note) <= 300);

alter table public.stock_movements
  add constraint stock_movements_note_sane check (char_length(note) <= 300);

alter table public.customers
  add constraint customers_text_sane check (char_length(name) <= 120 and char_length(address) <= 200);

alter table public.delivery_receipts
  add constraint delivery_receipts_text_sane check (
    char_length(number) between 1 and 20
    and char_length(customer_name) <= 120
    and char_length(customer_address) <= 200
  );

alter table public.delivery_receipt_lines
  add constraint delivery_receipt_lines_sane check (
    char_length(description) <= 120
    and char_length(unit) between 1 and 20
    and quantity <= 1000000
    and unit_price <= 10000000
  );

alter table public.profiles
  add constraint profiles_full_name_sane check (char_length(full_name) between 1 and 80);

-- ---------------------------------------------------------------------------
-- 5. Cost per unit to four decimals, and totals that cannot overflow
-- ---------------------------------------------------------------------------

-- The two views read unit_cost, so they are dropped and rebuilt around the
-- change. Their definitions are the same as before except for the wider
-- number types in item_stock.
drop view public.item_stock;
drop view public.batch_ages;

alter table public.stock_batches alter column unit_cost type numeric(14, 4);
alter table public.stock_batches add constraint stock_batches_cost_sane check (unit_cost <= 10000000);
alter table public.stock_batches add constraint stock_batches_quantity_sane check (quantity_received <= 1000000);
alter table public.stock_batches add constraint stock_batches_date_sane check (received_on >= date '2000-01-01');

create view public.batch_ages with (security_invoker = true) as
select
  b.id,
  b.item_id,
  i.name as item_name,
  i.unit,
  i.is_archived,
  b.received_on,
  b.quantity_received,
  b.quantity_remaining,
  b.unit_cost,
  b.supplier,
  b.note,
  b.created_at,
  public.today() - b.received_on as age_days,
  case
    when public.today() - b.received_on >= s.old_after_days then 'old'
    when public.today() - b.received_on >= s.aging_after_days then 'aging'
    else 'new'
  end as age_band,
  b.quantity_remaining * coalesce(b.unit_cost, 0) as remaining_value
from public.stock_batches b
join public.items i on i.id = b.item_id
cross join public.settings s
where b.quantity_remaining > 0;

create view public.item_stock with (security_invoker = true) as
select
  i.id,
  i.name,
  i.sku,
  i.unit,
  i.category_id,
  c.name as category_name,
  i.selling_price,
  i.reorder_level,
  i.notes,
  i.is_archived,
  coalesce(sum(a.quantity_remaining), 0)::bigint as on_hand,
  coalesce(sum(a.quantity_remaining) filter (where a.age_band = 'old'), 0)::bigint as old_quantity,
  coalesce(sum(a.quantity_remaining) filter (where a.age_band = 'aging'), 0)::bigint as aging_quantity,
  round(coalesce(sum(a.remaining_value), 0), 2) as stock_value,
  min(a.received_on) as oldest_received_on,
  max(a.age_days) as oldest_age_days,
  count(a.id)::integer as open_batches,
  (i.reorder_level > 0 and coalesce(sum(a.quantity_remaining), 0) <= i.reorder_level) as is_low,
  c.parent_id as parent_category_id,
  p.name as parent_category_name,
  i.updated_at
from public.items i
left join public.categories c on c.id = i.category_id
left join public.categories p on p.id = c.parent_id
left join public.batch_ages a on a.item_id = i.id
group by i.id, c.name, c.parent_id, p.name;

grant select on public.batch_ages, public.item_stock to authenticated;

-- ---------------------------------------------------------------------------
-- 2 (continued). Stock in and stock out, with limits and the staff check
-- ---------------------------------------------------------------------------

create or replace function public.receive_stock(
  p_item_id uuid,
  p_quantity integer,
  p_received_on date default null,
  p_unit_cost numeric default null,
  p_supplier text default null,
  p_note text default null,
  p_reason text default 'delivery'
) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_batch uuid;
  v_date date := coalesce(p_received_on, public.today());
begin
  if not public.is_staff() then
    raise exception 'Sign in first.';
  end if;
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Enter a quantity above zero.';
  end if;
  if p_quantity > 1000000 then
    raise exception 'That quantity is too large. Enter at most 1,000,000 at a time.';
  end if;
  if p_unit_cost is not null and (p_unit_cost < 0 or p_unit_cost > 10000000) then
    raise exception 'Check the cost. It cannot be below zero or above 10,000,000.';
  end if;
  if not isfinite(v_date) or v_date < date '2000-01-01' then
    raise exception 'Check the date received.';
  end if;
  if v_date > public.today() then
    raise exception 'The date received cannot be in the future.';
  end if;
  if p_reason not in ('delivery', 'returned', 'recount') then
    raise exception 'Pick a reason for adding the stock.';
  end if;
  if not exists (select 1 from public.items where id = p_item_id and not is_archived) then
    raise exception 'That item is not in the list any more.';
  end if;

  insert into public.stock_batches
    (item_id, received_on, quantity_received, quantity_remaining, unit_cost, supplier, note, created_by)
  values
    (p_item_id, v_date, p_quantity, p_quantity, round(p_unit_cost, 4),
     nullif(trim(p_supplier), ''), nullif(trim(p_note), ''), auth.uid())
  returning id into v_batch;

  insert into public.stock_movements
    (item_id, batch_id, direction, reason, quantity, occurred_on, note, created_by)
  values
    (p_item_id, v_batch, 'in', p_reason, p_quantity, v_date, nullif(trim(p_note), ''), auth.uid());

  return v_batch;
end;
$$;

create or replace function public.remove_stock(
  p_item_id uuid,
  p_quantity integer,
  p_reason text,
  p_occurred_on date default null,
  p_note text default null,
  p_batch_id uuid default null
) returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_left integer := p_quantity;
  v_take integer;
  v_available bigint;
  v_unit text;
  v_date date := coalesce(p_occurred_on, public.today());
  b record;
begin
  if not public.is_staff() then
    raise exception 'Sign in first.';
  end if;
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Enter a quantity above zero.';
  end if;
  if not isfinite(v_date) or v_date < date '2000-01-01' then
    raise exception 'Check the date.';
  end if;
  if v_date > public.today() then
    raise exception 'The date cannot be in the future.';
  end if;
  if p_reason not in ('sold', 'damaged', 'disposed', 'given_away', 'lost', 'recount') then
    raise exception 'Pick a reason for taking the stock out.';
  end if;

  -- Locking the item makes two people taking out the same item wait their turn.
  select unit into v_unit from public.items where id = p_item_id for update;
  if not found then
    raise exception 'That item is not in the list any more.';
  end if;

  select coalesce(sum(quantity_remaining), 0) into v_available
  from public.stock_batches
  where item_id = p_item_id and (p_batch_id is null or id = p_batch_id);

  if v_available < p_quantity then
    if p_batch_id is null then
      raise exception 'Only % % in stock.', v_available, v_unit;
    else
      raise exception 'Only % % left in that delivery.', v_available, v_unit;
    end if;
  end if;

  for b in
    select id, quantity_remaining
    from public.stock_batches
    where item_id = p_item_id
      and quantity_remaining > 0
      and (p_batch_id is null or id = p_batch_id)
    order by received_on, created_at, id
  loop
    exit when v_left = 0;
    v_take := least(b.quantity_remaining, v_left);

    update public.stock_batches
    set quantity_remaining = quantity_remaining - v_take
    where id = b.id;

    insert into public.stock_movements
      (item_id, batch_id, direction, reason, quantity, occurred_on, note, created_by)
    values
      (p_item_id, b.id, 'out', p_reason, v_take, v_date, nullif(trim(p_note), ''), auth.uid());

    v_left := v_left - v_take;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Orders: numbers past 9999, clear messages for clashes, limits
-- ---------------------------------------------------------------------------

create or replace function public.create_delivery_receipt(
  p_customer_name text,
  p_customer_address text,
  p_delivered_on date,
  p_number text,
  p_lines jsonb
) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_receipt uuid;
  v_customer uuid;
  v_name text := trim(coalesce(p_customer_name, ''));
  v_address text := nullif(trim(coalesce(p_customer_address, '')), '');
  v_number text := nullif(trim(coalesce(p_number, '')), '');
  v_date date := coalesce(p_delivered_on, public.today());
  v_next bigint;
  v_line jsonb;
  v_position integer := 0;
  v_total numeric := 0;
  v_item uuid;
  v_item_name text;
begin
  if not public.is_staff() then
    raise exception 'Sign in first.';
  end if;
  if v_name = '' then
    raise exception 'Enter who the delivery is for.';
  end if;
  if char_length(v_name) > 120 or char_length(v_address) > 200 or char_length(v_number) > 20 then
    raise exception 'The customer name, address or delivery number is too long.';
  end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'Add at least one item to the receipt.';
  end if;
  if jsonb_array_length(p_lines) > 200 then
    raise exception 'A receipt can hold at most 200 lines. Split it into two orders.';
  end if;
  if not isfinite(v_date) or v_date < date '2000-01-01' then
    raise exception 'Check the date.';
  end if;
  if v_date > public.today() then
    raise exception 'The date cannot be in the future.';
  end if;

  -- The customer is remembered by name, so the next receipt can fill in the
  -- address. Done as one statement so two people adding the same new customer
  -- at the same moment both succeed.
  insert into public.customers as c (name, address)
  values (v_name, v_address)
  on conflict ((lower(name))) do update set address = coalesce(excluded.address, c.address)
  returning c.id into v_customer;

  if v_number is null then
    loop
      v_next := nextval('public.delivery_receipt_number_seq');
      -- Four digits while they fit (0001), the plain number after 9999.
      v_number := case when v_next < 10000 then lpad(v_next::text, 4, '0') else v_next::text end;
      exit when not exists (select 1 from public.delivery_receipts where number = v_number);
    end loop;
  end if;

  begin
    insert into public.delivery_receipts (number, customer_id, customer_name, customer_address, delivered_on, created_by)
    values (v_number, v_customer, v_name, v_address, v_date, auth.uid())
    returning id into v_receipt;
  exception when unique_violation then
    raise exception 'Delivery No. % is already used. Leave it empty to get the next number.', v_number;
  end;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_position := v_position + 1;
    v_item := (v_line ->> 'item_id')::uuid;

    insert into public.delivery_receipt_lines
      (receipt_id, position, item_id, description, unit, quantity, unit_price, stock_quantity)
    values (
      v_receipt,
      v_position,
      v_item,
      trim(v_line ->> 'description'),
      trim(v_line ->> 'unit'),
      (v_line ->> 'quantity')::numeric,
      (v_line ->> 'unit_price')::numeric,
      (v_line ->> 'stock_quantity')::integer
    );
    v_total := v_total + round((v_line ->> 'quantity')::numeric * (v_line ->> 'unit_price')::numeric, 2);

    if v_item is not null then
      begin
        perform public.remove_stock(
          v_item,
          (v_line ->> 'stock_quantity')::integer,
          'sold',
          v_date,
          'Delivery receipt ' || v_number || ', ' || v_name
        );
      exception when raise_exception then
        select name into v_item_name from public.items where id = v_item;
        raise exception '%: %', coalesce(v_item_name, trim(v_line ->> 'description')), sqlerrm;
      end;
    end if;
  end loop;

  update public.delivery_receipts set total = v_total where id = v_receipt;
  return v_receipt;
end;
$$;

create or replace function public.set_delivery_receipt_paid(p_receipt_id uuid, p_paid boolean)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'Sign in first.';
  end if;

  update public.delivery_receipts
  set
    paid_on = case when p_paid then coalesce(paid_on, public.today()) end,
    paid_by = case when p_paid then coalesce(paid_by, auth.uid()) end
  where id = p_receipt_id;

  if not found then
    raise exception 'That order was not found.';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Editing an item keeps its bigger units
-- ---------------------------------------------------------------------------

-- Before, every save deleted an item's units and added them again, giving
-- them new ids. Now a unit that is still listed is updated in place; only
-- removed ones are deleted and only new ones are added.
create or replace function public.set_item_units(p_item_id uuid, p_units jsonb) returns void
language plpgsql
set search_path = ''
as $$
declare
  v_units jsonb := coalesce(p_units, '[]'::jsonb);
begin
  delete from public.item_units u
  where u.item_id = p_item_id
    and not exists (
      select 1 from jsonb_array_elements(v_units) as wanted
      where lower(trim(wanted ->> 'name')) = lower(u.name)
    );

  update public.item_units u
  set
    name = trim(wanted ->> 'name'),
    contains = (wanted ->> 'contains')::integer,
    selling_price = (wanted ->> 'price')::numeric
  from jsonb_array_elements(v_units) as wanted
  where u.item_id = p_item_id
    and lower(trim(wanted ->> 'name')) = lower(u.name);

  insert into public.item_units (item_id, name, contains, selling_price)
  select p_item_id, trim(wanted ->> 'name'), (wanted ->> 'contains')::integer, (wanted ->> 'price')::numeric
  from jsonb_array_elements(v_units) as wanted
  where not exists (
    select 1 from public.item_units u
    where u.item_id = p_item_id and lower(u.name) = lower(trim(wanted ->> 'name'))
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- New functions get no access by default
-- ---------------------------------------------------------------------------

-- Postgres lets everyone run a new function unless told otherwise, and the
-- earlier per-schema setting could not take that away. This does, so a
-- function added later is closed until a migration grants it by name.
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
