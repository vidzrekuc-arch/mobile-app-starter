
create or replace function public._log(_action text, _entity text, _entity_id text, _old jsonb, _new jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.activity_logs (user_id, action, entity, entity_id, old_value, new_value)
  values (auth.uid(), _action, _entity, _entity_id, _old, _new)
$$;

create or replace function public._notify(_type text, _title text, _body text, _entity text, _entity_id uuid)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (type, title, body, entity, entity_id) values (_type, _title, _body, _entity, _entity_id)
$$;

create or replace function public._stock_move(_product uuid, _unit uuid, _type text, _delta integer, _reason text,
  _sale uuid, _receipt uuid, _refund uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare p public.products; new_qty integer;
begin
  select * into p from public.products where id = _product for update;
  new_qty := p.quantity + _delta;
  if new_qty < 0 then raise exception 'Not enough stock of %', p.name; end if;
  perform set_config('app.stock_op', '1', true);
  update public.products set quantity = new_qty where id = _product;
  perform set_config('app.stock_op', '', true);
  insert into public.stock_movements (product_id, unit_id, type, quantity, balance_after, reason, sale_id, receipt_id, refund_id, user_id)
  values (_product, _unit, _type, _delta, new_qty, _reason, _sale, _receipt, _refund, auth.uid());
  if _delta < 0 then
    if new_qty = 0 and p.quantity > 0 then
      perform public._notify('out_of_stock', p.name || ' is out of stock', 'The last one has just left stock.', 'product', p.id);
    elsif new_qty <= p.min_stock and p.quantity > p.min_stock then
      perform public._notify('low_stock', p.name || ' is running low', new_qty || ' left (minimum ' || p.min_stock || ').', 'product', p.id);
    end if;
  end if;
  return new_qty;
end $$;

-- ---------- staff-safe catalogue (no cost prices) ----------
create or replace function public.pos_catalog(_q text, _category uuid, _limit integer, _offset integer)
returns table (id uuid, name text, brand text, model text, category_id uuid, selling_price numeric, wholesale_price numeric,
  quantity integer, min_stock integer, track_serial boolean, image_url text, barcode text, sku text, storage text, colour text,
  ram text, condition text, warranty_days integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can_operate() then raise exception 'ACCESS: confirm you are at the shop first'; end if;
  return query
    select p.id, p.name, p.brand, p.model, p.category_id, p.selling_price, p.wholesale_price, p.quantity, p.min_stock,
           p.track_serial, p.image_url, p.barcode, p.sku, p.storage, p.colour, p.ram, p.condition, p.warranty_days
    from public.products p
    where p.status = 'active'
      and (_category is null or p.category_id = _category)
      and (coalesce(_q, '') = '' or p.name ilike '%' || _q || '%' or p.brand ilike '%' || _q || '%'
           or p.model ilike '%' || _q || '%' or p.sku ilike '%' || _q || '%' or p.barcode = _q)
    order by p.name, p.id
    limit least(coalesce(_limit, 50), 100) offset coalesce(_offset, 0);
end $$;

create or replace function public.pos_units(_product uuid)
returns table (id uuid, imei1 text, imei2 text, serial_number text, colour text, storage text, selling_price numeric, warranty_days integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can_operate() then raise exception 'ACCESS: confirm you are at the shop first'; end if;
  return query
    select u.id, u.imei1, u.imei2, u.serial_number, u.colour, u.storage, coalesce(u.selling_price, p.selling_price), u.warranty_days
    from public.product_serial_numbers u join public.products p on p.id = u.product_id
    where u.product_id = _product and u.status = 'in_stock'
    order by u.received_at, u.id limit 500;
end $$;

create or replace function public.lookup_code(_code text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c text := trim(_code); pid uuid; u public.product_serial_numbers; pj jsonb;
begin
  if not public.can_operate() then raise exception 'ACCESS: confirm you are at the shop first'; end if;
  if c = '' then return null; end if;
  select * into u from public.product_serial_numbers where imei1 = c or imei2 = c or serial_number = c limit 1;
  if found then pid := u.product_id;
  else select id into pid from public.products where status = 'active' and (barcode = c or sku = c) limit 1;
  end if;
  if pid is null then return null; end if;
  select jsonb_build_object('id', p.id, 'name', p.name, 'brand', p.brand, 'model', p.model, 'category_id', p.category_id,
    'selling_price', p.selling_price, 'wholesale_price', p.wholesale_price, 'quantity', p.quantity, 'min_stock', p.min_stock,
    'track_serial', p.track_serial, 'image_url', p.image_url, 'barcode', p.barcode, 'sku', p.sku, 'storage', p.storage,
    'colour', p.colour, 'ram', p.ram, 'condition', p.condition, 'warranty_days', p.warranty_days)
  into pj from public.products p where p.id = pid;
  return jsonb_build_object('product', pj, 'unit', case when u.id is null then null else jsonb_build_object(
    'id', u.id, 'imei1', u.imei1, 'imei2', u.imei2, 'serial_number', u.serial_number, 'colour', u.colour, 'storage', u.storage,
    'selling_price', coalesce(u.selling_price, (pj ->> 'selling_price')::numeric), 'warranty_days', u.warranty_days, 'status', u.status) end);
end $$;

-- ---------- sale ----------
create or replace function public.process_sale(_p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); admin boolean := public.is_admin(); me public.profiles; s public.business_settings;
  ref uuid := (_p ->> 'client_ref')::uuid; sid uuid; cust uuid; it jsonb; p public.products; u public.product_serial_numbers;
  qty integer; price numeric; cost numeric; disc numeric; sub numeric := 0; disc_total numeric := 0; tax numeric := 0;
  tot numeric; paid numeric := 0; pay jsonb; rno text; overall numeric := coalesce((_p ->> 'discount')::numeric, 0);
begin
  if not public.can_operate() then raise exception 'ACCESS: confirm you are at the shop first'; end if;
  select id into sid from public.sales where client_ref = ref;
  if sid is not null then return sid; end if;
  select * into me from public.profiles where id = uid;
  select * into s from public.business_settings limit 1;
  if jsonb_array_length(coalesce(_p -> 'items', '[]'::jsonb)) = 0 then raise exception 'Add at least one product'; end if;
  if overall < 0 then raise exception 'Discount cannot be negative'; end if;

  cust := nullif(_p ->> 'customer_id', '')::uuid;
  if cust is null and coalesce(_p #>> '{customer,phone}', '') <> '' then
    insert into public.customers (full_name, phone, created_by)
    values (coalesce(nullif(trim(_p #>> '{customer,full_name}'), ''), 'Customer'), trim(_p #>> '{customer,phone}'), uid)
    on conflict (phone) do update set phone = excluded.phone returning id into cust;
  end if;

  sid := gen_random_uuid();
  rno := s.receipt_prefix || '-' || lpad(nextval('public.receipt_no_seq')::text, 6, '0');
  insert into public.sales (id, receipt_no, client_ref, customer_id, employee_id, subtotal, total)
  values (sid, rno, ref, cust, uid, 0, 0);

  for it in select * from jsonb_array_elements(_p -> 'items') loop
    select * into p from public.products where id = (it ->> 'product_id')::uuid for update;
    if not found or p.status <> 'active' then raise exception 'A product in the cart is no longer sold'; end if;
    disc := coalesce((it ->> 'discount')::numeric, 0);
    if disc < 0 then raise exception 'Discount cannot be negative'; end if;
    if p.track_serial then
      if it ->> 'unit_id' is null then raise exception 'Choose the exact % being sold (IMEI or serial number)', p.name; end if;
      select * into u from public.product_serial_numbers where id = (it ->> 'unit_id')::uuid and product_id = p.id for update;
      if not found then raise exception 'That device does not belong to %', p.name; end if;
      if u.status <> 'in_stock' then
        raise exception '% % is no longer available (%)', p.name, coalesce(u.imei1, u.serial_number), replace(u.status, '_', ' ');
      end if;
      qty := 1; price := coalesce(u.selling_price, p.selling_price); cost := u.purchase_price;
    else
      qty := coalesce((it ->> 'quantity')::integer, 1);
      if qty < 1 then raise exception 'Quantity must be at least 1'; end if;
      if qty > p.quantity then raise exception 'Only % of % left in stock', p.quantity, p.name; end if;
      price := p.selling_price; cost := p.purchase_price; u := null;
    end if;
    if admin and it ->> 'unit_price' is not null then price := (it ->> 'unit_price')::numeric; end if;
    if price < 0 or disc > price * qty then raise exception 'Discount on % is more than its price', p.name; end if;
    insert into public.sale_items (sale_id, product_id, unit_id, product_name, imei, quantity, unit_price, unit_cost, discount, line_total, warranty_days)
    values (sid, p.id, u.id, trim(p.name || ' ' || coalesce(nullif(u.storage, ''), p.storage) || ' ' || coalesce(nullif(u.colour, ''), p.colour)),
            case when u.id is null then null else coalesce(u.imei1, u.serial_number) end, qty, price, cost, disc, price * qty - disc,
            case when u.id is null then p.warranty_days else greatest(u.warranty_days, p.warranty_days) end);
    if u.id is not null then
      update public.product_serial_numbers set status = 'sold', sale_id = sid, sold_at = now() where id = u.id;
      insert into public.unit_events (unit_id, event, from_status, to_status, note, sale_id, user_id)
      values (u.id, 'sold', 'in_stock', 'sold', 'Sold on receipt ' || rno, sid, uid);
    end if;
    perform public._stock_move(p.id, u.id, 'sold', -qty, 'Sold on receipt ' || rno, sid, null, null);
    sub := sub + price * qty; disc_total := disc_total + disc;
  end loop;

  disc_total := disc_total + overall;
  if disc_total > sub then raise exception 'Discount is more than the sale'; end if;
  if disc_total > 0 and not admin and not me.can_give_discounts then
    raise exception 'You are not allowed to give discounts';
  end if;
  if s.tax_enabled then tax := round((sub - disc_total) * s.tax_rate / 100, 2); end if;
  tot := sub - disc_total + tax;

  for pay in select * from jsonb_array_elements(coalesce(_p -> 'payments', '[]'::jsonb)) loop
    if coalesce((pay ->> 'amount')::numeric, 0) > 0 then
      insert into public.payments (sale_id, method, amount, reference, received_by)
      values (sid, pay ->> 'method', (pay ->> 'amount')::numeric, coalesce(pay ->> 'reference', ''), uid);
      paid := paid + (pay ->> 'amount')::numeric;
    end if;
  end loop;
  if paid > tot + 0.004 then raise exception 'Payments add up to more than the total'; end if;
  if tot - paid > 0.004 then
    if not s.allow_credit_sales then raise exception 'The full amount must be paid. Part payments are switched off.'; end if;
    if cust is null then raise exception 'Add the customer before leaving a balance'; end if;
  end if;

  update public.sales set subtotal = sub, discount = disc_total, tax = tax, total = tot, amount_paid = paid,
    balance = greatest(tot - paid, 0) where id = sid;
  perform public._log('sale.completed', 'sales', sid::text, null,
    jsonb_build_object('receipt_no', rno, 'total', tot, 'paid', paid, 'discount', disc_total));
  if tot - paid > 0.004 then
    perform public._notify('balance', 'Balance owed on ' || rno, 'GH₵' || to_char(tot - paid, 'FM999,999,990.00') || ' still to be paid.', 'sale', sid);
  end if;
  if not admin and disc_total > 0 then
    perform public._notify('staff_action', me.full_name || ' gave a discount', 'GH₵' || to_char(disc_total, 'FM999,999,990.00') || ' off on ' || rno || '.', 'sale', sid);
  end if;
  return sid;
end $$;

-- ---------- sale details / receipt ----------
create or replace function public.get_sale(_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s public.sales; admin boolean := public.is_admin(); me public.profiles; r jsonb;
begin
  if not public.can_operate() then raise exception 'ACCESS: confirm you are at the shop first'; end if;
  select * into s from public.sales where id = _id;
  if not found then return null; end if;
  select * into me from public.profiles where id = auth.uid();
  if not admin and s.employee_id <> auth.uid() and not me.can_process_returns then return null; end if;
  select jsonb_build_object(
    'id', s.id, 'receipt_no', s.receipt_no, 'created_at', s.created_at, 'status', s.status,
    'subtotal', s.subtotal, 'discount', s.discount, 'tax', s.tax, 'total', s.total, 'amount_paid', s.amount_paid,
    'balance', s.balance, 'refunded_total', s.refunded_total, 'cancel_reason', s.cancel_reason,
    'employee_name', (select full_name from public.profiles where id = s.employee_id),
    'profit', case when admin then (select coalesce(sum(i.line_total - i.unit_cost * i.quantity), 0)
        - (select coalesce(sum(x.discount), 0) from public.sale_items x where false)
        from public.sale_items i where i.sale_id = s.id) - (s.discount - (select coalesce(sum(discount), 0) from public.sale_items where sale_id = s.id)) end,
    'customer', (select jsonb_build_object('id', c.id, 'full_name', c.full_name, 'phone', c.phone) from public.customers c where c.id = s.customer_id),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'product_id', i.product_id, 'unit_id', i.unit_id,
        'product_name', i.product_name, 'imei', i.imei, 'quantity', i.quantity, 'unit_price', i.unit_price, 'discount', i.discount,
        'line_total', i.line_total, 'warranty_days', i.warranty_days, 'returned_qty', i.returned_qty,
        'pending_return_qty', (select coalesce(sum(ri.quantity), 0) from public.refund_items ri join public.refunds rf on rf.id = ri.refund_id
           where ri.sale_item_id = i.id and rf.status = 'pending')) order by i.product_name, i.id), '[]'::jsonb)
      from public.sale_items i where i.sale_id = s.id),
    'payments', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'method', p.method, 'amount', p.amount, 'reference', p.reference,
        'created_at', p.created_at, 'received_by', (select full_name from public.profiles where id = p.received_by)) order by p.created_at), '[]'::jsonb)
      from public.payments p where p.sale_id = s.id),
    'shop', (select jsonb_build_object('shop_name', b.shop_name, 'phone', b.phone, 'email', b.email, 'address', b.address,
        'receipt_footer', b.receipt_footer, 'return_policy', b.return_policy, 'tax_name', b.tax_name, 'tax_rate', b.tax_rate)
      from public.business_settings b limit 1)
  ) into r;
  return r;
end $$;

-- ---------- receiving stock ----------
create or replace function public.receive_stock(_p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare rid uuid := gen_random_uuid(); it jsonb; un jsonb; p public.products; qty integer; cost numeric; total numeric := 0;
  sup uuid := nullif(_p ->> 'supplier_id', '')::uuid; i1 text; i2 text; sn text; uid_new uuid; n integer := 0;
begin
  if not public.is_admin() then raise exception 'Only the owner can receive stock'; end if;
  if jsonb_array_length(coalesce(_p -> 'items', '[]'::jsonb)) = 0 then raise exception 'Add at least one product'; end if;
  insert into public.stock_receipts (id, supplier_id, reference, notes, created_by)
  values (rid, sup, coalesce(_p ->> 'reference', ''), coalesce(_p ->> 'notes', ''), auth.uid());
  for it in select * from jsonb_array_elements(_p -> 'items') loop
    select * into p from public.products where id = (it ->> 'product_id')::uuid for update;
    if not found then raise exception 'Product not found'; end if;
    cost := coalesce((it ->> 'unit_cost')::numeric, 0);
    if cost < 0 then raise exception 'Cost cannot be negative'; end if;
    if p.track_serial then
      qty := jsonb_array_length(coalesce(it -> 'units', '[]'::jsonb));
      if qty = 0 then raise exception 'Enter the IMEI or serial number of each %', p.name; end if;
      for un in select * from jsonb_array_elements(it -> 'units') loop
        i1 := nullif(regexp_replace(coalesce(un ->> 'imei1', ''), '[^0-9]', '', 'g'), '');
        i2 := nullif(regexp_replace(coalesce(un ->> 'imei2', ''), '[^0-9]', '', 'g'), '');
        sn := nullif(trim(coalesce(un ->> 'serial_number', '')), '');
        if i1 is null and sn is null then raise exception 'Each % needs an IMEI or a serial number', p.name; end if;
        if i1 is not null and length(i1) <> 15 then raise exception 'IMEI % must be 15 digits', i1; end if;
        if i2 is not null and length(i2) <> 15 then raise exception 'IMEI % must be 15 digits', i2; end if;
        if exists (select 1 from public.product_serial_numbers x where x.imei1 in (i1, i2) or x.imei2 in (i1, i2)) then
          raise exception 'IMEI % is already registered', coalesce(
            (select x.imei1 from public.product_serial_numbers x where x.imei1 in (i1, i2) limit 1),
            (select x.imei2 from public.product_serial_numbers x where x.imei2 in (i1, i2) limit 1));
        end if;
        if sn is not null and exists (select 1 from public.product_serial_numbers x where x.product_id = p.id and x.serial_number = sn) then
          raise exception 'Serial number % is already registered', sn;
        end if;
        insert into public.product_serial_numbers (product_id, imei1, imei2, serial_number, colour, storage, purchase_price, selling_price,
          supplier_id, receipt_id, warranty_days)
        values (p.id, i1, i2, sn, coalesce(nullif(un ->> 'colour', ''), p.colour), coalesce(nullif(un ->> 'storage', ''), p.storage), cost,
          nullif(un ->> 'selling_price', '')::numeric, coalesce(sup, p.supplier_id), rid, coalesce((un ->> 'warranty_days')::integer, p.warranty_days))
        returning id into uid_new;
        insert into public.unit_events (unit_id, event, from_status, to_status, note, user_id)
        values (uid_new, 'received', null, 'in_stock', 'Received into stock', auth.uid());
        perform public._stock_move(p.id, uid_new, 'received', 1, 'Stock received', null, rid, null);
      end loop;
      update public.products set purchase_price = cost where id = p.id;
    else
      qty := coalesce((it ->> 'quantity')::integer, 0);
      if qty < 1 then raise exception 'Quantity must be at least 1'; end if;
      update public.products set purchase_price = round((p.quantity * p.purchase_price + qty * cost) / (p.quantity + qty), 2) where id = p.id;
      perform public._stock_move(p.id, null, 'received', qty, 'Stock received', null, rid, null);
    end if;
    insert into public.stock_receipt_items (receipt_id, product_id, quantity, unit_cost) values (rid, p.id, qty, cost);
    total := total + qty * cost; n := n + qty;
  end loop;
  update public.stock_receipts set total_cost = total, amount_paid = least(greatest(coalesce((_p ->> 'amount_paid')::numeric, total), 0), total) where id = rid;
  perform public._log('stock.received', 'stock_receipts', rid::text, null, jsonb_build_object('items', n, 'total_cost', total));
  perform public._notify('stock_received', 'New stock received', n || ' item(s) added to stock.', 'receipt', rid);
  return rid;
end $$;

create or replace function public.pay_supplier(_receipt uuid, _amount numeric)
returns void language plpgsql security definer set search_path = public as $$
declare r public.stock_receipts;
begin
  if not public.is_admin() then raise exception 'Only the owner can do this'; end if;
  select * into r from public.stock_receipts where id = _receipt for update;
  if not found then raise exception 'Purchase not found'; end if;
  if _amount <= 0 or _amount > r.total_cost - r.amount_paid + 0.004 then raise exception 'Amount is more than what is owed'; end if;
  update public.stock_receipts set amount_paid = amount_paid + _amount where id = _receipt;
  perform public._log('supplier.paid', 'stock_receipts', _receipt::text, jsonb_build_object('amount_paid', r.amount_paid),
    jsonb_build_object('amount_paid', r.amount_paid + _amount));
end $$;

-- ---------- adjustments ----------
create or replace function public.adjust_stock(_product uuid, _delta integer, _type text, _reason text)
returns integer language plpgsql security definer set search_path = public as $$
declare p public.products; q integer;
begin
  if not public.is_admin() then raise exception 'Only the owner can adjust stock'; end if;
  if _type not in ('adjustment', 'damaged', 'supplier_return') then raise exception 'Unknown adjustment'; end if;
  if length(trim(coalesce(_reason, ''))) < 3 then raise exception 'Give a reason for this change'; end if;
  if _delta = 0 then raise exception 'Enter how many to add or remove'; end if;
  select * into p from public.products where id = _product;
  if not found then raise exception 'Product not found'; end if;
  if p.track_serial then raise exception 'Change the status of the individual device instead'; end if;
  if _type <> 'adjustment' and _delta > 0 then raise exception 'This kind of change can only remove stock'; end if;
  q := public._stock_move(_product, null, _type, _delta, trim(_reason), null, null, null);
  perform public._log('stock.' || _type, 'products', _product::text, jsonb_build_object('quantity', p.quantity),
    jsonb_build_object('quantity', q, 'reason', trim(_reason)));
  return q;
end $$;

create or replace function public.set_unit_status(_unit uuid, _status text, _note text)
returns void language plpgsql security definer set search_path = public as $$
declare u public.product_serial_numbers; delta integer := 0; mtype text;
begin
  if not public.is_admin() then raise exception 'Only the owner can change a device status'; end if;
  if length(trim(coalesce(_note, ''))) < 3 then raise exception 'Give a reason for this change'; end if;
  select * into u from public.product_serial_numbers where id = _unit for update;
  if not found then raise exception 'Device not found'; end if;
  if _status not in ('in_stock', 'reserved', 'returned', 'defective', 'under_repair') then raise exception 'Unknown status'; end if;
  if u.status = 'sold' then raise exception 'This device is sold. Record a return on its receipt first.'; end if;
  if u.status = _status then return; end if;
  if _status = 'in_stock' then delta := 1; elsif u.status = 'in_stock' then delta := -1; end if;
  mtype := case when _status = 'reserved' then 'reserved' when _status = 'defective' then 'damaged'
                when _status = 'in_stock' and u.status = 'returned' then 'customer_return' else 'adjustment' end;
  update public.product_serial_numbers set status = _status,
    sale_id = case when _status = 'in_stock' then null else sale_id end,
    sold_at = case when _status = 'in_stock' then null else sold_at end where id = _unit;
  insert into public.unit_events (unit_id, event, from_status, to_status, note, user_id)
  values (_unit, 'status_changed', u.status, _status, trim(_note), auth.uid());
  perform public._stock_move(u.product_id, _unit, mtype, delta, trim(_note), null, null, null);
  perform public._log('unit.status', 'product_serial_numbers', _unit::text, jsonb_build_object('status', u.status),
    jsonb_build_object('status', _status, 'reason', trim(_note)));
end $$;

-- ---------- returns and refunds ----------
create or replace function public.decide_refund(_id uuid, _approve boolean, _note text)
returns void language plpgsql security definer set search_path = public as $$
declare r public.refunds; s public.sales; ri public.refund_items; val numeric := 0; amt numeric; left_qty integer;
begin
  if not public.is_admin() then raise exception 'Only the owner can approve or reject refunds'; end if;
  select * into r from public.refunds where id = _id for update;
  if not found then raise exception 'Refund not found'; end if;
  if r.status <> 'pending' then raise exception 'This refund was already decided'; end if;
  if not _approve then
    update public.refunds set status = 'rejected', decided_by = auth.uid(), decided_at = now(), decision_note = coalesce(_note, '') where id = _id;
    perform public._log('refund.rejected', 'refunds', _id::text, null, jsonb_build_object('note', coalesce(_note, '')));
    return;
  end if;
  select * into s from public.sales where id = r.sale_id for update;
  if s.status = 'cancelled' then raise exception 'This sale was cancelled'; end if;
  for ri in select * from public.refund_items where refund_id = _id loop
    update public.sale_items set returned_qty = returned_qty + ri.quantity where id = ri.sale_item_id and returned_qty + ri.quantity <= quantity;
    if not found then raise exception 'More items returned than were sold'; end if;
    if ri.unit_id is not null then
      update public.product_serial_numbers set status = case when ri.condition = 'defective' then 'defective' else 'returned' end where id = ri.unit_id;
      insert into public.unit_events (unit_id, event, from_status, to_status, note, sale_id, user_id)
      values (ri.unit_id, 'returned', 'sold', case when ri.condition = 'defective' then 'defective' else 'returned' end,
              'Returned by customer: ' || r.reason, r.sale_id, auth.uid());
    end if;
    perform public._stock_move(ri.product_id, ri.unit_id, 'customer_return', 0,
      'Returned on receipt ' || s.receipt_no || ', waiting for inspection', r.sale_id, null, _id);
    val := val + ri.amount;
  end loop;
  amt := least(val, greatest(s.amount_paid - s.refunded_total, 0));
  select coalesce(sum(quantity - returned_qty), 0) into left_qty from public.sale_items where sale_id = s.id;
  update public.sales set refunded_total = refunded_total + amt, balance = greatest(balance - (val - amt), 0),
    status = case when left_qty = 0 then 'refunded' else 'partially_refunded' end where id = s.id;
  update public.refunds set status = 'approved', refund_amount = amt, decided_by = auth.uid(), decided_at = now(),
    decision_note = coalesce(_note, '') where id = _id;
  perform public._log('refund.approved', 'refunds', _id::text, null, jsonb_build_object('receipt_no', s.receipt_no, 'refund_amount', amt));
end $$;

create or replace function public.request_return(_p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); admin boolean := public.is_admin(); me public.profiles; s public.sales; rid uuid := gen_random_uuid();
  it jsonb; si public.sale_items; qty integer; pending integer; factor numeric; lines numeric; total numeric := 0;
begin
  if not public.can_operate() then raise exception 'ACCESS: confirm you are at the shop first'; end if;
  select * into me from public.profiles where id = uid;
  if not admin and not me.can_process_returns then raise exception 'You are not allowed to process returns'; end if;
  select * into s from public.sales where id = (_p ->> 'sale_id')::uuid for update;
  if not found then raise exception 'Receipt not found'; end if;
  if s.status = 'cancelled' then raise exception 'This sale was cancelled'; end if;
  if length(trim(coalesce(_p ->> 'reason', ''))) < 3 then raise exception 'Give the reason for the return'; end if;
  if jsonb_array_length(coalesce(_p -> 'items', '[]'::jsonb)) = 0 then raise exception 'Choose what is being returned'; end if;
  select coalesce(sum(line_total), 0) into lines from public.sale_items where sale_id = s.id;
  factor := case when lines > 0 then s.total / lines else 1 end;
  insert into public.refunds (id, sale_id, customer_id, reason, refund_method, requested_by)
  values (rid, s.id, s.customer_id, trim(_p ->> 'reason'), coalesce(nullif(_p ->> 'refund_method', ''), 'cash'), uid);
  for it in select * from jsonb_array_elements(_p -> 'items') loop
    select * into si from public.sale_items where id = (it ->> 'sale_item_id')::uuid and sale_id = s.id;
    if not found then raise exception 'That item is not on this receipt'; end if;
    qty := coalesce((it ->> 'quantity')::integer, 1);
    select coalesce(sum(ri.quantity), 0) into pending from public.refund_items ri join public.refunds rf on rf.id = ri.refund_id
      where ri.sale_item_id = si.id and rf.status = 'pending';
    if qty < 1 or qty > si.quantity - si.returned_qty - pending then raise exception '% cannot be returned in that quantity', si.product_name; end if;
    insert into public.refund_items (refund_id, sale_item_id, product_id, unit_id, quantity, amount, condition)
    values (rid, si.id, si.product_id, si.unit_id, qty, round(si.line_total / si.quantity * qty * factor, 2),
            coalesce(nullif(it ->> 'condition', ''), 'needs_inspection'));
    total := total + round(si.line_total / si.quantity * qty * factor, 2);
  end loop;
  update public.refunds set refund_amount = total where id = rid;
  perform public._log('refund.requested', 'refunds', rid::text, null, jsonb_build_object('receipt_no', s.receipt_no, 'amount', total));
  if admin then
    perform public.decide_refund(rid, true, 'Recorded by the owner');
  else
    perform public._notify('refund_requested', 'Refund waiting for your decision', me.full_name || ' recorded a return on ' || s.receipt_no || '.', 'refund', rid);
  end if;
  return rid;
end $$;

create or replace function public.inspect_return_item(_item uuid, _restock boolean, _note text)
returns void language plpgsql security definer set search_path = public as $$
declare ri public.refund_items; r public.refunds;
begin
  if not public.is_admin() then raise exception 'Only the owner can inspect returns'; end if;
  select * into ri from public.refund_items where id = _item for update;
  if not found then raise exception 'Returned item not found'; end if;
  select * into r from public.refunds where id = ri.refund_id;
  if r.status <> 'approved' then raise exception 'Approve the refund first'; end if;
  if ri.inspected_at is not null then raise exception 'This item was already inspected'; end if;
  if ri.unit_id is not null then
    perform public.set_unit_status(ri.unit_id, case when _restock then 'in_stock' else 'defective' end,
      coalesce(nullif(trim(_note), ''), case when _restock then 'Inspected and returned to stock' else 'Inspected and found defective' end));
  elsif _restock then
    perform public._stock_move(ri.product_id, null, 'customer_return', ri.quantity,
      coalesce(nullif(trim(_note), ''), 'Inspected and returned to stock'), r.sale_id, null, r.id);
  else
    perform public._stock_move(ri.product_id, null, 'damaged', 0,
      coalesce(nullif(trim(_note), ''), 'Returned item found defective, not restocked'), r.sale_id, null, r.id);
  end if;
  update public.refund_items set inspected_at = now(), restocked = _restock, inspection_note = coalesce(_note, '') where id = _item;
  perform public._log('return.inspected', 'refund_items', _item::text, null, jsonb_build_object('restocked', _restock));
end $$;

create or replace function public.cancel_sale(_id uuid, _reason text)
returns void language plpgsql security definer set search_path = public as $$
declare s public.sales; si public.sale_items;
begin
  if not public.is_admin() then raise exception 'Only the owner can cancel a sale'; end if;
  if length(trim(coalesce(_reason, ''))) < 3 then raise exception 'Give a reason for cancelling'; end if;
  select * into s from public.sales where id = _id for update;
  if not found then raise exception 'Sale not found'; end if;
  if s.status <> 'completed' then raise exception 'Only a completed sale with no returns can be cancelled'; end if;
  if exists (select 1 from public.refunds where sale_id = _id and status = 'pending') then raise exception 'Decide the pending refund first'; end if;
  for si in select * from public.sale_items where sale_id = _id loop
    if si.unit_id is not null then
      update public.product_serial_numbers set status = 'in_stock', sale_id = null, sold_at = null where id = si.unit_id;
      insert into public.unit_events (unit_id, event, from_status, to_status, note, sale_id, user_id)
      values (si.unit_id, 'sale_cancelled', 'sold', 'in_stock', 'Sale cancelled: ' || trim(_reason), _id, auth.uid());
    end if;
    perform public._stock_move(si.product_id, si.unit_id, 'cancelled_sale', si.quantity, 'Sale ' || s.receipt_no || ' cancelled: ' || trim(_reason), _id, null, null);
  end loop;
  update public.sales set status = 'cancelled', cancel_reason = trim(_reason), cancelled_at = now(), cancelled_by = auth.uid(), balance = 0 where id = _id;
  perform public._log('sale.cancelled', 'sales', _id::text, jsonb_build_object('status', s.status), jsonb_build_object('status', 'cancelled', 'reason', trim(_reason)));
  perform public._notify('sale_cancelled', 'Sale ' || s.receipt_no || ' cancelled', trim(_reason), 'sale', _id);
end $$;

create or replace function public.add_payment(_sale uuid, _method text, _amount numeric, _reference text)
returns void language plpgsql security definer set search_path = public as $$
declare s public.sales;
begin
  if not public.can_operate() then raise exception 'ACCESS: confirm you are at the shop first'; end if;
  select * into s from public.sales where id = _sale for update;
  if not found or (not public.is_admin() and s.employee_id <> auth.uid()) then raise exception 'Sale not found'; end if;
  if s.status = 'cancelled' then raise exception 'This sale was cancelled'; end if;
  if _amount <= 0 or _amount > s.balance + 0.004 then raise exception 'Amount is more than the balance owed'; end if;
  insert into public.payments (sale_id, method, amount, reference, received_by) values (_sale, _method, _amount, coalesce(_reference, ''), auth.uid());
  update public.sales set amount_paid = amount_paid + _amount, balance = greatest(balance - _amount, 0) where id = _sale;
  perform public._log('payment.received', 'sales', _sale::text, jsonb_build_object('balance', s.balance), jsonb_build_object('balance', greatest(s.balance - _amount, 0), 'amount', _amount));
end $$;

-- ---------- presence at the shop (called by the server only) ----------
create or replace function public.verify_presence(_user uuid, _lat double precision, _lng double precision, _accuracy double precision,
  _ip text, _code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare loc public.shop_locations; s public.business_settings; me public.profiles; dist double precision; why text; meth text := 'gps'; exp timestamptz;
begin
  select * into me from public.profiles where id = _user;
  if not found or not me.active then return jsonb_build_object('ok', false, 'reason', 'Your account is switched off. Ask the shop owner.'); end if;
  if (select count(*) from public.employee_sessions where user_id = _user and not success and created_at > now() - interval '15 minutes') >= 8 then
    return jsonb_build_object('ok', false, 'reason', 'Too many attempts. Wait 15 minutes and try again.');
  end if;
  select * into loc from public.shop_locations order by updated_at limit 1;
  select * into s from public.business_settings limit 1;
  if coalesce(_code, '') <> '' then
    meth := 'code';
    if loc.access_code is null or loc.access_code_expires_at is null or loc.access_code_expires_at < now() then
      why := 'There is no active access code. Ask the shop owner for a new one.';
    elsif loc.access_code <> trim(_code) then why := 'That access code is not correct.';
    end if;
  else
    if loc.latitude is null or loc.longitude is null then why := 'The shop location is not set yet. Ask the owner for an access code.';
    elsif _lat is null or _lng is null then why := 'Your location could not be read. Turn on location or ask the owner for an access code.';
    else
      dist := 6371000 * 2 * asin(sqrt(power(sin(radians(_lat - loc.latitude) / 2), 2)
        + cos(radians(loc.latitude)) * cos(radians(_lat)) * power(sin(radians(_lng - loc.longitude) / 2), 2)));
      if coalesce(_accuracy, 0) > 150 then why := 'Your location is not precise enough yet. Step near a window and try again.';
      elsif dist > loc.radius_m then why := 'You are about ' || round(dist) || ' m from the shop. Staff can only work at the shop.';
      elsif loc.enforce_network and loc.network_ip is not null and coalesce(_ip, '') <> loc.network_ip then
        why := 'Connect to the shop Wi-Fi and try again.';
      end if;
    end if;
  end if;
  if why is null then exp := now() + make_interval(hours => s.session_hours); end if;
  insert into public.employee_sessions (user_id, success, method, reason, distance_m, ip, expires_at)
  values (_user, why is null, meth, why, round(dist)::integer, _ip, exp);
  return jsonb_build_object('ok', why is null, 'reason', why, 'expires_at', exp);
end $$;

-- ---------- who may call what ----------
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('_log','_notify','_stock_move','pos_catalog','pos_units','lookup_code','process_sale',
             'get_sale','receive_stock','pay_supplier','adjust_stock','set_unit_status','decide_refund','request_return','inspect_return_item',
             'cancel_sale','add_payment','verify_presence') loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    if f.proname in ('_log','_notify','_stock_move','verify_presence') then
      execute format('grant execute on function %s to service_role', f.sig);
    else
      execute format('grant execute on function %s to authenticated, service_role', f.sig);
    end if;
  end loop;
end $$;
