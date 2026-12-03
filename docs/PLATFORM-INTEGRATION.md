# Plattformintegration – Zwischenstand 03.12.2026

Hauptadresse bleibt https://cybersecuritych8000.github.io/Karlsruhe-security-Monitor/ . Original-Sites-Projekt und Page bleiben privat und unverändert freigegeben. Keine neue Aufgabe, kein neues Projekt. Keine Gesamtfertigstellung.

## Quellenzugriff und Inventar

Beide aktuellen Git-Quellstände und die bestehende Page wurden tatsächlich geöffnet. Ausgang Security Monitor:7254424; Ausgang Atlas:be21d0a. Vor Änderungen index.html,lage.html,sw.js,public-reports.json und die vorhandenen vier Workflows gelesen. Die frühere Grafik/Liste mit exakt37Funktionsbereichen ist weder im geöffneten Repository noch in der Page enthalten. Deshalb wird keine erfundene37erListe und keine neue Grün-/Rot-Gesamtzahl angegeben. Die belegten Komponenten und offenen Migrationen stehen unten; ursprüngliche37erZuordnung bleibt offen.

| Bereich | Tatsächlicher Stand und Nachweis | Verbleibende Abnahme |
|---|---|---|
| Gemeinsame Navigation | Start,Lage,KVV und Deutschland-Meldungen in beiden vorhandenen Ansichten | Mobile Bedienung und produktive Verknüpfungen nach Veröffentlichung prüfen |
| Deutschlandweite Meldungsebene | Ursprünglicher Atlas-Code funktional in index.html und lage.html eingebunden; Filter, Textsuche, schaltbare belegte Haltestellenpunkte auf derselben Leaflet-Karte | Produktiver Browser-/Mobiltest, weitere Atlasansichten |
| Öffentlicher Datentransfer | Feld-Allowlist, Quellenzeit,Abruf,Attribution/Lizenz, exakte bereits rohgeprüfte Haltestellen; gzip und Datenschutzregression | Wiederkehrender gemeinsamer Export nach jedem geprüften Atlasstand |
| Private Page | Gelesen und als private Referenz erhalten; kein Inhalt öffentlich kopiert | Freigabeprüfung je künftigem Inhaltsblock; keine öffentliche Page-Spiegelung |
| KVV-Details | Vollständige tatsächlich geprüfte Originaltexte, Linien soweit explizit, Gültigkeitswortlaut, Alternativen im Text und offizielle PDF-Links; gemeinsamer bestehender Quellenjob | Vollständigkeits-/Fehlernachweis des produktiven Detailimports; Haltestellen nicht vollständig strukturiert |
| Waldstadt/Tram4/Bus31 | Text-/Linienfilter, vollständiger Originaltext statt reiner Überschrift | Echte Verspätungen ab5Minuten fehlen weiterhin, keine erfundenen Prognosen |
| KVV-Push | Bestehende sichere Backendvorlage und Pushpfade getrennt geprüft; aktuell nur DWD/Julia | Eigener KVV-Abonnementtyp, serverseitige Deduplikation, echte Zustellung nicht implementiert/abgenommen; kein Testbroadcast, DWD/Julia unverändert |
| Offline | Neue öffentliche Module und explizite Datendateien im begrenzten vorhandenen SW-Archiv; gzip wird vor Ersetzen geprüft | Echtes mobiles Offline-PWA-Verhalten/Installation offen |
| Baustellenregister Deutschland | Original im privaten Atlas vorhanden | Öffentliches geometrie-/lizenzgeprüftes Register, Stadtwahl und Filter noch zu übernehmen |
| Karlsruhe-Umleitungsgeometrien | Historische/geprüfte Daten bleiben im Original erhalten | Öffentliche Auswahl und Geometrie-Zeitgrenzen einzeln prüfen; keine pauschale Veröffentlichung |
| Linien/Fahrstrecken/SEV | Originalmodule inventarisiert | Funktionale Migration und Abnahme noch offen; keine ersatzweise geratenen Wege |
| Sollfahrplansuche | Aktiver geprüfter Atlas-Namensraum14.11.–12.12.; neuer Importerformatfehler bleibt dokumentiert | GitHub Pages ersetzt keine private Worker-/R2-API; kein öffentlicher Backendzugriff eingerichtet |
| Abfahrtsprognosen | Originalmodule vorhanden, Soll/Prognose/GPS getrennt | Kompatibler kostenloser öffentlicher API-Pfad und Matching einzeln abnehmen |
| 2D/3D/Satellit | Bestehende Sicherheitskarte bleibt erhalten | Atlas-Kartenmodi, Bildquellenproxy, 3D und gesamte Verbindung noch zu integrieren |
| Baustellenbilder/Berichte | Original-Ressourcenmodule vorhanden | Öffentliche erlaubte Inhalte und Links einzeln prüfen |
| NINA/DWD/GDACS/Reise/Cyber | Vorhandene Integrationen und Quellenzeiten bleiben erhalten; bisherige Nachweise REPAIR-STATUS.md | Keine vollständige weltweite Warn-/Einsatz-/Reisewarnabdeckung |
| Demonstrationen | Amtliche Berliner Teilabdeckung bleibt erhalten | Deutschlandweite Betreiber-/Behördenabdeckung fehlt |
| Feuerwehr/Versorgung | Amtliche NINA-Teilabdeckung, keine vollständige Einsatzlage | Weitere belegte Quellen und Abnahme offen |
| Weltweiter Push | DWD/Julia erhalten, keine Testnachricht versandt | Weltweite Kategorien und Geräte-Ende-zu-Ende offen |
| Straßenbahn-GPS | Keine geprüften VehiclePositions vorhanden | Keine Fahrzeugpunkte geschätzt; Schnittstelle und echte Abnahme fehlen |
| GPS/Datenschutz | Bestehende Klick-/Entfernen-Logik und synthetische Regression erhalten | Hardware-/Berechtigungsabnahme offen, keine Hintergrundortung |

## Gemeinsamer Aktualisierungspfad

Der bestehende öffentliche Meldungsworkflow ruft KVV- und AVG-Originaldetails zusätzlich ab; der KVV-Index wird innerhalb desselben Laufs wiederverwendet. Begrenzte Parallelität und Abrufgröße, bei Fehlern vorherige geprüfte Daten/Detailzeit bewahren. Verschwundene Meldungen sind keine Entwarnungen. Keine neue Automatisierung. Der bestehende Atlas-Auftrag exportiert nach Quellen-/Geometrie-QA nur erlaubte öffentliche Felder mit scripts/export_shared_traffic.py nach traffic/national-alerts.json.gz. Die öffentliche App zeigt Feed-/Abrufalter und warnt bei Veraltung. GitHub-Workflows erhalten keine privaten Sites-/Page-Schlüssel. Private Routing-/R2-Daten und Laufzeitgeheimnisse werden nicht kopiert.

## Tatsächliche Tests vor Veröffentlichung

22Python-Regressionen: bestehende Parser/Fehlererhaltung plus KVV-Originaltext/PDF, Indexfehlererhaltung, gelöschtes Detail mit Originalalter und Allowlist-/Privatreferenzprüfung. JavaScript-Syntax für beide Ansichten und alle Module. Offline-SW prüft zusätzlich gültigen gzip-Snapshot, kaputten gzip-Ersatz und Erhalt des alten Feedzeitpunkts. Vorhandene Push-Besitznachweise,GPS-Simulation und NINA-UI-Regression unverändert bestanden. Diese Prüfungen sind keine echte mobile Installation, kein Hardware-GPS und keine Hintergrund-Pushzustellung. Produktive CI-/Browsernachweise werden nach tatsächlicher Veröffentlichung ergänzt.

## Tatsächlicher Quellenfehler dieses Laufs

Der neue Gesamt-Detailimport lief lokal in einen Timeout; die29tatsächlich gemeinsam geprüften aktiven Originale von14:22bleiben erhalten. kvv-source-status.json hält Fehler und getrennten letzten Erfolg fest; die UI zeigt diesen Fehler neben dem erhaltenen Stand. Der lokale Polizei-Newsroom-Fallback hatte ebenfalls einen Timeout, letzter Stand blieb erhalten. Diese lokalen Fehler beweisen keinen globalen Betreiber-Ausfall. Ein alternativer tatsächlicher KVV/VBK/AVG-Abruf im bestehenden Atlas war erfolgreich. Der Detailjob wird in der bestehenden produktiven Pipeline erneut geprüft; vollständigen Detailimport nicht als erfolgreich abgenommen zählen. Keine neue fünfminütige Prognosequelle oder Pushzustellung behauptet.
