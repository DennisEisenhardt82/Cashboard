-- =====================================================================
--  Vision Board – Ergänzung zur Datenbank
--  Einmalig im Supabase-Dashboard unter "SQL Editor" ausführen
--  (nach schema.sql, kann gefahrlos erneut ausgeführt werden).
-- =====================================================================

create table if not exists public.vision_cards (
  card        text primary key,                -- Kennung der Karte
  items       jsonb not null,                  -- [{text, done}, …]
  updated_at  timestamptz not null default now()
);

-- Nur angemeldete Nutzer (ihr beide) dürfen lesen und schreiben.
alter table public.vision_cards enable row level security;
drop policy if exists "vision_select" on public.vision_cards;
drop policy if exists "vision_insert" on public.vision_cards;
drop policy if exists "vision_update" on public.vision_cards;
create policy "vision_select" on public.vision_cards for select to authenticated using (true);
create policy "vision_insert" on public.vision_cards for insert to authenticated with check (true);
create policy "vision_update" on public.vision_cards for update to authenticated using (true) with check (true);

-- Privater Speicher für die Fotos: ohne Anmeldung nicht abrufbar.
insert into storage.buckets (id, name, public) values ('vision', 'vision', false)
on conflict (id) do update set public = false;
drop policy if exists "vision_fotos" on storage.objects;
create policy "vision_fotos" on storage.objects for select to authenticated using (bucket_id = 'vision');

-- Live-Abgleich zwischen Handy und PC
do $$
begin
  alter publication supabase_realtime add table public.vision_cards;
exception when duplicate_object then null;
end $$;
