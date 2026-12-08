-- Permite que la tienda pública lea color y talle de las variantes activas.
alter table public.product_options enable row level security;
alter table public.product_option_values enable row level security;
alter table public.variant_option_values enable row level security;

drop policy if exists "public can read active product options" on public.product_options;
create policy "public can read active product options"
on public.product_options
for select
using (
  exists (
    select 1
    from public.products p
    where p.id = product_options.product_id
      and p.status = 'active'
  )
);

drop policy if exists "public can read active option values" on public.product_option_values;
create policy "public can read active option values"
on public.product_option_values
for select
using (
  exists (
    select 1
    from public.product_options o
    join public.products p on p.id = o.product_id
    where o.id = product_option_values.option_id
      and p.status = 'active'
  )
);

drop policy if exists "public can read active variant options" on public.variant_option_values;
create policy "public can read active variant options"
on public.variant_option_values
for select
using (
  exists (
    select 1
    from public.product_variants v
    join public.products p on p.id = v.product_id
    where v.id = variant_option_values.variant_id
      and p.status = 'active'
  )
);
