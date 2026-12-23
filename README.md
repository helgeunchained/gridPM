# gridPM

Projektmanagement für klassische und agile Teams mit Gantt, Kanban, Canvas, Ressourcenplanung und Projektcontrolling.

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
