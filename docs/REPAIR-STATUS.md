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

## Weitere Prüfung 02.12.2026 ab 18:40 Uhr

Der bestehende Supabase-Backendquellstand wurde erstmals tatsächlich über den verbundenen Projektdienst geöffnet (Deutschland Sicherheitsmonitor, security-push Version 3). Drei vorhandene Push-Tabellen haben RLS aktiviert, per lesender Metadatenabfrage bestätigt. Keine Tabellen-/Freigaberechte geändert.

DWD-Anmeldung und Abmeldung wurden repariert: nur validierte bekannte HTTPS-Pushdienst-Endpunkte und Schlüssel werden akzeptiert. Ein vorhandenes Abonnement darf nur mit passenden eigenen Browser-Abonnementschlüsseln überschrieben/gelöscht werden; die frühere reine Endpoint-Abmeldung ohne Besitznachweis wird abgewiesen. Vor dem Versand werden bestehende DWD-Endpunkte erneut validiert. Ein separater DWD-Abmeldeknopf lässt Julias separat gespeichertes Abonnement bestehen. Keine echten Nutzerabonnements zum Test geändert und keine Test-Pushnachricht versandt.

Version 4 wurde auf demselben vorhandenen Edge-Function-Dienst bereitgestellt, JWT-Einstellung und bestehende VAPID-/Dispatch-Konfiguration erhalten. `tests/test-push.cjs` prüft mit ausschließlich fiktiver Datenbank sechs Schutzfälle: fremder Host abgewiesen, Endpoint ohne Schlüssel abgewiesen, fremder Besitznachweis abgewiesen, legitime Fixture-Anmeldung/-Abmeldung, Dispatch ohne Geheimnis abgewiesen. Tatsächliche öffentliche Backend-HTTP-Prüfergebnisse stehen in push-live-verification-20261202.json. Ein erfolgreicher Registrierungs-/Negativtest beweist keine Endgeräte-Zustellung.

`supabase/functions/security-push/index.ts` ist eine sichere Quellvorlage: private Konfigurationswerte sind durch Umgebungsvariablen ersetzt, keine Geheimnisse ins öffentliche Git übernommen. Diese Vorlage nicht blind neu bereitstellen, bevor VAPID_PRIVATE_KEY und DISPATCH_SECRET sicher im vorhandenen Projekt hinterlegt sind; die live getestete Version 4 erhält die bestehende Konfiguration. Weitere weltweite Pushkategorien, Lieferung an reale Endgeräte, Demonstrationsimport, Straßenbahn-GPS und Versorgung bleiben offen. Kein Gesamtgrün.

## Ergänzung 02.12.2026 ab 22:45 Uhr: amtliche Versammlungstermine

Der bereits geprüfte Push-Reparaturcommit wurde mit erwartetem unverändertem Branch-Kopf gesichert. Die Testdateien sind erneut ausgeführt: sechs bisherige Parserprüfungen, zwei neue Versammlungsprüfungen, Inline-JavaScript, Offline-SW und Push-Besitznachweise bestanden.

Die amtliche Polizei-Berlin-Seite mit festen Tabellenspalten wurde tatsächlich abgerufen und gegen ihren Inhalt geprüft. Neuer begrenzter Import `scripts/demonstrations.py`: heute bis 30 Tage voraus, doppelte Tabellenzeilen dedupliziert, lokale Berlin-Zeitzone, abgelaufene eindeutige Endzeiten ausgeschlossen. Bei unklarer Übernacht-Endzeit wird kein Datum erfunden. Fehlende/umgestellte Tabelle löst Fehler aus und erhält den letzten Snapshot. 343 angekündigte Termine wurden beim tatsächlichen Abruf am 02.12.2026 22:48 Uhr gesichert. Quelldatenzeit individuell nicht angegeben, Anbieter aktualisiert laut Seite zweimal täglich. Keine Koordinaten geliefert: deshalb bewusst keine Punkte oder Aufzugswege gezeichnet. Nur neutrale Bekanntmachungen, keine Gefahrenklassifikation.

Der vorhandene Warnungsrefresh übernimmt denselben Import über seine bisherigen Zeitpläne und speichert `demonstrations.json` plus den getrennten Quellenstatus. Die Kartenansicht zeigt die tatsächliche Berliner Teilabdeckung und Links zur amtlichen Terminquelle. Keine vollständige bundesweite Abdeckung; weitere Städte bleiben offen. Quelle: https://www.berlin.de/polizei/service/versammlungsbehoerde/versammlungen-aufzuege/ . Keine eigene offene Datenlizenz angegeben; nur faktische öffentliche Termine mit Quellenverweis. Automatisierte Parser- und Live-Datenprüfung sind bestanden; Live-PWA-Readback nach dieser Veröffentlichung gesondert prüfen. Kein Gesamtgrün.

Nachprüfung derselben Veröffentlichung (ca. 22:52 Uhr): Die Live-PWA zeigt den eigenen DWD-Abmeldeknopf und 343 angekündigte Berliner Termine mit expliziter Teilabdeckung. Im Browser wurden 343 Links „Amtliche Terminquelle“ gezählt und der Kartenebenenschalter bedient; mangels amtlicher Koordinaten werden keine Marker behauptet. Der bestehende Warnungsworkflow für 21865f810a74272a3286696e93da322a8433bd1b ist erfolgreich durchgelaufen; Quellenstatus und tatsächlicher Abruf der Versammlungstermine gegen 22:50 Uhr sind in der PWA sichtbar. Keine echte Abmeldung, keine Test-Pushzustellung und keine Hardware-GPS-Abfrage ausgelöst. Alle offenen Abnahmen bleiben erhalten.

## Prüfung und GPS-Reparatur am 03.12.2026

Neuester main-Quellstand a81db924713c68e82d590904480e91a46c26a4d8 und vorhandene Workflows vor Änderung gelesen. Einmalige Standortanzeige in `device-location.js` ausgelagert, gleicher Bedienablauf erhalten. Ungültige Koordinaten/Genauigkeit werden verworfen. Ein erneuter Abruf oder Entfernen entwertet ältere asynchrone Antworten. Sichere Browserumgebung ist erforderlich. Erfassungszeit wird nur angezeigt, wenn das Gerät sie tatsächlich liefert. Keine Speicherung, kein Standort-Upload, keine Hintergrundortung.

`tests/test-location.cjs` simuliert Gerät und DOM: keine Abfrage ohne Klick, Entfernen während laufender Abfrage, konkurrierende Antworten, gültige Position, Entfernen vorhandener Markierung, ungültige Daten, verweigerte Berechtigung und unsicherer Kontext geprüft. Das sind synthetische Rückrufe, keine Hardware-GPS-Abnahme. Acht Python-Quellenprüfungen sowie JS-Syntax, Offlinearchiv und Push-Besitznachweise erneut bestanden. Die beiden bestehenden Warnungsworkflows verwenden nun ausdrücklich Node 24 für diese Tests und führen zusätzlich GPS- und Push-Prüfungen aus. Zeitpläne und Zugriffsrechte unverändert. Die Standortfunktion wird im vorhandenen begrenzten Offlinearchiv mitgesichert.

Alle anderen offenen Abnahmen bleiben offen, insbesondere echte mobile PWA-/Offline-/GPS-Hardwareprüfung, weltweiter Hintergrund-Push, Straßenbahn-GPS und vollständige bundesweite Quellenabdeckung. Kein Gesamtgrün und keine unbestätigten Positionen behauptet.


Nachprüfung am 03.12.2026 gegen 00:19 Uhr: Öffentliche Dateien `device-location.js`, `sw.js` und `lage.html` per HTTP abgerufen und SHA256-identisch zum geprüften Quellstand 7857a824c960c8ef2bf5f11be32eaff72d0bbb68 bestätigt. Bestehender Warnungsworkflow 46992790664 mit Node24 und GPS-/Push-/Offline-Prüfungen erfolgreich; zugehörige Pages-Bereitstellung aa805f8246458f8eab510ec73daf0d8fbf466411 erfolgreich. Live-PWA im Browser geöffnet: Quellenstatus mit tatsächlichem Abruf 00:14:54/56, 347 Berliner Termine mit ausdrücklicher Teilabdeckung, DWD und Cyberdaten sichtbar. Standortknopf „Position entfernen“ bedient und sichtbare Rückmeldung „Position entfernt.“ bestätigt. Keine Ortungsberechtigung, echte GPS-Position, Pushanmeldung/-abmeldung oder Testzustellung ausgelöst. Diese Prüfung ersetzt keine offene Hardware- oder vollständige Integrationsabnahme; kein Gesamtgrün.

## GDACS-Quellenreparatur am 03.12.2026 gegen 05:28 Uhr

Aktueller main-Stand 9f544d857edc26493806ea80beeeecc518064d94 und beide bestehenden Warnungsworkflows vor Änderung geprüft. Ungefiltertes GDACS-SEARCH lieferte weiter vorwiegend historische Ereignisse. Offizielle Feedreferenz https://www.gdacs.org/feed_reference.aspx und tatsächliches GeoRSS https://www.gdacs.org/xml/rss.xml geöffnet. Neu importiert: 144 echte veröffentlichte Ereignispunkte, Feedzeit 03.12.04:25:01 UTC, Abruf 04:28:12 UTC. RSS-Zeit ist getrennt von Ereigniszeit; Original-Zeitfenster inkl. zukünftiger Angaben erhalten und in der Oberfläche ausdrücklich gekennzeichnet. Keine neue Gefahrenbehauptung aus Abrufdatum oder iscurrent-Feld. Exakte GDACS-Koordinaten, Ereignistypen und Originalberichte übernommen, keine Wege oder Polygone erfunden. RSS nennt public domain; einzelne Ressourcen nennen European Union CC BY 4.0, Attribution und Link dokumentiert.

Parser liest UTF-8-BOM und RFC-Zeiten, verwirft ungültige Punkte/Links und veraltete oder undatierte Feeds. Fehler erhalten den vorherigen Snapshot. Bestehende JSON-Kompatibilität bleibt erhalten. Zwei neue Regressionstests prüfen BOM, genaue Koordinaten/Zeitfenster, fehlende individuelle Quellzeit, Zukunftsfenster, veraltete Feeds und ungültige Punkte. Insgesamt zehn Python-Tests sowie JS-Syntax, Offlinecache, Push-Besitznachweise und GPS-Simulation bestanden. Tatsächlicher GDACS-HTTP-Abruf und Parsing erfolgreich; produktive Bereitstellung und UI-Readback nach diesem Commit separat zu prüfen. Lokaler CISA-Abruf lieferte403, letzter Katalog blieb erhalten; dies belegt keinen globalen Ausfall. Keine fremden Abonnements geändert. Alle offenen Hardware-/Push-/GPS-/bundesweiten Abnahmen bleiben offen, kein Gesamtgrün.


Produktive Nachprüfung 03.12.2026 ca.05:33: Warnungsworkflow47035607953 erfolgreich, Pages-Deployment zu ac8b643520495727454414670771d6ef13cdf4e8 erfolgreich. Live-PWA zeigt den tatsächlichen GDACS-Abruf05:29:38 und Quellenzeit04:25:01UTC. 144 veröffentlichte Ereignisse geladen; Standardansicht filtert vergangene Quellzeitfenster, das verbleibende zukünftige Fenster ist ausdrücklich markiert. Archivschalter tatsächlich bedient:144Einträge auswählbar, einzelne abgelaufene Fenster sichtbar als ARCHIV gekennzeichnet. Die ersten100Karten sind die bestehende Anzeigebegrenzung. Keine Behauptung, dass alle geladenen Ereignisse aktuell andauern. NINA/DWD/AA/CISA/Berliner Quellenstatus tatsächlich erfolgreich im produktiven Runner; lokaler CISA403 damit keine globale Störung. Keine Hardware-GPS- oder Push-Zustellprüfung, keine Gesamtfertigstellung.

## Offlinearchiv-Reparatur am 03.12.2026 gegen 05:50 Uhr

Neuester main-Stand 3d8fb817a9379f2c5381cf5d18fdd2354f88966f, vorhandene Warnungsworkflows und Service Worker vor Änderung gelesen. Beobachteter Codefehler: Ein HTTP503 wurde als Antwort weitergegeben, obwohl derselbe öffentliche Snapshot bereits gültig im Offlinearchiv lag. Nun fallen auch nicht erfolgreiche HTTP-Antworten auf diesen letzten gespeicherten Stand zurück; dessen ursprünglicher Abrufzeitpunkt bleibt erhalten. Ohne gespeicherten Stand wird weiterhin503 mit sichtbarem Offlinehinweis geliefert. Keine privaten APIs, Pushdaten oder Fremdquellen werden archiviert; Cachegrenzen und übrige Funktionen erhalten.

Regression mit simuliertem503 nach gültigem Onlineabruf: letzter JSON-Stand und Zeitstempel erhalten, Cache unverändert; ohne vorhandenes Archiv503. Weiterhin bestanden: zehn Python-Tests, JS-Syntax, fehlerhafte JSON-Antworten, Netzwerkausfall, API-/Fremdhost-Ausschluss, Push-Besitznachweise und GPS-Simulation. HTTP503 ist hier gezielt simuliert, keine Behauptung einer echten Netzausfall-/Hardware-Abnahme. Produktiver Quellenrefresh ist separat anhand der Workflow-/Live-Nachweise zu beurteilen. Weltweiter Push, echte mobile Offline-/GPS-Tests, Straßenbahnpositionen und vollständige bundesweite Abdeckung bleiben offen. Kein Gesamtgrün.


Nachprüfung derselben Reparatur gegen05:54 Uhr: Die bestehende Warnungsworkflow-Datei wurde um Push-Pfade für ServiceWorker, Standort-/Statusmodule, beide HTML-Ansichten und tests erweitert; derselbe vorhandene Workflow und Zeitplan, keine neue Aufgabe. Workflow47038311797 zu094b3268bd2504088a8c8e57c04b242857d8f543 führte die Regressionen erfolgreich aus; zugehörige Pages-Bereitstellung1d1a62b2f6670a4fcd28bca76521fe1fbb23e7f8 erfolgreich. Live sw.js per HTTP abgerufen, SHA256-identisch zur lokalen getesteten Reparatur(3666Bytes). Lokaler tatsächlicher Refresh: NINA,DWD,GDACS,Reiseänderungen,Berliner Termine erfolgreich; CISA lokal403, letzter Katalog erhalten. Der produktive Runner war erfolgreich. Keine echte Offline-Netztrennung am Endgerät und keine Hardware-/Pushzustellung daraus abgeleitet. Sämtliche übrigen offenen Abnahmen bleiben offen.

## NINA-Bundeskanäle am 03.12.2026 gegen 07:40 Uhr

Aktueller main-Stand2cb0c55e66f0449a875c7be026a1d89c4bb5f5ea und vorhandene Workflows vor Änderung gelesen. Vier tatsächliche öffentliche BBK/NINA-Indizes unter warnung.bund.de/api31 abgefragt: MoWaS,KATWARN,BIWAPP,Polizei. Erster Abruf lieferte7/0/0/0 IDs. Jede ID über amtliches Warning-JSON mit identifier-Abgleich, Public/Actual-Prüfung, deutscher CAP-Information und Quellenzeit gelesen; amtliches GeoJSON separat abgerufen und Koordinaten validiert. Warngebiete werden als Originalgeometrien übernommen, keine Mittelpunkte oder Einsatzstellen erfunden. Alte weiter gelistete Warnungen behalten ihre individuelle Quellenzeit; neuer Abruf ist keine neue Gefahrenbestätigung. Keine neue Pushkategorie. DWD bleibt separat, LHP ist hier nicht angebunden. Nullwerte bedeuten keine Entwarnung oder vollständige Einsatzlage.

`scripts/nina_national.py` begrenzt Detailabrufe auf128 IDs und bewahrt bei Index-/neuen Detailfehlern den letzten Snapshot. Bei schon vorhandenen Detailfehlern bleibt dessen ursprüngliches Datenalter erhalten. Unbekannte Geometrie bleibt leer und als Problem dokumentiert. Nicht mehr gelistete Warnungen werden getrennt archiviert, ohne daraus technische Entwarnung abzuleiten; CAP-Cancel und veröffentlichte abgelaufene Fenster werden explizit unterschieden. Testmeldungen werden nicht als Gefahren übernommen. Originaltexte als Text statt HTML gerendert, keine pauschale Lizenzfreiheit behauptet; Herausgeber/Originale beachten.

Neue schaltbare NINA-Warngebiete und Textliste in derselben vorhandenen PWA, separate bundesweite Teilabdeckung und Quelle/Abruf/Quellenalter. Karlsruher Altansicht, DWD, GDACS, Reiseänderungen, Demonstrationen, Cyberdaten, GPS und Push bleiben erhalten. Öffentlicher NINA-Snapshot und neues Modul im bestehenden Offlinecache ergänzt; keine privaten oder Pushdaten archiviert. Vier neue Tests für exakte Polygone/Quellzeit, Testmeldungs-Ausschluss, unzulässige Geometrie, Fehler-/Entfernungsfall und Zeitzonen; insgesamt14 Python-Prüfungen plus JS-Syntax, Offline-/HTTP503-, Push- und GPS-Regression bestanden. Tatsächlicher Live-NINA-Import erfolgreich; CI/Live-PWA nach Bereitstellung separat nachprüfen. Andere offene Abnahmen einschließlich Endgeräte-Push, Hardware-GPS/Offline, Straßenbahnpositionen und vollständiger Abdeckung bleiben offen. Kein Gesamtgrün.


## Nachprüfung 03.12.2026 gegen 09:14 Uhr

Neuester main-Stand1f73b8fdfbfa575a01f4935331c5b1043f229cc2 und vorhandene Workflows vor Prüfung gelesen. NINA-Integrationscommit9feae3a324e6a0f17432940ce60c9d70225e9d45 wurde von bestehenden Warnungsworkflows47051671120 und47051671224 erfolgreich geprüft; Pages-Deployment47051737093 erfolgreich. Vierzehn Python-Tests und JS-/SW-/Push-/GPS-Regressionen in diesem Lauf erneut bestanden.

Live-PWA im Browser tatsächlich geöffnet. Sichtbarer NINA-Quellenstatus: letzter erfolgreicher Abruf07:39:22, Alter94Minuten. Neue Bundesanzeige zeigt korrekt „NINA-Bundesdaten nicht aktuell verfügbar. Keine Entwarnung; amtliche Originale prüfen.“ Der Warngebiets-Schalter wurde tatsächlich aus- und eingeschaltet (Werte0/1). Dies belegt die Veraltungsanzeige und Bedienung, aber gerade keine frische aktive Polygonanzeige; diese bleibt gesondert nachzuprüfen. Keine Ortungsberechtigung oder Pushzustellung ausgelöst.

Tatsächlicher lokaler Refresh09:13: NINA-Bundeskanäle, Karlsruhe-NINA,DWD,GDACS,Reiseänderungen und Berliner Termine erfolgreich. CISA lokal HTTP403; letzter gültiger Katalog erhalten. Dies ist kein Beleg eines weltweiten Anbieterausfalls; der letzte produktive Runner war erfolgreich. Keine lokalen Fehlersnapshots über erfolgreiche Produktionsdaten geschrieben. Alle offenen Gesamt-Abnahmen einschließlich echter Geräte-/Hintergrund-Push-/Straßenbahn-GPS- und vollständiger bundesweiter Datenabdeckung bleiben offen. Kein Gesamtgrün.
