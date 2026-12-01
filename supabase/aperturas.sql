-- =====================================================
--  Aviso de aperturas: guarda cuándo Rocío abre cada sorpresa.
--  Pegá esto en Supabase > SQL Editor > New query > Run.
-- =====================================================

create table if not exists public.aperturas (
  dia        int primary key check (dia between 1 and 24),
  abierto_en timestamptz not null default now()
);

alter table public.aperturas enable row level security;

grant insert on public.aperturas to anon;
grant select, delete on public.aperturas to authenticated;

-- Rocío (sin login) solo puede anotar días que ya llegaron, y no puede leer nada.
drop policy if exists "anotar apertura" on public.aperturas;
create policy "anotar apertura" on public.aperturas
  for insert to anon
  with check (make_date(2026, 12, dia) <= (now() at time zone 'America/Argentina/Buenos_Aires')::date);

-- Solo Tomás puede ver (y borrar) las aperturas.
drop policy if exists "editor ve aperturas" on public.aperturas;
create policy "editor ve aperturas" on public.aperturas
  for select to authenticated
  using ((auth.jwt() ->> 'email') = 'tomas@calendario-rocio.app');

drop policy if exists "editor borra aperturas" on public.aperturas;
create policy "editor borra aperturas" on public.aperturas
  for delete to authenticated
  using ((auth.jwt() ->> 'email') = 'tomas@calendario-rocio.app');
