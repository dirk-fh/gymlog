# Rezepte einrichten (einmalig, ca. 10 Minuten)

Die Rezeptsammlung braucht zwei Dinge in Supabase: eine Tabelle mit Speicher (für Rezepte, Bilder und PDFs) und einen kleinen Server-Baustein, der Rezept-Webseiten ausliest.

Beides macht nur eine Person (wer das Supabase-Projekt verwaltet). Danach funktioniert es für beide Konten.

## 1. Tabelle und Speicher anlegen

1. Supabase öffnen → links **SQL Editor** → **New query**.
2. Den kompletten Inhalt von `setup-rezepte.sql` einfügen → **Run**.
3. Falls eine Warnung „destructive operation“ erscheint: bestätigen. Das Skript löscht keine Daten, es ersetzt nur gleichnamige Zugriffsregeln.
4. Erwartet: „Success. No rows returned“.

Voraussetzung: `setup-partner.sql` wurde vorher schon ausgeführt.

## 2. Link-Import einrichten (Edge Function)

1. In Supabase links **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Als Namen genau `rezept-import` eintragen.
3. Den Beispielcode im Editor komplett löschen und den Inhalt von `supabase-rezept-import.ts` einfügen.
4. **Deploy function** klicken.
5. In den Einstellungen der Funktion **Verify JWT** eingeschaltet lassen. Dann dürfen nur angemeldete Gymlog-Konten sie benutzen.

## 3. In der App

- Unten erscheint der Reiter **Rezepte**. Falls nicht: Profil (Kreis oben rechts) → Zusatzfunktionen → **Rezepte** einschalten.
- **+ Neu** öffnet das Hinzufügen-Fenster:
  - **Link einfügen**: Die App liest die Seite aus, zeigt das Rezept zum Prüfen und speichert es im einheitlichen Layout. Mehrere Links auf einmal (z. B. aus WhatsApp kopiert) werden nacheinander übernommen.
  - **PDF hochladen**: Die Datei wird unverändert gespeichert.
  - **Selbst eintragen**: Das Formular ist leer.
- In der Rezeptansicht erzeugt der **Teilen-Knopf** ein PDF im Rezeptlayout.

## Gut zu wissen

- Rezepte sind für beide Personen sichtbar und bearbeitbar, sobald die Konten verbunden sind.
- Die meisten Rezeptseiten (Chefkoch, Pick Up Limes, Blogs mit Rezept-Plugin …) hinterlegen ihre Rezepte maschinenlesbar. Fehlen diese Daten, werden Titel, Bild und Link übernommen, und das Rezept ist mit „ergänzen“ markiert.
- Speicher: Der kostenlose Supabase-Tarif hat 1 GB. Ein Rezept-PDF hat meist 0,1–1 MB, Bilder werden vor dem Hochladen verkleinert.
