# Gymlog – Trainingstagebuch fürs Fitnessstudio

Browser-App (PWA) zum Dokumentieren von Krafttraining und Cardio. Läuft auf Handy, Tablet und PC und lässt sich als Icon auf den Startbildschirm legen.

## Stand (Version 1)

- **Profile:** mehrere Personen auf einem Gerät, jede mit eigenem Plan und eigenen Werten
- **Plan-Assistent:** Ziel (Muskelaufbau, Maximalkraft, Definition, Fettabbau, Mischtraining), Erfahrung und Trainingstage → fertiger Wochenplan (Ganzkörper, Push/Pull/Beine, Ober-/Unterkörper)
- **Training:** Werte vom letzten Mal, vorausgefüllte Sätze, Empfehlung pro Übung
- **Freies Training:** startet leer, Übungen werden während des Trainings einzeln gewählt (mit aktuellem Gewicht)
- **Pausen-Timer (optional):** zählt die Pause hoch, zeigt die Zielpause und speichert die tatsächliche Pause pro Satz
- **Trainingsverlauf:** alle Trainings nach Wochen, mit Details pro Satz
- **Übungskatalog:** 32 Übungen mit eigenen Piktogrammen, Filter, Suche, Detailansicht mit Verlauf, eigene Übungen mit eigenem Foto
- **Fortschritt:** Gewichtskurve je Übung, geschätztes Maximum, Wochenvolumen, Bestwerte
- **Offline-fähig** über Service Worker

## Steigerungslogik

Doppelte Progression, angelehnt an gängige Empfehlungen zum Krafttraining (z. B. das ACSM-Positionspapier zur Progression):

| Situation beim letzten Training | Empfehlung |
|---|---|
| Alle Sätze am oberen Ende des Wiederholungsbereichs | Gewicht um den kleinsten Sprung erhöhen (1 / 2,5 / 5 kg), wieder unten im Bereich starten |
| Im Bereich, aber noch nicht oben | Gewicht halten, +1 Wiederholung anpeilen |
| Unter dem Bereich | Gewicht halten |
| Zweimal hintereinander unter dem Bereich | ca. 10 % reduzieren |
| Über 3 Wochen Pause | mit ca. 90 % wieder einsteigen |
| Cardio | Dauer um höchstens ~10 % pro Einheit steigern bis zur Zieldauer |

Wiederholungsbereiche, Satzzahl und Pausen hängen vom Ziel ab (siehe `js/coach.js`).

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Grundgerüst |
| `css/app.css` | Design |
| `js/exercises.js` | Übungskatalog – **hier neue Übungen eintragen** |
| `js/pictograms.js` | Piktogramme der Übungen (gleiche ID wie im Katalog) |
| `js/coach.js` | Ziele, Planerstellung, Empfehlungen |
| `js/store.js` | Datenspeicher (lokal oder Supabase) |
| `js/config.js` | Supabase-Zugangsdaten |
| `supabase/setup.sql` | Datenbank-Tabelle und Zugriffsregeln |
| `js/app.js` | Bildschirme und Bedienung |
| `sw.js`, `manifest.webmanifest`, `assets/` | Installierbarkeit, Offline, Icons |

## Login und Geräte-Abgleich

- Ohne Eintrag in `js/config.js` läuft die App im **lokalen Modus** (Daten nur auf dem Gerät, mehrere Profile).
- Mit Supabase-Zugangsdaten in `js/config.js`: **Login per E-Mail und Passwort**, jede Person hat ein eigenes Konto und sieht nur ihre eigenen Daten (abgesichert über Row Level Security, siehe `supabase/setup.sql`).
- Änderungen werden sofort auf dem Gerät gespeichert und im Hintergrund hochgeladen – Training ohne Netz im Studio funktioniert. Ein Punkt am Profilbild zeigt, wenn noch etwas hochgeladen werden muss.
- Beim Zurückkehren in die App werden Änderungen von anderen Geräten geholt.

**Einrichtung:** siehe [EINRICHTUNG.md](EINRICHTUNG.md).