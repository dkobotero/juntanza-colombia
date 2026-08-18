-- ============================================================
-- Juntanza Solidaria por Colombia — Esquema de base de datos
-- Pégalo COMPLETO en Supabase → SQL Editor → New query → Run.
-- Crea las tablas, la seguridad (RLS) y carga los datos iniciales.
-- ============================================================

-- 1) Tabla de configuración general (una sola fila, id = 1)
create table if not exists public.config (
  id         int primary key default 1,
  total      numeric      default 0,
  people     text         default '',
  sources    jsonb        default '[]'::jsonb,
  updated_at timestamptz  default now()
);

-- 2) Tabla de destinos de los fondos
create table if not exists public.destinos (
  id        bigint generated always as identity primary key,
  orden     int    default 0,
  name      text,
  zone      text,
  "use"     text,
  amount    numeric default 0,
  lat       double precision,
  lng       double precision,
  status    text    default 'En curso',
  epicenter boolean default false
);

-- 3) Seguridad a nivel de fila (RLS)
alter table public.config   enable row level security;
alter table public.destinos enable row level security;

-- Lectura pública (cualquier visitante puede LEER)
drop policy if exists "lectura publica config"   on public.config;
drop policy if exists "lectura publica destinos" on public.destinos;
create policy "lectura publica config"   on public.config   for select to anon, authenticated using (true);
create policy "lectura publica destinos" on public.destinos for select to anon, authenticated using (true);

-- Escritura solo para usuarios autenticados (administradores)
drop policy if exists "escritura admin config"   on public.config;
drop policy if exists "escritura admin destinos" on public.destinos;
create policy "escritura admin config"   on public.config   for all to authenticated using (true) with check (true);
create policy "escritura admin destinos" on public.destinos for all to authenticated using (true) with check (true);

-- 4) Datos iniciales
insert into public.config (id, total, people, sources)
values (1, 9200, '~500',
  '[{"label":"Taquilla inversa (efectivo)","val":5400,"color":"#EE7A2E"},
    {"label":"Venta de fotografías","val":1800,"color":"#3E2C5A"},
    {"label":"Barra solidaria","val":1400,"color":"#0033A0"},
    {"label":"Donaciones online","val":600,"color":"#CE1126"}]'::jsonb)
on conflict (id) do nothing;

insert into public.destinos (orden, name, zone, "use", amount, lat, lng, status, epicenter) values
 (1,'Fundación Manos por el Chocó','San José del Palmar · Chocó','Reconstrucción de viviendas en la zona del epicentro',2800,4.898,-76.238,'En curso',true),
 (2,'Asociación Reconstruir Risaralda','Pereira · Risaralda','Apoyo económico a familias de víctimas',2000,4.814,-75.694,'En curso',false),
 (3,'Colectivo Salud para el Valle','Cali · Valle del Cauca','Atención médica y material para heridos',1900,3.452,-76.532,'En curso',false),
 (4,'Red Solidaria de Caldas','Manizales · Caldas','Kits de emergencia, alimentos y agua',1300,5.070,-75.517,'Pendiente',false),
 (5,'Fundación Semillas de Armenia','Armenia · Quindío','Reparación de viviendas averiadas',1200,4.533,-75.681,'Pendiente',false);
