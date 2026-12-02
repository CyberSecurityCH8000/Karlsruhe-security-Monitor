# Abnahme und Reparaturstand – 02.12.2026

Ausgangsstand: d8d21736e83a3ff89528570ea2d1f8ef12db50b3 (main). Vor Änderung alle vier Workflows und fünf Feedskripte geprüft. Keine Zugriffsrechte geändert. Die private Sites-Karte ist ein separates Projekt.

## In diesem Lauf behoben und tatsächlich geprüft

- `update_global.py` enthielt literale Backslash-n-Sequenzen und war nicht ausführbar (SyntaxError Zeile 29). Die vorhandenen Entry-Points nutzen jetzt einen gemeinsamen validierten Importer.
- NINA (nur Karlsruhe), DWD (Deutschland), GDACS (weltweit) und AA-Änderungsfeed wurden am 02.12. tatsächlich erfolgreich abgerufen. Exakte Zeiten und Quellenzeiten stehen in `source-status.json`, individuelle GDACS-Zeiten zusätzlich am Ereignis. Ein frischer Abruf macht ein älteres Ereignis nicht neu.
- Fehler ersetzen keine letzten geprüften Daten. Statusdatei enthält Quellenfehler, letzten Erfolg und Alter. DWD-Quellenzeit wird auf grobe Veraltung geprüft; Links, Koordinaten und nichtendliche Zahlen werden validiert.
- CISA-Liveabruf lieferte HTTP 403. Kein erfolgreicher KEV-Import behauptet. Ein vorhandener letzter Stand bleibt bei späteren Fehlern erhalten; derzeit kein geprüfter lokaler KEV-Stand vorhanden. CISA-Panel fragt einen lokalen Snapshot ab, damit ein Client-CORS-Fehler nicht als Integration ausgegeben wird.
- Die bestehenden Warnungsworkflows speichern auch bei Teilausfällen erfolgreiche Daten und Fehlerstatus, melden den Job danach als fehlgeschlagen und verwenden dieselbe Schreib-Concurrency wie die Polizei-/Verkehrsaktualisierung. Bestehende Zeitpläne erhalten, keine neue Aufgabe.
- Offlinearchiv ergänzt: nur öffentliche Dateien derselben Origin, normalisierte Cache-Schlüssel ohne wachsende Zeitstempelvarianten, keine GPS-/Push-Abonnements oder privaten API-Antworten. Originale Datenzeiten bleiben erhalten. Offlinehinweis und Löschknopf. Kartenkacheln werden nicht massenhaft gespeichert. Leaflet lokal abgelegt (BSD-2-Clause, Lizenz im vendorten Header); externe Kartenanbieter bleiben attribuiert.
- GPS-Erklärung präzisiert: App speichert/sendet Koordinaten nicht an Pushdienst; sichtbarer Kartenausschnitt kann beim Kartenanbieter erkennbar sein. Referrer unterdrückt. Bestehende GPS-Anfrage-/Entfernen-Funktionen und Julia-/DWD-Push bleiben erhalten.

## Automatisierte Ergebnisse

- `python -m unittest discover -s tests -v`: 6 bestanden. Fehlererhalt, gültige leere NINA-Liste, DWD-Wrapper und String-ID, GDACS-Koordinaten/Quelllink, AA-Links/Originaldatum, atomarer Erfolg mit getrennter Quellenzeit.
- `node tests/check-js.cjs`: alle sechs Inline-Skripte sowie Serviceworker/Statusmodul syntaktisch gültig.
- `node tests/test-sw.cjs`: Cache behält Originaldatum offline, verwirft kaputte JSON-Ersatzantwort, ignoriert private APIs und Fremd-Origin.
- `python -m compileall -q scripts`: bestanden.
- Diese Tests sind keine Endgeräte-Push-, PWA-Installation- oder GPS-Hardware-Abnahme.

## Offene Abnahmepunkte – kein Gesamtgrün

| Bereich | Tatsächlicher Stand / nächste Abnahme |
|---|---|
| NINA | Karlsruhe-Dashboard erfolgreich. Keine bundesweite NINA-Sammelabdeckung. Geometrie im Dashboard häufig nicht vorhanden; keine Ersatzpunkte erfunden. |
| DWD / GDACS / Reise | Abruf und Parser geprüft. UI-/Live-PWA-Readback nach Veröffentlichung gesondert dokumentieren. AA ist Änderungsfeed, keine vollständige Reisewarnungsliste. |
| Demonstrationen | UI fragt demonstrations.json, Datei und amtlicher deutschlandweiter Import fehlen. Externe Kalender sind keine erfolgreiche Integration. Ankündigungen nie als Gefahr klassifizieren. |
| Feuerwehr / Versorgung | Nur veröffentlichte NINA-/Polizeihinweise und externe Quellen. Keine vollständige Einsatz- oder Versorgungsdatenintegration. |
| Cyber | CISA 403 offen; BSI/CERT bisher nur Links. Keine lokale Sicherheitsbewertung ableiten. |
| Weltweiter Push | Bestehender Supabase-DWD-/Julia-Dienst extern; Backend nicht in diesem Repository. Weltweite abonnierbare Kategorien und echte Hintergrundzustellung noch nicht nachgewiesen. Keine automatische Testnachricht an Nutzer gesendet. |
| Straßenbahn-Livepositionen | Kein nachgewiesener GPS-Feed integriert. GTFS-Soll/Prognosen sind keine Fahrzeug-GPS-Positionen. |
| Offlinearchiv | Automatisierte SW-Regression bestanden; echte Offline-PWA-/Mobilgeräteprüfung noch offen. Alte Snapshots bleiben ausdrücklich keine aktuellen Warnungen. |
| GPS | Auf Anfrage lokal, Entfernen vorhanden. Hardware-/Berechtigungsfälle noch live zu prüfen. |
| Sicherheit / Datenschutz | Cache-/Link-/Koordinaten-/Fehlerprüfungen ergänzt. Keine vollständige Penetrationsprüfung; Push-Abmeldung/Backend-Aufbewahrung und Datenschutzangaben noch prüfen. |

Keine lückenlose externe Abdeckung und keine vollständige Fertigstellung behauptet. Weitere Reparaturen im bestehenden Auftrag fortsetzen. Keine zusätzliche Fortschrittsbenachrichtigung.

## Nachweis nach Veröffentlichung, 02.12.2026 ca. 17:14–17:18 Uhr

Die bestehenden GitHub-Actions `Amtliche Warnungen aktualisieren` (Run 46923590090) und `Polizei und Verkehrsmeldungen aktualisieren` (46923590316) sind erfolgreich durchgelaufen. Im Warnungsjob sind die automatisierten Regressionsprüfungen, der tatsächliche Quellenabruf und das Veröffentlichen jeweils erfolgreich. Pages-Run 46923684885 ist erfolgreich (Datenfolgecommit 75fff18804b5c64a3ae801470644e689905d01d5).

CISA konnte im GitHub-Runner tatsächlich erfolgreich abgerufen werden (17:14:11 Europe/Berlin; Katalogquellenzeit 30.11.2026 19:44:39Z). Der vorherige HTTP403 betraf diesen lokalen Prüfpfad, nicht einen nachgewiesenen dauerhaften Anbieterfehler. Der Produktionsstatus und der KEV-Inhalt wurden unabhängig gelesen, das CISA-Panel im Browser zeigt 30 neueste Katalogeinträge. Kein lokaler Angriff daraus abgeleitet.

Live-PWA im Desktop-Browser: Quellenstatus für NINA, DWD, GDACS, AA und CISA sichtbar; DWD 419 Warnungen, GDACS 78 veröffentlichte Ereignisse mit weiterhin notwendiger Prüfung der individuellen Gültigkeit. Peru-Suche findet den Original-Reisehinweis. Karlsruhe-Auswahl, Hybridkarte und Zoom wurden bedient, Satellitenkacheln und Ortsbeschriftungen visuell sichtbar. Demonstrationsdaten fehlen weiterhin ausdrücklich. Keine Hardware-GPS-, Mobile-Installation-, echte Offline- oder Hintergrund-Push-Abnahme vorgenommen. Browser-Erweiterungs-Logfehler stammen von chrome-extension://, kein Nachweis eines App-Fehlers. Nicht alle Abnahmepunkte erfüllt.

## Individuelle GDACS-Gültigkeit korrigiert

Der SEARCH-Endpunkt liefert auch ältere Ereignisse (in diesem Abruf bis 2025 zurück). Sie dürfen trotz frischem Abruf nicht als aktuelle Warnungen gelten. Die Ansicht blendet Ereignisse mit vor dem heutigen Kalendertag abgelaufenem Quellzeitfenster standardmäßig aus; ein eigener Archivschalter macht sie wieder sichtbar. Start-/Ende und Quellenänderung bleiben je Ereignis als Originalwerte sichtbar, fehlende Zeitzone wird nicht erfunden. Auch ein noch nicht abgelaufenes Fenster ist keine unabhängige Bestätigung fortdauernder Gefahr. DWD-Quellenepoch wird lesbar formatiert; Leaflet-Symbole sind im begrenzten öffentlichen Offlinearchiv ergänzt. Alle sechs Parser-/Erhaltungstests und beide JS-Prüfungen erneut bestanden. Noch kein Gesamtgrün.

Live-Nachprüfung der veröffentlichten Archivkorrektur (ca. 17:20 Uhr): Pages-Run 46924405603 erfolgreich für b2b9612756ff50b9d6bb23460c8e624273cf4ef7. Die GDACS-Ansicht zeigt standardmäßig 0 von 78 Ereignissen, deren Quellzeitfenster sämtlich vor heute enden; das bedeutet keine globale Entwarnung. Der Archivschalter wurde im Browser tatsächlich aktiviert: 78 historische Einträge mit individuellen Originalzeitfenstern und deutlicher ARCHIV-Kennzeichnung sichtbar. Damit wird ein frischer Abruf alter Ereignisse nicht mehr als aktuelle Gefahrenlage angezeigt. Geräte-Push, GPS-Hardware, bundesweite Demonstrationen und weitere in der Tabelle genannte Punkte bleiben offen.
