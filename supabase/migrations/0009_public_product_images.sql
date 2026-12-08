-- Las páginas públicas necesitan resolver la relación product_images
-- para mostrar las imágenes de productos activos del catálogo.
alter table public.product_images enable row level security;

drop policy if exists "public can read product images" on public.product_images;

create policy "public can read product images"
on public.product_images
for select
using (
  exists (
    select 1
    from public.products p
    where p.id = product_images.product_id
      and p.status = 'active'
  )
);
