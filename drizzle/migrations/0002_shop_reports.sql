
do $$
begin
  execute regexp_replace(pg_get_functiondef('public.process_sale(jsonb)'::regprocedure), 'declare', E'#variable_conflict use_variable\ndeclare');
end $$;

create or replace function public.dashboard_summary()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d date := (now() at time zone 'Africa/Accra')::date;
begin
  if not public.is_admin() then raise exception 'Only the owner can see this'; end if;
  return (
    with live as (select * from public.sales where status <> 'cancelled'),
    st as (
      select p.id, p.quantity, p.min_stock, p.track_serial,
        case when p.track_serial then (select coalesce(sum(u.purchase_price), 0) from public.product_serial_numbers u where u.product_id = p.id and u.status = 'in_stock')
             else p.quantity * p.purchase_price end as cost_value,
        case when p.track_serial then (select coalesce(sum(coalesce(u.selling_price, p.selling_price)), 0) from public.product_serial_numbers u where u.product_id = p.id and u.status = 'in_stock')
             else p.quantity * p.selling_price end as sell_value
      from public.products p where p.status = 'active')
    select jsonb_build_object(
      'today_sales', (select coalesce(sum(total), 0) from live where (created_at at time zone 'Africa/Accra')::date = d),
      'today_count', (select count(*) from live where (created_at at time zone 'Africa/Accra')::date = d),
      'month_sales', (select coalesce(sum(total), 0) from live where date_trunc('month', created_at at time zone 'Africa/Accra') = date_trunc('month', d::timestamp)),
      'month_count', (select count(*) from live where date_trunc('month', created_at at time zone 'Africa/Accra') = date_trunc('month', d::timestamp)),
      'year_sales', (select coalesce(sum(total), 0) from live where date_trunc('year', created_at at time zone 'Africa/Accra') = date_trunc('year', d::timestamp)),
      'products', (select count(*) from st),
      'units_in_stock', (select coalesce(sum(quantity), 0) from st),
      'phones_in_stock', (select coalesce(sum(quantity), 0) from st where track_serial),
      'accessories_in_stock', (select coalesce(sum(quantity), 0) from st where not track_serial),
      'low_stock', (select count(*) from st where quantity > 0 and quantity <= min_stock),
      'out_of_stock', (select count(*) from st where quantity = 0),
      'stock_cost_value', (select coalesce(sum(cost_value), 0) from st),
      'stock_sell_value', (select coalesce(sum(sell_value), 0) from st),
      'outstanding_balances', (select coalesce(sum(balance), 0) from live),
      'pending_refunds', (select count(*) from public.refunds where status = 'pending'),
      'awaiting_inspection', (select count(*) from public.refund_items ri join public.refunds r on r.id = ri.refund_id where r.status = 'approved' and ri.inspected_at is null),
      'unread_notifications', (select count(*) from public.notifications where read_at is null),
      'low_stock_items', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
          select p.id, p.name, p.quantity, p.min_stock from public.products p
          where p.status = 'active' and p.quantity <= p.min_stock order by p.quantity, p.name limit 8) x)
    ));
end $$;

create or replace function public.business_report(_from date, _to date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the owner can see this'; end if;
  return (
    with s as (
      select *, (created_at at time zone 'Africa/Accra')::date as d from public.sales
      where status <> 'cancelled' and (created_at at time zone 'Africa/Accra')::date between _from and _to),
    i as (
      select si.*, s.d, s.employee_id, p.category_id, p.name as pname,
        -- each line carries its share of the receipt-level discount
        si.line_total - case when lt.lines > 0 then (s.discount - lt.line_disc) * si.line_total / lt.lines else 0 end as net_line
      from public.sale_items si join s on s.id = si.sale_id join public.products p on p.id = si.product_id
      join lateral (select sum(x.line_total) as lines, sum(x.discount) as line_disc from public.sale_items x where x.sale_id = s.id) lt on true),
    rf as (
      select r.*, (r.decided_at at time zone 'Africa/Accra')::date as d from public.refunds r
      where r.status = 'approved' and (r.decided_at at time zone 'Africa/Accra')::date between _from and _to),
    rfc as (
      select coalesce(sum(ri.quantity * si.unit_cost), 0) as returned_cost
      from public.refund_items ri join rf on rf.id = ri.refund_id join public.sale_items si on si.id = ri.sale_item_id),
    ex as (select * from public.expenses where expense_date between _from and _to),
    t as (
      select (select coalesce(sum(subtotal), 0) from s) as gross_sales,
             (select coalesce(sum(discount), 0) from s) as discounts,
             (select coalesce(sum(tax), 0) from s) as tax,
             (select coalesce(sum(refund_amount), 0) from rf) as refunds,
             (select coalesce(sum(unit_cost * quantity), 0) from i) - (select returned_cost from rfc) as cogs,
             (select coalesce(sum(amount), 0) from ex) as expenses,
             (select count(*) from s) as transactions,
             (select coalesce(sum(balance), 0) from s) as balances)
    select jsonb_build_object(
      'summary', (select jsonb_build_object('gross_sales', gross_sales, 'discounts', discounts, 'tax', tax, 'refunds', refunds,
          'net_sales', gross_sales - discounts - refunds, 'cogs', cogs, 'gross_profit', gross_sales - discounts - refunds - cogs,
          'expenses', expenses, 'net_profit', gross_sales - discounts - refunds - cogs - expenses,
          'transactions', transactions, 'balances', balances) from t),
      'by_day', (select coalesce(jsonb_agg(jsonb_build_object('label', to_char(d, 'YYYY-MM-DD'), 'sales', v, 'count', c) order by d), '[]'::jsonb)
          from (select d, sum(total) as v, count(*) as c from s group by d) x),
      'by_category', (select coalesce(jsonb_agg(jsonb_build_object('label', name, 'sales', v, 'quantity', q) order by v desc), '[]'::jsonb)
          from (select c.name, sum(i.net_line) as v, sum(i.quantity) as q from i join public.categories c on c.id = i.category_id group by c.name) x),
      'by_product', (select coalesce(jsonb_agg(jsonb_build_object('label', pname, 'sales', v, 'quantity', q, 'profit', pr) order by q desc, v desc), '[]'::jsonb)
          from (select pname, sum(net_line) as v, sum(quantity) as q, sum(net_line - unit_cost * quantity) as pr from i group by pname order by sum(quantity) desc limit 25) x),
      'by_employee', (select coalesce(jsonb_agg(jsonb_build_object('label', name, 'sales', v, 'count', c) order by v desc), '[]'::jsonb)
          from (select coalesce(nullif(pr.full_name, ''), pr.email) as name, sum(s.total) as v, count(*) as c from s join public.profiles pr on pr.id = s.employee_id group by 1) x),
      'by_payment', (select coalesce(jsonb_agg(jsonb_build_object('label', method, 'amount', v, 'count', c) order by v desc), '[]'::jsonb)
          from (select p.method, sum(p.amount) as v, count(*) as c from public.payments p join public.sales sl on sl.id = p.sale_id
                where sl.status <> 'cancelled' and (p.created_at at time zone 'Africa/Accra')::date between _from and _to group by p.method) x),
      'expenses_by_category', (select coalesce(jsonb_agg(jsonb_build_object('label', category, 'amount', v) order by v desc), '[]'::jsonb)
          from (select category, sum(amount) as v from ex group by category) x),
      'refunds', (select coalesce(jsonb_agg(jsonb_build_object('receipt_no', sl.receipt_no, 'amount', rf.refund_amount, 'reason', rf.reason,
            'method', rf.refund_method, 'date', to_char(rf.d, 'YYYY-MM-DD')) order by rf.decided_at desc), '[]'::jsonb)
          from rf join public.sales sl on sl.id = rf.sale_id),
      'customer_balances', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'phone', phone, 'balance', b) order by b desc), '[]'::jsonb)
          from (select c.full_name as name, c.phone, sum(sl.balance) as b from public.sales sl join public.customers c on c.id = sl.customer_id
                where sl.status <> 'cancelled' and sl.balance > 0 group by c.id, c.full_name, c.phone order by sum(sl.balance) desc limit 100) x),
      'monthly', (select coalesce(jsonb_agg(jsonb_build_object('label', to_char(m, 'YYYY-MM'), 'sales', sales, 'expenses', expenses, 'profit', profit) order by m), '[]'::jsonb)
          from (
            select g.m::date as m,
              coalesce((select sum(sl.subtotal - sl.discount) from public.sales sl where sl.status <> 'cancelled' and date_trunc('month', sl.created_at at time zone 'Africa/Accra') = g.m), 0) as sales,
              coalesce((select sum(e.amount) from public.expenses e where date_trunc('month', e.expense_date::timestamp) = g.m), 0) as expenses,
              coalesce((select sum(sl.subtotal - sl.discount) from public.sales sl where sl.status <> 'cancelled' and date_trunc('month', sl.created_at at time zone 'Africa/Accra') = g.m), 0)
              - coalesce((select sum(si.unit_cost * (si.quantity - si.returned_qty)) from public.sale_items si join public.sales sl on sl.id = si.sale_id
                          where sl.status <> 'cancelled' and date_trunc('month', sl.created_at at time zone 'Africa/Accra') = g.m), 0)
              - coalesce((select sum(r.refund_amount) from public.refunds r where r.status = 'approved' and date_trunc('month', r.decided_at at time zone 'Africa/Accra') = g.m), 0)
              - coalesce((select sum(e.amount) from public.expenses e where date_trunc('month', e.expense_date::timestamp) = g.m), 0) as profit
            from generate_series(date_trunc('month', (now() at time zone 'Africa/Accra')) - interval '11 months',
                                 date_trunc('month', (now() at time zone 'Africa/Accra')), interval '1 month') g(m)) x),
      'yearly', (select coalesce(jsonb_agg(jsonb_build_object('label', y, 'sales', v, 'count', c) order by y), '[]'::jsonb)
          from (select to_char(created_at at time zone 'Africa/Accra', 'YYYY') as y, sum(total) as v, count(*) as c
                from public.sales where status <> 'cancelled' group by 1) x)
    ));
end $$;

create or replace function public.list_customers(_q text, _limit integer, _offset integer)
returns table (id uuid, full_name text, phone text, email text, address text, created_at timestamptz, total_spent numeric, balance numeric, purchases bigint)
language plpgsql stable security definer set search_path = public as $$
declare admin boolean := public.is_admin();
begin
  if not public.can_operate() then raise exception 'ACCESS: confirm you are at the shop first'; end if;
  return query
    select c.id, c.full_name, c.phone, c.email, c.address, c.created_at,
      case when admin then (select coalesce(sum(s.total - s.refunded_total), 0) from public.sales s where s.customer_id = c.id and s.status <> 'cancelled') end,
      (select coalesce(sum(s.balance), 0) from public.sales s where s.customer_id = c.id and s.status <> 'cancelled'),
      (select count(*) from public.sales s where s.customer_id = c.id and s.status <> 'cancelled')
    from public.customers c
    where coalesce(_q, '') = '' or c.full_name ilike '%' || _q || '%' or c.phone ilike '%' || _q || '%'
    order by c.full_name, c.id limit least(coalesce(_limit, 50), 200) offset coalesce(_offset, 0);
end $$;

create or replace function public.list_suppliers()
returns table (id uuid, name text, contact_person text, phone text, email text, address text, purchases_total numeric, balance numeric, products bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the owner can see this'; end if;
  return query
    select s.id, s.name, s.contact_person, s.phone, s.email, s.address,
      (select coalesce(sum(r.total_cost), 0) from public.stock_receipts r where r.supplier_id = s.id),
      (select coalesce(sum(r.total_cost - r.amount_paid), 0) from public.stock_receipts r where r.supplier_id = s.id),
      (select count(distinct ri.product_id) from public.stock_receipt_items ri join public.stock_receipts r on r.id = ri.receipt_id where r.supplier_id = s.id)
    from public.suppliers s order by s.name, s.id;
end $$;

revoke execute on function public.dashboard_summary() from public, anon;
revoke execute on function public.business_report(date, date) from public, anon;
revoke execute on function public.list_customers(text, integer, integer) from public, anon;
revoke execute on function public.list_suppliers() from public, anon;
grant execute on function public.dashboard_summary() to authenticated, service_role;
grant execute on function public.business_report(date, date) to authenticated, service_role;
grant execute on function public.list_customers(text, integer, integer) to authenticated, service_role;
grant execute on function public.list_suppliers() to authenticated, service_role;
