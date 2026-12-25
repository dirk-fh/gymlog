-- Gymlog: Datenbank einrichten
-- In Supabase: SQL Editor → New query → diesen Text einfügen → Run.
--
-- Pro Person (Login) gibt es genau eine Zeile mit allen Trainingsdaten.
-- Row Level Security sorgt dafür, dass jede Person nur ihre eigene Zeile
-- lesen und ändern kann – auch wenn jemand den öffentlichen Schlüssel kennt.

create table if not exists public.gymlog_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.gymlog_data enable row level security;

-- Angemeldete Nutzer dürfen die Tabelle grundsätzlich verwenden;
-- welche Zeilen, regeln die Policies unten (nur die eigene).
-- Nicht angemeldete Besucher (anon) bekommen bewusst keinen Zugriff.
grant select, insert, update, delete on public.gymlog_data to authenticated;
revoke all on public.gymlog_data from anon;

drop policy if exists "Eigene Daten lesen"   on public.gymlog_data;
drop policy if exists "Eigene Daten anlegen" on public.gymlog_data;
drop policy if exists "Eigene Daten ändern"  on public.gymlog_data;
drop policy if exists "Eigene Daten löschen" on public.gymlog_data;

create policy "Eigene Daten lesen"   on public.gymlog_data for select to authenticated using ((select auth.uid()) = user_id);
create policy "Eigene Daten anlegen" on public.gymlog_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Eigene Daten ändern"  on public.gymlog_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Eigene Daten löschen" on public.gymlog_data for delete to authenticated using ((select auth.uid()) = user_id);
