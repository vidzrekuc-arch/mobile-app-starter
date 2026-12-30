alter table public.business_settings alter column shop_name set default 'MAKARIOUS GADGETS';
alter table public.business_settings alter column receipt_prefix set default 'MG';
update public.business_settings set shop_name = 'MAKARIOUS GADGETS', receipt_prefix = 'MG';