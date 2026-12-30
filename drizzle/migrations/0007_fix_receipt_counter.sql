do $$
declare def text := pg_get_functiondef('public.process_sale(jsonb)'::regprocedure);
begin
  def := replace(def, 'set next_receipt_no = next_receipt_no + 1 returning', 'set next_receipt_no = next_receipt_no + 1 where id returning');
  if position('where id returning' in def) = 0 then raise exception 'process_sale was not updated'; end if;
  execute def;
end $$;