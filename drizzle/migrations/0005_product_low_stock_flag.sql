alter table public.products add column low_stock boolean generated always as (quantity <= min_stock) stored;
create index products_low_stock_idx on public.products (low_stock) where low_stock;