# Gymlog einrichten – Schritt für Schritt

Dauer: ca. 20 Minuten. Kosten: keine.

## Teil A – Supabase (Login und Datenbank)

1. Auf **supabase.com** ein kostenloses Konto anlegen (z. B. mit deinem GitHub-Konto anmelden).
2. **New project** → Name `gymlog`, ein sicheres Datenbank-Passwort vergeben (wird später nicht gebraucht, aber gut aufheben), Region **Central EU (Frankfurt)** → *Create*.
3. Links **SQL Editor** → *New query* → den kompletten Inhalt der Datei `supabase/setup.sql` einfügen → **Run**. Es sollte „Success“ erscheinen.
4. **Fremde Anmeldungen sperren:** Links **Authentication** → **Sign In / Providers** → *Allow new users to sign up* **ausschalten** → speichern.
   So kann sich niemand Fremdes ein Konto anlegen.
5. **Konten für euch beide anlegen:** **Authentication** → **Users** → *Add user* → *Create new user* → E-Mail und Passwort eintragen, Haken bei *Auto Confirm User* → *Create user*. Für deine Freundin wiederholen.
6. **Zugangsdaten holen:** **Project Settings** → **API** (bzw. *Data API* / *API Keys*):
   - *Project URL* (sieht aus wie `https://abcdefgh.supabase.co`)
   - den öffentlichen Schlüssel *anon public* bzw. *publishable* (**nicht** den `service_role`/*secret*-Schlüssel!)
7. Beide Werte in `js/config.js` zwischen die Anführungszeichen eintragen.

Der öffentliche Schlüssel darf im Code stehen: Ohne Login kommt man damit an keine Daten, und nach dem Login nur an die eigenen.

> Hinweis: Kostenlose Supabase-Projekte werden nach 7 Tagen ohne jede Nutzung pausiert. Solange ihr regelmäßig trainiert, passiert das nicht. Falls doch: im Supabase-Dashboard auf *Restore* klicken, es gehen keine Daten verloren.

## Teil B – GitHub Pages (App ins Internet stellen)

1. Deinen Freund bitten, dich als **Collaborator** ins Repository einzuladen (*Settings → Collaborators → Add people*). Die Einladung per E-Mail annehmen.
2. Im Repository: **Add file → Upload files** → alle Dateien und Ordner aus dem Gymlog-Ordner hineinziehen (`index.html`, `sw.js`, `manifest.webmanifest`, `css`, `js`, `assets`, `supabase`, …) → *Commit changes*.
3. **Settings → Pages** → *Source: Deploy from a branch* → Branch `main`, Ordner `/ (root)` → *Save*.
4. Nach 1–2 Minuten erscheint dort die Adresse, z. B. `https://name.github.io/repo/`.
5. Zurück in Supabase: **Authentication → URL Configuration** → *Site URL* auf diese Adresse setzen.

Hinweis: Ist das Repository privat, geht GitHub Pages nur mit einem bezahlten Konto. Es muss also **öffentlich** sein. Das ist unproblematisch: Öffentlich ist nur der Programmcode, eure Trainingsdaten liegen geschützt in Supabase.

## Teil C – Aufs Handy

Die Adresse im Handy öffnen und anmelden.

- **iPhone (Safari):** *Teilen* → *Zum Home-Bildschirm*
- **Android (Chrome):** Menü ⋮ → *App installieren*

Daten, die vorher im lokalen Modus auf dem Gerät gespeichert wurden, bietet die App nach dem ersten Login zur Übernahme an.

## Später etwas ändern

Geänderte Dateien wieder über *Add file → Upload files* hochladen. Die App lädt die neue Version beim nächsten Öffnen.
