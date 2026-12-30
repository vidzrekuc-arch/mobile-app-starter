alter table public.business_settings add column next_receipt_no bigint not null default 1;
do $$
declare def text := pg_get_functiondef('public.process_sale(jsonb)'::regprocedure);
begin
  def := replace(def, E'#variable_conflict use_variable\ndeclare', E'#variable_conflict use_variable\ndeclare seq_n bigint;');
  def := replace(def, $r$rno := s.receipt_prefix || '-' || lpad(nextval('public.receipt_no_seq')::text, 6, '0');$r$,
    $r$perform set_config('app.stock_op', '1', true);
  update public.business_settings set next_receipt_no = next_receipt_no + 1 returning next_receipt_no - 1 into seq_n;
  perform set_config('app.stock_op', '', true);
  rno := s.receipt_prefix || '-' || lpad(seq_n::text, 6, '0');$r$);
  if position('seq_n bigint' in def) = 0 or position('into seq_n' in def) = 0 then raise exception 'process_sale was not updated'; end if;
  execute def;
end $$;