-- =====================================================
--  Configuración de Supabase para el calendario
--  Pegá todo esto en Supabase > SQL Editor > New query > Run.
--  Antes, cambiá el mail de abajo si usaste otro en config.js.
-- =====================================================

-- 1. Tabla con una fila por puerta
create table if not exists public.puertas (
  dia        int primary key check (dia between 1 and 24),
  tipo       text not null check (tipo in ('mensaje', 'frase', 'foto', 'vale')),
  titulo     text,
  texto      text,
  imagen     text,
  alt        text,
  vale       text,
  detalle    text,
  actualizado timestamptz not null default now()
);

alter table public.puertas enable row level security;

-- Permisos para que la página pueda usar la tabla (las reglas de abajo
-- deciden qué filas ve o cambia cada uno)
grant select on public.puertas to anon;
grant select, insert, update, delete on public.puertas to authenticated;

-- 2. Rocío (sin login) solo puede leer las puertas cuyo día ya llegó,
--    según la hora de Argentina. Así no puede espiar las de mañana.
drop policy if exists "leer puertas del dia" on public.puertas;
create policy "leer puertas del dia" on public.puertas
  for select to anon
  using (make_date(2026, 12, dia) <= (now() at time zone 'America/Argentina/Buenos_Aires')::date);

-- 3. Solo el usuario editor puede ver todo y cambiar cosas
drop policy if exists "editor hace todo" on public.puertas;
create policy "editor hace todo" on public.puertas
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'tomas@calendario-rocio.app')
  with check ((auth.jwt() ->> 'email') = 'tomas@calendario-rocio.app');

-- 4. Carpeta de fotos (pública para poder mostrarlas)
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do nothing;

drop policy if exists "editor sube fotos" on storage.objects;
create policy "editor sube fotos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotos' and (auth.jwt() ->> 'email') = 'tomas@calendario-rocio.app');

drop policy if exists "editor borra fotos" on storage.objects;
create policy "editor borra fotos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos' and (auth.jwt() ->> 'email') = 'tomas@calendario-rocio.app');
