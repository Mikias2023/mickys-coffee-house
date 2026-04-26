-- Optional: Row Level Security (RLS) policies
-- Run this ONLY if you have enabled RLS on your tables (or plan to).
--
-- Notes:
-- - This project currently uses the public anon key in the browser (no auth).
-- - These policies allow kiosk + dashboard functionality without requiring login.
-- - For a real shop deployment, protect /dashboard with auth and tighten policies.

-- PRODUCTS: anyone can read menu
alter table public.products enable row level security;

drop policy if exists "products_read_all" on public.products;
create policy "products_read_all"
on public.products
for select
to anon
using (true);

-- ORDERS: kiosk can create orders, dashboard can read + mark paid
alter table public.orders enable row level security;

drop policy if exists "orders_insert_from_kiosk" on public.orders;
create policy "orders_insert_from_kiosk"
on public.orders
for insert
to anon
with check (true);

drop policy if exists "orders_read_all" on public.orders;
create policy "orders_read_all"
on public.orders
for select
to anon
using (true);

drop policy if exists "orders_update_mark_paid" on public.orders;
create policy "orders_update_mark_paid"
on public.orders
for update
to anon
using (true)
with check (true);

