-- Gymlog: Rezeptsammlung einrichten (zusätzlich zu setup.sql und setup-partner.sql)
-- In Supabase: SQL Editor → New query → diesen Text einfügen → Run.
-- Das Skript kann gefahrlos mehrfach ausgeführt werden.
--
-- Rezepte gehören der Person, die sie angelegt hat. Ist sie mit jemandem verbunden
-- (Partner-Funktion), dürfen beide alle Rezepte des Paares sehen, ändern und löschen.
-- Andere Konten sehen nichts.

-- 1) Tabelle für die Rezepte (Text, Zutaten, Schritte – Bilder und PDFs liegen im Speicher, siehe 2)
create table if not exists public.gymlog_recipes (
  id         text primary key,
  owner      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.gymlog_recipes enable row level security;
grant select, insert, update, delete on public.gymlog_recipes to authenticated;
revoke all on public.gymlog_recipes from anon;

drop policy if exists "Rezepte des Paares lesen"   on public.gymlog_recipes;
drop policy if exists "Eigene Rezepte anlegen"     on public.gymlog_recipes;
drop policy if exists "Rezepte des Paares ändern"  on public.gymlog_recipes;
drop policy if exists "Rezepte des Paares löschen" on public.gymlog_recipes;
create policy "Rezepte des Paares lesen" on public.gymlog_recipes for select to authenticated
  using (owner = (select auth.uid()) or owner = (select public.gymlog_partner_id()));
create policy "Eigene Rezepte anlegen" on public.gymlog_recipes for insert to authenticated
  with check (owner = (select auth.uid()));
create policy "Rezepte des Paares ändern" on public.gymlog_recipes for update to authenticated
  using (owner = (select auth.uid()) or owner = (select public.gymlog_partner_id()))
  with check (owner = (select auth.uid()) or owner = (select public.gymlog_partner_id()));
create policy "Rezepte des Paares löschen" on public.gymlog_recipes for delete to authenticated
  using (owner = (select auth.uid()) or owner = (select public.gymlog_partner_id()));

-- 2) Privater Speicher für hochgeladene PDFs und Rezeptbilder.
--    Dateipfad: <Konto-ID der Besitzerin/des Besitzers>/<Datei>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gymlog-recipes', 'gymlog-recipes', false, 15728640, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Gymlog Rezeptdateien lesen"    on storage.objects;
drop policy if exists "Gymlog Rezeptdateien anlegen"  on storage.objects;
drop policy if exists "Gymlog Rezeptdateien ändern"   on storage.objects;
drop policy if exists "Gymlog Rezeptdateien löschen"  on storage.objects;
create policy "Gymlog Rezeptdateien lesen" on storage.objects for select to authenticated
  using (bucket_id = 'gymlog-recipes' and (storage.foldername(name))[1] in ((select auth.uid())::text, (select public.gymlog_partner_id())::text));
create policy "Gymlog Rezeptdateien anlegen" on storage.objects for insert to authenticated
  with check (bucket_id = 'gymlog-recipes' and (storage.foldername(name))[1] in ((select auth.uid())::text, (select public.gymlog_partner_id())::text));
create policy "Gymlog Rezeptdateien ändern" on storage.objects for update to authenticated
  using (bucket_id = 'gymlog-recipes' and (storage.foldername(name))[1] in ((select auth.uid())::text, (select public.gymlog_partner_id())::text));
create policy "Gymlog Rezeptdateien löschen" on storage.objects for delete to authenticated
  using (bucket_id = 'gymlog-recipes' and (storage.foldername(name))[1] in ((select auth.uid())::text, (select public.gymlog_partner_id())::text));
