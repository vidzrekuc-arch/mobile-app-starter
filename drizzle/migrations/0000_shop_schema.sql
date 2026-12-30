
create type public.app_role as enum ('admin', 'staff');

-- ---------- people ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  email text,
  active boolean not null default false,
  can_process_returns boolean not null default false,
  can_give_discounts boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- ---------- settings and location ----------
create table public.business_settings (
  id boolean primary key default true check (id),
  shop_name text not null default 'Kasa Mobile',
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  receipt_prefix text not null default 'KM',
  receipt_footer text not null default 'Thank you for your purchase.',
  return_policy text not null default 'Goods can be returned within 7 days with this receipt, in original condition. Warranty covers manufacturer faults only.',
  tax_enabled boolean not null default false,
  tax_name text not null default 'VAT',
  tax_rate numeric(5,2) not null default 0 check (tax_rate >= 0 and tax_rate <= 100),
  allow_credit_sales boolean not null default false,
  session_hours integer not null default 10 check (session_hours between 1 and 24),
  updated_at timestamptz not null default now()
);
insert into public.business_settings (id) values (true);

create table public.shop_locations (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Main shop',
  latitude double precision,
  longitude double precision,
  radius_m integer not null default 100 check (radius_m between 20 and 2000),
  network_ip text,
  enforce_network boolean not null default false,
  access_code text,
  access_code_expires_at timestamptz,
  updated_at timestamptz not null default now()
);
insert into public.shop_locations (name) values ('Main shop');

create table public.employee_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  success boolean not null,
  method text not null check (method in ('gps', 'code')),
  reason text,
  distance_m integer,
  ip text,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz
);
create index employee_sessions_user_idx on public.employee_sessions (user_id, created_at desc);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles r join public.profiles p on p.id = r.user_id
                 where r.user_id = auth.uid() and r.role = 'admin' and p.active)
$$;

create or replace function public.can_operate()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.active)
     and (public.has_role(auth.uid(), 'admin')
       or (public.has_role(auth.uid(), 'staff') and exists (
            select 1 from public.employee_sessions s
            where s.user_id = auth.uid() and s.success and s.revoked_at is null and s.expires_at > now())))
$$;

-- ---------- catalogue ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);
insert into public.categories (name, sort_order) values
  ('Android Phones', 1), ('iPhones', 2), ('Tablets and iPads', 3), ('Laptops and Computers', 4),
  ('Phone Accessories', 5), ('Computer Accessories', 6), ('Smartwatches', 7), ('Audio Devices', 8),
  ('Chargers and Cables', 9), ('Other Electronics', 10);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_person text not null default '',
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  brand text not null default '',
  model text not null default '',
  category_id uuid not null references public.categories(id),
  description text not null default '',
  image_url text,
  purchase_price numeric(12,2) not null default 0 check (purchase_price >= 0),
  selling_price numeric(12,2) not null default 0 check (selling_price >= 0),
  wholesale_price numeric(12,2) check (wholesale_price >= 0),
  barcode text unique,
  sku text not null unique,
  quantity integer not null default 0 check (quantity >= 0),
  min_stock integer not null default 1 check (min_stock >= 0),
  supplier_id uuid references public.suppliers(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'inactive')),
  warranty_days integer not null default 0 check (warranty_days >= 0),
  storage text not null default '',
  colour text not null default '',
  ram text not null default '',
  condition text not null default 'new' check (condition in ('new', 'used', 'refurbished')),
  track_serial boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category_id);
create index products_supplier_idx on public.products (supplier_id);
create index products_name_idx on public.products (lower(name));

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null unique,
  email text not null default '',
  address text not null default '',
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index customers_name_idx on public.customers (lower(full_name));

create table public.stock_receipts (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid references public.suppliers(id) on delete set null,
  reference text not null default '',
  notes text not null default '',
  total_cost numeric(14,2) not null default 0,
  amount_paid numeric(14,2) not null default 0,
  created_by uuid not null default auth.uid(),
  received_at timestamptz not null default now()
);
create index stock_receipts_supplier_idx on public.stock_receipts (supplier_id, received_at desc);

create table public.stock_receipt_items (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references public.stock_receipts(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity integer not null check (quantity > 0),
  unit_cost numeric(12,2) not null check (unit_cost >= 0)
);
create index stock_receipt_items_receipt_idx on public.stock_receipt_items (receipt_id);
create index stock_receipt_items_product_idx on public.stock_receipt_items (product_id);

create sequence public.receipt_no_seq;

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  receipt_no text not null unique,
  client_ref uuid not null unique,
  customer_id uuid references public.customers(id),
  employee_id uuid not null references public.profiles(id),
  subtotal numeric(14,2) not null,
  discount numeric(14,2) not null default 0,
  tax numeric(14,2) not null default 0,
  total numeric(14,2) not null,
  amount_paid numeric(14,2) not null default 0,
  balance numeric(14,2) not null default 0,
  refunded_total numeric(14,2) not null default 0,
  status text not null default 'completed' check (status in ('completed', 'partially_refunded', 'refunded', 'cancelled')),
  cancel_reason text,
  cancelled_at timestamptz,
  cancelled_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index sales_employee_idx on public.sales (employee_id, created_at desc);
create index sales_customer_idx on public.sales (customer_id, created_at desc);
create index sales_created_idx on public.sales (created_at desc);

create table public.product_serial_numbers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  imei1 text check (imei1 ~ '^[0-9]{15}$'),
  imei2 text check (imei2 ~ '^[0-9]{15}$'),
  serial_number text,
  colour text not null default '',
  storage text not null default '',
  purchase_price numeric(12,2) not null default 0,
  selling_price numeric(12,2),
  supplier_id uuid references public.suppliers(id) on delete set null,
  receipt_id uuid references public.stock_receipts(id) on delete set null,
  warranty_days integer not null default 0,
  status text not null default 'in_stock' check (status in ('in_stock', 'reserved', 'sold', 'returned', 'defective', 'under_repair')),
  sale_id uuid references public.sales(id) on delete set null,
  sold_at timestamptz,
  received_at timestamptz not null default now(),
  check (imei1 is not null or serial_number is not null),
  check (imei2 is null or imei2 <> imei1)
);
create unique index psn_imei1_key on public.product_serial_numbers (imei1) where imei1 is not null;
create unique index psn_imei2_key on public.product_serial_numbers (imei2) where imei2 is not null;
create unique index psn_serial_key on public.product_serial_numbers (product_id, serial_number) where serial_number is not null;
create index psn_product_status_idx on public.product_serial_numbers (product_id, status);
create index psn_sale_idx on public.product_serial_numbers (sale_id);
create index psn_supplier_idx on public.product_serial_numbers (supplier_id);
create index psn_receipt_idx on public.product_serial_numbers (receipt_id);

create table public.unit_events (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.product_serial_numbers(id) on delete cascade,
  event text not null,
  from_status text,
  to_status text not null,
  note text not null default '',
  sale_id uuid references public.sales(id) on delete set null,
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index unit_events_unit_idx on public.unit_events (unit_id, created_at desc);
create index unit_events_sale_idx on public.unit_events (sale_id);

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid not null references public.products(id),
  unit_id uuid references public.product_serial_numbers(id),
  product_name text not null,
  imei text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null,
  unit_cost numeric(12,2) not null,
  discount numeric(12,2) not null default 0,
  line_total numeric(14,2) not null,
  warranty_days integer not null default 0,
  returned_qty integer not null default 0
);
create index sale_items_sale_idx on public.sale_items (sale_id);
create index sale_items_product_idx on public.sale_items (product_id);
create index sale_items_unit_idx on public.sale_items (unit_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  method text not null check (method in ('cash', 'mtn_momo', 'telecel_cash', 'at_money', 'bank_transfer', 'card')),
  amount numeric(14,2) not null check (amount > 0),
  reference text not null default '',
  received_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create index payments_sale_idx on public.payments (sale_id);
create index payments_received_by_idx on public.payments (received_by);
create index payments_created_idx on public.payments (created_at);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id),
  customer_id uuid references public.customers(id),
  reason text not null,
  refund_amount numeric(14,2) not null default 0,
  refund_method text not null default 'cash',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  requested_by uuid not null references public.profiles(id),
  decided_by uuid references public.profiles(id),
  decided_at timestamptz,
  decision_note text not null default '',
  created_at timestamptz not null default now()
);
create index refunds_sale_idx on public.refunds (sale_id);
create index refunds_requested_by_idx on public.refunds (requested_by, created_at desc);
create index refunds_customer_idx on public.refunds (customer_id);

create table public.refund_items (
  id uuid primary key default gen_random_uuid(),
  refund_id uuid not null references public.refunds(id) on delete cascade,
  sale_item_id uuid not null references public.sale_items(id),
  product_id uuid not null references public.products(id),
  unit_id uuid references public.product_serial_numbers(id),
  quantity integer not null check (quantity > 0),
  amount numeric(14,2) not null,
  condition text not null check (condition in ('resalable', 'needs_inspection', 'defective')),
  inspected_at timestamptz,
  restocked boolean not null default false,
  inspection_note text not null default ''
);
create index refund_items_refund_idx on public.refund_items (refund_id);
create index refund_items_sale_item_idx on public.refund_items (sale_item_id);
create index refund_items_product_idx on public.refund_items (product_id);
create index refund_items_unit_idx on public.refund_items (unit_id);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  unit_id uuid references public.product_serial_numbers(id) on delete set null,
  type text not null check (type in ('received', 'sold', 'customer_return', 'supplier_return', 'damaged', 'adjustment', 'reserved', 'cancelled_sale')),
  quantity integer not null,
  balance_after integer not null,
  reason text not null,
  sale_id uuid references public.sales(id) on delete set null,
  receipt_id uuid references public.stock_receipts(id) on delete set null,
  refund_id uuid references public.refunds(id) on delete set null,
  user_id uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create index stock_movements_product_idx on public.stock_movements (product_id, created_at desc);
create index stock_movements_created_idx on public.stock_movements (created_at desc);
create index stock_movements_unit_idx on public.stock_movements (unit_id);
create index stock_movements_sale_idx on public.stock_movements (sale_id);
create index stock_movements_receipt_idx on public.stock_movements (receipt_id);
create index stock_movements_refund_idx on public.stock_movements (refund_id);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('rent', 'electricity', 'internet', 'transport', 'salaries', 'repairs', 'packaging', 'other')),
  amount numeric(14,2) not null check (amount > 0),
  expense_date date not null default current_date,
  description text not null default '',
  payment_method text not null default 'cash',
  recorded_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);
create index expenses_date_idx on public.expenses (expense_date desc);
create index expenses_recorded_by_idx on public.expenses (recorded_by);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  title text not null,
  body text not null default '',
  entity text,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_created_idx on public.notifications (created_at desc);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);
create index activity_logs_created_idx on public.activity_logs (created_at desc);
create index activity_logs_user_idx on public.activity_logs (user_id, created_at desc);

-- ---------- grants ----------
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage on sequence public.receipt_no_seq to service_role;

-- ---------- row level security ----------
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

create policy "read own profile or admin" on public.profiles for select to authenticated
  using ((select public.is_admin()) or id = (select auth.uid()));
create policy "admin updates profiles" on public.profiles for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "read own role or admin" on public.user_roles for select to authenticated
  using ((select public.is_admin()) or user_id = (select auth.uid()));

create policy "verified people read settings" on public.business_settings for select to authenticated
  using ((select public.can_operate()));
create policy "admin updates settings" on public.business_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admin reads location" on public.shop_locations for select to authenticated
  using ((select public.is_admin()));
create policy "admin updates location" on public.shop_locations for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "read own sessions or admin" on public.employee_sessions for select to authenticated
  using ((select public.is_admin()) or user_id = (select auth.uid()));

create policy "verified people read categories" on public.categories for select to authenticated
  using ((select public.can_operate()));
create policy "admin adds categories" on public.categories for insert to authenticated
  with check ((select public.is_admin()));
create policy "admin edits categories" on public.categories for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "verified people read customers" on public.customers for select to authenticated
  using ((select public.can_operate()));
create policy "verified people add customers" on public.customers for insert to authenticated
  with check ((select public.can_operate()));
create policy "verified people edit customers" on public.customers for update to authenticated
  using ((select public.can_operate())) with check ((select public.can_operate()));

create policy "read own sales or admin" on public.sales for select to authenticated
  using ((select public.is_admin()) or (employee_id = (select auth.uid()) and (select public.can_operate())));

create policy "read payments of own sales or admin" on public.payments for select to authenticated
  using ((select public.is_admin()) or ((select public.can_operate())
    and sale_id in (select id from public.sales where employee_id = (select auth.uid()))));

create policy "read own refunds or admin" on public.refunds for select to authenticated
  using ((select public.is_admin()) or (requested_by = (select auth.uid()) and (select public.can_operate())));

-- admin-only tables: read
do $$
declare t text;
begin
  foreach t in array array['suppliers','products','product_serial_numbers','unit_events','stock_receipts',
    'stock_receipt_items','stock_movements','sale_items','refund_items','expenses','notifications','activity_logs'] loop
    execute format('create policy "admin reads" on public.%I for select to authenticated using ((select public.is_admin()))', t);
  end loop;
  -- admin-only tables the owner edits directly
  foreach t in array array['suppliers','products','expenses'] loop
    execute format('create policy "admin inserts" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "admin updates" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "admin deletes" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;
create policy "admin marks notifications" on public.notifications for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.can_operate() from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.can_operate() to authenticated, service_role;

-- ---------- sign-up: the first account becomes the owner ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare first_admin boolean;
begin
  perform pg_advisory_xact_lock(884201);
  first_admin := not exists (select 1 from public.user_roles where role = 'admin');
  insert into public.profiles (id, full_name, email, active)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), new.email, first_admin);
  if first_admin then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- stock cannot change silently ----------
create or replace function public.guard_product_stock()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.quantity := 0;
  elsif new.quantity is distinct from old.quantity and coalesce(current_setting('app.stock_op', true), '') <> '1' then
    raise exception 'Stock can only change through a recorded stock movement';
  end if;
  if tg_op = 'UPDATE' then
    if new.track_serial is distinct from old.track_serial and old.quantity <> 0 then
      raise exception 'Clear the stock before changing how this product is tracked';
    end if;
    new.updated_at := now();
  end if;
  return new;
end $$;
create trigger products_guard before insert or update on public.products
  for each row execute function public.guard_product_stock();

-- ---------- audit trail for records the owner edits directly ----------
create or replace function public.audit_row()
returns trigger language plpgsql security definer set search_path = public as $$
declare o jsonb; n jsonb;
begin
  if coalesce(current_setting('app.stock_op', true), '') = '1' then return null; end if;
  if tg_op <> 'INSERT' then o := to_jsonb(old) - 'access_code'; end if;
  if tg_op <> 'DELETE' then n := to_jsonb(new) - 'access_code'; end if;
  insert into public.activity_logs (user_id, action, entity, entity_id, old_value, new_value)
  values (auth.uid(), lower(tg_op), tg_table_name, coalesce(n ->> 'id', o ->> 'id'), o, n);
  return null;
end $$;
revoke execute on function public.audit_row() from public, anon, authenticated;
do $$
declare t text;
begin
  foreach t in array array['products','suppliers','expenses','business_settings','shop_locations','profiles','categories','customers'] loop
    execute format('create trigger audit_%I after insert or update or delete on public.%I for each row execute function public.audit_row()', t, t);
  end loop;
end $$;
