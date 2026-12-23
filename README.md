# gridPM

**Vom leeren Blatt zum Projektplan.** Starte mit einem Projektauftrag und ergänze nur die Module, die dein Team braucht. Verbinde Arbeitspakete im Grid und sieh dieselben Aufgaben in Kanban und Zeitplanung. Für Scrum stehen Backlog und Sprints bereit.

[Classic, Scrum oder ein eigenes Projekt ausprobieren](https://gridpm.co/demo)

## Lokal starten

Docker mit Compose installieren und im Projektordner ausführen.

    docker compose up --build -d

Öffne http://127.0.0.1:3281 für den lokalen Arbeitsbereich. PostgreSQL speichert Änderungen im Docker-Volume. Unter http://127.0.0.1:3281/demo/spielen kannst du stattdessen eine temporäre Sitzung mit fiktiven Projekten starten. Nach 30 Minuten Inaktivität läuft diese Sitzung ab.

    docker compose stop

Die mitgelieferte Konfiguration ist für die lokale Nutzung mit Beispieldaten vorgesehen. Sie enthält lokale Testzugangsdaten und bindet nur an die Loopback-Adresse. Für einen produktiven Einsatz sind unter anderem eine geeignete Authentifizierung und eigene Zugangsdaten erforderlich.

## Tests

    node --test tests/*.test.mjs

Die Tests verwenden Node.js 24. Für die optionalen Browsertests Playwright installieren und GRIDPM_ORIGIN auf http://127.0.0.1:3281 setzen.

## Lizenz

Copyright 2026 Bollmann PM GmbH. Der eigene Programmcode steht unter AGPL-3.0-only, siehe LICENSE. Wer eine geänderte Version als Netzwerkdienst betreibt, muss den Nutzern den entsprechenden Quellcode gemäß Abschnitt 13 anbieten. Die Lizenz gewährt keine Markenrechte. Bootstrap Icons (MIT) und Inter (SIL OFL) haben eigene Lizenztexte in public/brand. Abhängigkeiten siehe package-lock.json.

### Optionale Einladungen über Resend

Im lokalen Kontenmodus (`SUPRGRID_LOCAL_ACCOUNTS=1`) kann die Administration nach der Projektanlage neue Teammitglieder einzeln per E-Mail einladen. Hinterlege dafür `RESEND_API_KEY`, `GRIDPM_MAIL_FROM` (verifizierter Absender) und `GRIDPM_APP_URL` (HTTPS-Adresse der eigenen Installation) in der Serverumgebung. Keine Schlüssel ins Repository einchecken. Der Einmalcode gilt 24 Stunden. Ohne Konfiguration bleibt der manuelle Weg über Einladungscodes verfügbar. Die öffentliche Demo verschickt keine Nachrichten.
