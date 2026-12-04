# Funktionsinventar – 37 ursprüngliche Prüfbereiche

Stand: 04.12.2026. Die Bezeichnungen der ursprünglichen 37 Bereiche sind wiederhergestellt. Das Inventar ersetzt die bisher fehlende Zuordnung, aber keine erfolgreiche Gesamt-Abnahme. Historische Ampelfarben und Summen werden nicht als aktuelle Testergebnisse übernommen. Eine Zeile mit Teilnachweisen gilt nicht als vollständig funktional abgenommen.

Die angegebenen automatisierten Tests liefen im Reparaturlauf vom 04.12. gegen02:08–02:14Uhr:36Python-Tests und elf Node-Prüfdateien erfolgreich. Die Offlinekorrektur43503b523ffb847ffd3921988df41fd668c7020e ist per erfolgreichem Pages-Lauf47241117752 veröffentlicht; ausgeliefertes sw.js später unabhängig bytegleich bestätigt. Frühere Desktop-/Backendnachweise sind im REPAIR-STATUS.md mit ihrer jeweiligen Prüfzeit dokumentiert und werden hier nicht als neue Hardwaretests ausgegeben. Ein aktiver Zeitplan und vorhandener Code sind keine End-to-End-Abnahme.

| Nr. | Ursprünglicher Funktionsbereich | Belastbarer Zwischenstand | Nachweis | Verbleibende Abnahme / Grenze |
|---|---|---|---|---|
| 1 | NINA Karlsruhe | Teilbelegt | Karlsruhe-Dashboard und Fehlererhalt implementiert; Parser in tests/test_feeds.py geprüft. | Live-PWA-Hardwareabnahme offen; keine vollständige Einsatzlage. |
| 2 | NINA Deutschland | Teilbelegt | Vier BBK-Kanäle, Originalgeometrien, Einzelquellenzeit und Archiv; tests/test_nina_national.py und tests/test-nina-ui.cjs. | Teilabdeckung; Detailfehler und fehlende Geometrie bleiben sichtbar. |
| 3 | DWD-Wetterwarnungen | Teilbelegt | DWD-Wrapper, Bezirke und Quellenzeit validiert; tests/test_feeds.py. | Keine neue Endgeräte-/Hintergrund-Push-Abnahme. |
| 4 | Weltweite Naturkatastrophen | Teilbelegt | GDACS-RSS mit Originalzeit/-geometrie und Archiv; tests/test_gdacs_rss.py, tests/check-js.cjs. | Keine weltweite Vollabdeckung oder unabhängige Bestätigung fortdauernder Gefahr. |
| 5 | Reisehinweise | Teilbelegt | Amtlicher AA-Änderungsfeed und Originaldatum; tests/test_feeds.py. | Änderungsfeed, keine vollständige Länderliste; CH/AT nicht als App-Integration nachgewiesen. |
| 6 | Polizeimeldungen | Teilbelegt | Amtlicher Newsroom-Fallback, getrennte Abrufzeiten und Fehlererhalt; scripts/report_snapshot.py und tests/test_report_snapshot.py. | Newsroom-Veröffentlichungszeit teils unbekannt, keine vollständige Einsatzdatenbank. |
| 7 | Terrorwarnungen | Lücke | Vorhandene amtliche NINA-/Polizeihinweise können angezeigt werden. | Kein eigenständiger lückenloser Terrorwarnfeed oder vollständiger E2E-Nachweis. |
| 8 | Einbruchsmeldungen | Teilbelegt | Öffentliche Polizeiveröffentlichungen über vorhandene Pipeline. | Nicht jeder Einbruch wird veröffentlicht; kein vollständiger Spezialfeed. |
| 9 | Feuerwehr | Lücke | Öffentliche NINA-/Polizeihinweise und Quellenlinks vorhanden. | Kein vollständiger automatisierter Feuerwehr-Einsatzfeed. |
| 10 | Gefahrstoffe | Teilbelegt | Amtliche CAP-/NINA-Inhalte und Originalgeometrien können übernommen werden. | Kein gesonderter vollständiger Gefahrstofffeed; tatsächlicher Ereignis-E2E offen. |
| 11 | Evakuierungen | Teilbelegt | Amtliche CAP-/NINA-Originaltexte werden ohne erfundene Lage übernommen. | Keine vollständige Evakuierungsabdeckung oder aktuelle Entwarnung daraus ableiten. |
| 12 | Hochwasser | Lücke | 04.12.14:00-Lauf: WSV-Rohmesswert Maxau tatsächlich abgerufen und in index/lage geprüft; Zeit-/Fehler-/Offlineerhalt im tatsächlichen Modul getestet. | Nur ein Pegel, keine integrierten amtlichen HVZ-Warnungen oder deutschlandweite Pegelabdeckung. Hardware-E2E offen. |
| 13 | KVV-Verkehrsticker | Teilbelegt | Vollständige Originaldetails, Archiv, Deduplikation, Linienfilter; tests/test_kvv.py und tests/test-kvv-ui.cjs; Browsernachweis 04.12.01:55. | Keine vollständigen Echtzeitverspätungen. |
| 14 | Linie 4 und Waldstadt | Teilbelegt | Offizielle regionale Originalprüfung, Waldstadt-/4-/31-Filter und Bus31-Details praktisch geprüft. | Keine erfundenen Fahrwege; aktive aktuelle öffentliche Fahrplantafel noch offen. |
| 15 | Verspätungen ab 5 Minuten | Lücke | Soll/Prognose werden getrennt behandelt; private Matching-Tests vorhanden. | Keine nachgewiesene aktuelle öffentliche ≥5-Minuten-Datenintegration für Linie4/Waldstadt. |
| 16 | Straßenbahn-Livepositionen | Lücke | Nationale Meldungsebene zeichnet nur belegte Haltestellenpunkte. | Kein nachgewiesener Fahrzeug-GPS-Feed; Soll/Prognose sind keine GPS-Position. |
| 17 | Stromausfälle | Lücke mit geprüftem Veröffentlichungsarchiv | 04.12.15-Uhr-Lauf: Netzservice-Originalseite tatsächlich geparst, sechs datierte Veröffentlichungen samt taggenauer Quelle und historischen Wiederherstellungen integriert; Parser/Pipeline-Fehlererhalt und tatsächliches UI-Modul getestet. | Veröffentlichungsarchiv, keine Live-Ausfallkarte oder vollständige Anschlussabdeckung; jüngster sichtbarer Beitrag22.09.26. Geräte-E2E offen. |
| 18 | Wasserausfälle | Lücke | Nur veröffentlichte amtliche Hinweise/Quellen. | Kein vollständiger automatisierter Versorger-Ausfallfeed. |
| 19 | Telekommunikationsausfälle | Lücke | Nur veröffentlichte amtliche Hinweise/Quellen. | Kein vollständiger validierter Betreiber-Ausfallfeed. |
| 20 | Cyberwarnungen CISA | Teilbelegt | KEV-Parser, Schema-/Quellenzeitprüfung, Fehlererhalt; tests/test_feeds.py und gespeicherter Quellenstatus. | KEV-Katalog ist kein Nachweis lokaler Vorfälle; Katalogalter separat prüfen. |
| 21 | BSI und CERT-Bund | Lücke | 04.12.14:00-Lauf: WID-RSS tatsächlich geparst, Quellenzeit/Originallinks in beiden öffentlichen UIs nachgewiesen; neue UI-Regression und vorhandener CI47330550179. | WID-Teilfeed, kein vollständiger BSI-/BITS-/Herstellerimport oder lokaler Vorfallsnachweis. Hardware-/Hintergrund-E2E offen. |
| 22 | Demonstrationen deutschlandweit | Lücke | Amtlicher Berliner Teilimport, Datum/Originalquelle/Deduplikation; tests/test_demonstrations.py. | Keine deutschlandweite Abdeckung; Ankündigung ist keine Gefahr. Ohne Geometrie keine Punkte. |
| 23 | Straßenkarte | Teilbelegt | Bestehende Leaflet-Karte, gemeinsame Navigation; Desktopnachweise im Reparaturprotokoll. | Keine vollständige Mobilgeräte-/Offline-Kachel-Abnahme. |
| 24 | Satellitenkarte | Teilbelegt | Vorhandene externe Kartenebene im Desktop geprüft. | Keine Livebilder; externe Verfügbarkeit/Lizenzen und Offline-Lücken beachten. |
| 25 | Hybridkarte | Teilbelegt | Satellit und Beschriftung in bestehender Desktopansicht praktisch geprüft. | Keine vollständige mobile E2E-Abnahme. |
| 26 | Kartenzoom | Teilbelegt | Desktopzoom praktisch bedient; Kartenadaptertests für übernommene Ebenen. | Fingerbedienung auf realem Gerät bleibt ungetestet. |
| 27 | Eigener GPS-Standort | Teilbelegt | Nur auf Klick, Entfernen/Races/Fehler/Validierung; tests/test-location.cjs. | Synthetische Gerätecallbacks; keine GPS-Hardwareabnahme. |
| 28 | Offlinearchiv | Teilbelegt | sw.js archiviert nur erlaubte öffentliche Dateien; tests/test-sw.cjs prüft Zeit-/Fehlererhalt, Gzip, root/index und getrennte Lageansicht. | Neue Cache-Zuordnung veröffentlicht und bytegleich nachgeprüft; echte Geräte-Netztrennung/Installation offen. |
| 29 | Android-PWA-Installation | Lücke | Manifest und Serviceworker vorhanden. | Keine tatsächliche Android-Installation/Update-/Hintergrundabnahme nachgewiesen. |
| 30 | DWD-Push | Teilbelegt | Bestehender Backenddienst, Besitznachweis und Hostprüfung; tests/test-push.cjs und docs/push-live-verification-20261202.json. | Fixture-/HTTP-Schutzprüfung ist keine Endgeräte-Zustellprüfung; kein Broadcast gesendet. |
| 31 | Weltweiter Warnungs-Push | Lücke | Bestehende DWD-/Julia-Funktionen erhalten. | Weltweite Kategorien/Abonnements und tatsächliche Hintergrundzustellung nicht abgenommen. |
| 32 | Separater KVV-Push | Lücke mit geprüftem Backend-Zwischenstand | 04.12.ab09:00: separate deaktivierte Backendhaltung mit beidseitiger Schlüsselprüfung, CAS, Quellenfehlererhalt, Initialbaseline und isolierter Abmeldung umgesetzt. Neue lokale Regression bestanden; Datenbank-RLS/Clientrechte und Rollback-Test tatsächlich geprüft. | kvvReady=false: kein aktivierbarer Versand. Oberfläche, Lease/Retry/Dispatch und echte geräteseitige Zustellung weiterhin offen. 04.12.ab12:01 zusätzlich KVV-Serviceworker-Vertrag mit21ungültigen Payloadvarianten,Eventtags und sicherem Klickziel geprüft; nur simulierte Ereignisse. Kein Broadcast; keine künstliche Statusverbesserung. |
| 33 | Julia-Nachrichtenvideo | Teilbelegt | Vorhandenes Testvideo und Untertitel sowie separater Julia-Push erhalten. | Kein neuer vollständiger Sendungs-/Lippensynchronitäts-/Hintergrund-Push-E2E-Nachweis. |
| 34 | IT-Sicherheit | Teilbelegt | Cache-Allowlist, Text-/Link-/Koordinatenprüfung, Besitznachweis und Fehlererhalt automatisiert geprüft. | Keine vollständige Penetrationsprüfung; private Daten/Geheimnisse nicht migrieren. |
| 35 | Datenschutz | Teilbelegt | GPS/Abonnements/API-Bodies vom Offlinecache ausgeschlossen; kein öffentlicher privater Sites-/Page-Export. | Backend-Aufbewahrung, Einwilligungen und vollständige Geräteprüfung weiter offen. |
| 36 | Gemeinsamer Überwachungsauftrag | Konfiguration geprüft | Bestehende Kartenpflege und Sicherheitsprüfung aktiv; aktuelle Konfiguration lesend geprüft. | Keine neue Automatisierung; Aktivstatus beweist keinen erfolgreichen Vollabdeckungslauf. |
| 37 | Separater KVV-Auftrag | Konfiguration geprüft | Separater alter KVV-Auftrag deaktiviert; KVV in bestehende Sicherheitsprüfung aufgenommen. | Keine Neuanlage/Reaktivierung; tatsächliche ≥5-Minuten-Datenlücke bleibt separat offen. |

## Zusätzliche Plattformmigration außerhalb der ursprünglichen37er-Liste

Öffentliche nationale Meldungen, sechs amtliche Straßenquellen und das historische Linienarchiv sind als tatsächliche schaltbare Kartenebenen integriert. Sie ersetzen weder aktuelle Fahrpläne/Prognosen noch 3D/Medien. Aktuelle öffentliche Fahrplan-/Routingintegration bleibt offen. Der privat vorbereitete Sollfeed ist rohgeprüft, jedoch wegen des dokumentierten Objektuploadfehlers HTTP403/1010 nicht aktiviert; letzter geprüfter Bestand erhalten. Keine Zugriffsrechte geändert, keine privaten Page-Inhalte oder Geheimnisse veröffentlicht.

## Nächste technische Abnahmen

Bestehende Daten-/Fehlererhaltung beibehalten, Quellenabrufe und Datenalter prüfen; aktuelle Fahrplan-/Prognoseanbindung nach zulässiger Behebung des Uploadblockers fortsetzen. Separater KVV-Push ohne Broadcast und unter Erhalt von Julia/Wetter, echte Geräte-Offlinetests, GPS und Hintergrundzustellung sowie vollständige mobile Navigation bleiben offene Abnahmen. Keine Fertigmeldung oder Vollabdeckungsbehauptung.


04.12.2026, Quellenstatus-Reparatur: tests/test-monitor-status.cjs prüft zusätzlich atomaren Fehlererhalt, unveränderte Quellenzeiten, fortschreitendes Alter und Antwortreihenfolge im tatsächlichen Modul. Nachweise für IT-Sicherheit/Datenschutz/Offlineanzeige erweitert; kein Funktionsbereich dadurch vollständig abgenommen. Einzelheiten und Veröffentlichungsnachweise im REPAIR-STATUS.md.
