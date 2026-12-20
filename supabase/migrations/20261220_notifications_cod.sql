-- Notifications table & Cash on Delivery setting
create table if not exists public.shop_notifications (
  id uuid primary key default gen_random_uuid(),
  audience text not null check (audience in ('user', 'admin', 'all')),
  user_id uuid references auth.users(id) on delete cascade,
  kind text not null default 'info',
  title text not null,
  body text not null,
  url text not null default '/',
  created_at timestamptz not null default now()
);

create index if not exists idx_shop_notifications_user on public.shop_notifications(user_id, created_at desc);
create index if not exists idx_shop_notifications_audience on public.shop_notifications(audience, created_at desc);

alter table public.shop_notifications enable row level security;
grant select on public.shop_notifications to anon, authenticated;
grant insert, delete on public.shop_notifications to authenticated;

drop policy if exists "shop_notifications_select" on public.shop_notifications;
create policy "shop_notifications_select"
  on public.shop_notifications for select
  to anon, authenticated
  using (
    audience = 'all'
    or (audience = 'user' and user_id = (select auth.uid()))
    or (audience = 'admin' and exists (select 1 from public.shop_admins where user_id = (select auth.uid())))
  );

drop policy if exists "shop_notifications_insert" on public.shop_notifications;
create policy "shop_notifications_insert"
  on public.shop_notifications for insert
  to authenticated
  with check (
    exists (select 1 from public.shop_admins where user_id = (select auth.uid()))
    or (audience = 'admin')
    or (audience = 'user' and user_id = (select auth.uid()))
  );

drop policy if exists "shop_notifications_admin_delete" on public.shop_notifications;
create policy "shop_notifications_admin_delete"
  on public.shop_notifications for delete
  to authenticated
  using (exists (select 1 from public.shop_admins where user_id = (select auth.uid())));

alter table public.shop_settings
  add column if not exists cod_enabled boolean not null default true;

insert into public.shop_notifications (audience, kind, title, body, url)
select
  'all',
  'promo',
  'Bienvenue sur Kanakomo Beauté ✨',
  'Nouveau : Paiement à la livraison (Cash on Delivery) disponible + -10% avec le code BIENVENUE10 !',
  '/products'
where not exists (
  select 1 from public.shop_notifications where audience = 'all'
);
