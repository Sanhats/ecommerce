-- Configuración por showroom y trazabilidad de pagos de Mercado Pago.
alter table public.orders
  add column if not exists payment_provider text,
  add column if not exists provider_order_id text,
  add column if not exists payment_checkout_url text,
  add column if not exists payment_status_detail text,
  add column if not exists paid_at timestamptz;

create unique index if not exists orders_provider_order_id_idx
  on public.orders(provider_order_id)
  where provider_order_id is not null;

create table if not exists public.store_payment_settings (
  store_id uuid primary key references public.stores(id) on delete cascade,
  provider text not null default 'mercadopago' check (provider = 'mercadopago'),
  environment text not null default 'test' check (environment in ('test', 'production')),
  is_active boolean not null default false,
  access_token_encrypted text,
  webhook_secret_encrypted text,
  last_tested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.store_payment_settings enable row level security;

drop policy if exists "members can manage payment settings" on public.store_payment_settings;
create policy "members can manage payment settings"
  on public.store_payment_settings
  for all
  using (public.is_store_member(store_id))
  with check (public.is_store_member(store_id));
