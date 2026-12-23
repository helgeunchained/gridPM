# GridBot erweitern

Der HTTP-Handler in server.mjs ermittelt die Identität und filtert den Workspace. gridbot.mjs lädt nur persönliche Einstellungen und Verläufe. Die Mandanten- und Benutzerkennung kommen vom Server. Bei jeder Anfrage werden die aktuellen Rollen und die Leserechte an den beteiligten Projekten geprüft.

## Modelladapter

Ein Adapter stellt id, label, defaultModel, models() und complete({model, messages, signal}) bereit. models liefert erlaubte Modellnamen, complete liefert Klartext. Der Server injiziert den Adapter über den Parameter provider von gridbot. Für den lokalen Betrieb ist nur localProvider aktiviert. Der Testadapter in tests/bot-skills.test.mjs demonstriert den Austausch ohne Netzwerk.

Für einen externen Anbieter muss die Anwendung zuerst die erlaubten Endpunkte, die Freigabe zur Datenübermittlung und die serverseitige Schlüsselverwaltung pro Nutzer und Unternehmen klären. Derzeit speichert gridbot_settings nur den Modellnamen. Vor parallelem Betrieb mehrerer Anbieter auch die Anbieter-ID speichern. Kein automatischer Wechsel zu einem Cloud-Dienst bei einem lokalen Fehler.

## Skill hinzufügen

1. In skills.mjs eine eindeutige ID, den sichtbaren Titel, eine Erkennungsregel und bei Bedarf ein zusätzliches Recht registrieren. Die Reihenfolge entscheidet. Der letzte Eintrag ist die allgemeine Projektfrage.
2. Weitere Rechte in public/project-data.js deklarieren und in der Rollenmatrix testen. Bestehende Rollen behalten beim Update ihre bisherigen Bot-Funktionen bis zum ersten Speichern der neuen Matrix. Admin hat alle Rechte.
3. Berechnungen mit den freigegebenen Projektdaten im Server ausführen. Für Modellantworten einen Prompt in prompts.mjs hinterlegen und die Version erhöhen. Der Adapter bekommt keine Workspace-Objekte, Zugangsdaten oder privaten Chats.
4. Eine neue Darstellung als typisiertes visual im Server erzeugen und in botVisual in public/app.js rendern. Modellantworten bleiben Text. Historische Antworten behalten die Werte zum Antwortzeitpunkt.
5. Tests für die Erkennung, verweigerte Rechte, Kontextwechsel und fehlende Daten ergänzen. Alle Tests laufen mit node --test tests/*.test.mjs.

## Aktionen und Bestätigung

bot/actions.mjs erkennt Aufgabenanlage, Statuswechsel und Projektanlage. Der Server erstellt einen Entwurf aus erlaubten Feldern und führt die Validierung auf einer Kopie aus. Der Chat enthält die Vorschau, die Revisionsnummer und einen einmaligen Bezeichner. Ein eingegebenes Ja ist keine Bestätigung.

Nur die Operation confirm darf den serverseitig gespeicherten Befehl ausführen. Die normalen Berechtigungen und Projektregeln gelten erneut. Die Datenbanktransaktion sperrt den Workspace und aktualisiert den persönlichen Chat mit Versionsvergleich. Bei einem Konflikt wird die gesamte Änderung zurückgerollt. Bei jeder Überarbeitung wechselt der Bezeichner. Die Demo arbeitet separat im Arbeitsspeicher.

Projekt- und Item-Verweise speichern die Originalbezeichnung und die Ziel-IDs. Bei Mehrdeutigkeit zeigt der Client eine Auswahl. Die Modellantwort selbst darf weder HTML noch ausführbare Befehle vorgeben.
