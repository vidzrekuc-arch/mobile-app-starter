create or replace function public.shop_has_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where role = 'admin')
$$;
revoke execute on function public.shop_has_owner() from public;
grant execute on function public.shop_has_owner() to anon, authenticated, service_role;

create or replace function public.find_sale(_receipt_no text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare sid uuid;
begin
  if not public.can_operate() then raise exception 'ACCESS: confirm you are at the shop first'; end if;
  select id into sid from public.sales where upper(receipt_no) = upper(trim(_receipt_no));
  if sid is null then return null; end if;
  return public.get_sale(sid);
end $$;
revoke execute on function public.find_sale(text) from public, anon;
grant execute on function public.find_sale(text) to authenticated, service_role;