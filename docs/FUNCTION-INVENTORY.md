# Funktionsinventar – 37 ursprüngliche Prüfbereiche

Stand: 04.12.2026. Die Bezeichnungen der ursprünglichen 37 Bereiche sind wiederhergestellt. Das Inventar ersetzt die bisher fehlende Zuordnung, aber keine erfolgreiche Gesamt-Abnahme. Historische Ampelfarben und Summen werden nicht als aktuelle Testergebnisse übernommen. Eine Zeile mit Teilnachweisen gilt nicht als vollständig funktional abgenommen.

Die angegebenen automatisierten Tests liefen im Reparaturlauf vom 04.12. gegen02:08–02:14Uhr:36Python-Tests und elf Node-Prüfdateien erfolgreich. Die Offlinekorrektur43503b523ffb847ffd3921988df41fd668c7020e ist per erfolgreichem Pages-Lauf47241117752 veröffentlicht; ausgeliefertes sw.js später unabhängig bytegleich bestätigt. Frühere Desktop-/Backendnachweise sind im REPAIR-STATUS.md mit ihrer jeweiligen Prüfzeit dokumentiert und werden hier nicht als neue Hardwaretests ausgegeben. Ein aktiver Zeitplan und vorhandener Code sind keine End-to-End-Abnahme.

| Nr. | Ursprünglicher Funktionsbereich | Belastbarer Zwischenstand | Nachweis | Verbleibende Abnahme / Grenze |
|---|---|---|---|---|
| 1 | NINA Karlsruhe | Teilbelegt | Karlsruhe-Dashboard und Fehlererhalt implementiert; Parser in tests/test_feeds.py geprüft. | Live-PWA-Hardwareabnahme offen; keine vollständige Einsatzlage. |
| 2 | NINA Deutschland | Teilbelegt | Fünf BBK-Kanäle einschließlich LHP, Originalgeometrien, Einzelquellenzeit und Archiv; tests/test_nina_national.py und tests/test-nina-ui.cjs. | Teilabdeckung; Detailfehler und fehlende Geometrie bleiben sichtbar. |
| 3 | DWD-Wetterwarnungen | Teilbelegt | DWD-Wrapper, Bezirke und Quellenzeit validiert; tests/test_feeds.py. | Keine neue Endgeräte-/Hintergrund-Push-Abnahme. |
| 4 | Weltweite Naturkatastrophen | Teilbelegt | GDACS-RSS mit Originalzeit/-geometrie und Archiv; tests/test_gdacs_rss.py, tests/check-js.cjs. | Keine weltweite Vollabdeckung oder unabhängige Bestätigung fortdauernder Gefahr. |
| 5 | Reisehinweise | Teilbelegt | Amtlicher RSS/OpenData-Fallback: 200 vollständige Detailtexte öffentlich bytegleich mit main; AA-Fehler-, Cache- und UI-Tests; Browser-Ländersuche Schweiz und Originaltext bestätigt. Protokoll AA-OPENDATA-2026-12-26.md. | Noch keine vollständige Geräte-/Offline-/Pushabnahme oder separate Integration von CH-/AT-Behördenfeeds. AA-Originalzeiten bleiben unverändert. |
| 6 | Polizeimeldungen | Teilbelegt | Amtlicher Newsroom-Fallback, getrennte Abrufzeiten und Fehlererhalt; scripts/report_snapshot.py und tests/test_report_snapshot.py. | Newsroom-Veröffentlichungszeit teils unbekannt, keine vollständige Einsatzdatenbank. |
| 7 | Terrorwarnungen | Lücke | Vorhandene amtliche NINA-/Polizeihinweise können angezeigt werden. | Kein eigenständiger lückenloser Terrorwarnfeed oder vollständiger E2E-Nachweis. |
| 8 | Einbruchsmeldungen | Teilbelegt | Öffentliche Polizeiveröffentlichungen über vorhandene Pipeline. | Nicht jeder Einbruch wird veröffentlicht; kein vollständiger Spezialfeed. |
| 9 | Feuerwehr | Lücke | Öffentliche NINA-/Polizeihinweise und Quellenlinks vorhanden. | Kein vollständiger automatisierter Feuerwehr-Einsatzfeed. |
| 10 | Gefahrstoffe | Teilbelegt | Amtliche CAP-/NINA-Inhalte und Originalgeometrien können übernommen werden. | Kein gesonderter vollständiger Gefahrstofffeed; tatsächlicher Ereignis-E2E offen. |
| 11 | Evakuierungen | Teilbelegt | Amtliche CAP-/NINA-Originaltexte werden ohne erfundene Lage übernommen. | Keine vollständige Evakuierungsabdeckung oder aktuelle Entwarnung daraus ableiten. |
| 12 | Hochwasser | Teilbelegt | 12.12.,11Uhr: BBK-LHP-CAP-Kanal integriert, drei aktive amtliche Warnungen mit Originalzeiten/-geometrien und vier Cancel archiviert; 110 CI-Python-Tests sowie JS-/Offline-Prüfungen und echte Anzeige beider öffentlicher UIs bestätigt. WSV-Maxau bleibt separat. | Keine direkte vollständige HVZ-Prognose- oder bundesweite Pegelabdeckung; Geräte-/Hintergrundabnahme offen. |
| 13 | KVV-Verkehrsticker | Teilbelegt | Vollständige Originaldetails, Archiv, Deduplikation, Linienfilter; tests/test_kvv.py und tests/test-kvv-ui.cjs; Browsernachweis 04.12.01:55. | Keine vollständigen Echtzeitverspätungen. |
| 14 | Linie 4 und Waldstadt | Teilbelegt | Offizielle regionale Originalprüfung, Waldstadt-/4-/31-Filter und Bus31-Details praktisch geprüft. | 04.12.16-Uhr-Prüfung: direkte offizielle EFA-Abfahrtstafel Waldstadt Zentrum (7000408) tatsächlich abgerufen; Parser und neue Oberfläche in beiden Ansichten vorbereitet und lokal geprüft. Nur diese Haltestelle, kein GPS oder vollständiger Linienweg; CI/Live-Nachweis im Laufbericht. |
| 15 | Verspätungen ab 5 Minuten | Teilbelegt | 10.12., 22 Uhr: Beide veröffentlichten Ansichten mit aktueller unabhängiger KVV-Serverquelle 21:59 gelesen; reale Linie 4 Richtung Waldstadt 21:55→22:02 (+7), >=5-Filter wählt genau diese Fahrt. | Nur Waldstadt Zentrum (7000408), keine vollständige Linie-4-/GPS-/Push-/Geräteabnahme. Daten nach 180 Sekunden ohne neue Quelle keine Liveprognose. |
| 16 | Straßenbahn-Livepositionen | Lücke | Nationale Meldungsebene zeichnet nur belegte Haltestellenpunkte. | Kein nachgewiesener Fahrzeug-GPS-Feed; Soll/Prognose sind keine GPS-Position. |
| 17 | Stromausfälle | Lücke mit geprüftem Veröffentlichungsarchiv | Netzservice-Original am 11.12.2026 im 21-Uhr-Lauf erneut inhaltlich gelesen: Kabelfehler Bergwald/Wolfartsweier; Teilwiederherstellung am 10.12. gegen 22:23 Uhr, gesamtes Gebiet laut Original seit Freitagmorgen wieder versorgt (Stand 11:20). Parserkorrektur 0d11cf7 und Veröffentlichung bereits im 17-Uhr-Lauf belegt. | Veröffentlichungsarchiv, keine Live-Ausfallkarte oder vollständige Anschlussabdeckung. Früherer Satz „keine vollständige Behebung bestätigt“ war überholt und wurde anhand der Originalquelle berichtigt; Geräte-E2E bleibt offen. |
| 18 | Wasserausfälle | Lücke | Nur veröffentlichte amtliche Hinweise/Quellen. | Kein vollständiger automatisierter Versorger-Ausfallfeed. |
| 19 | Telekommunikationsausfälle | Lücke | Nur veröffentlichte amtliche Hinweise/Quellen. | Kein vollständiger validierter Betreiber-Ausfallfeed. |
| 20 | Cyberwarnungen CISA | Teilbelegt | KEV-Parser, Schema-/Quellenzeitprüfung, Fehlererhalt; tests/test_feeds.py und gespeicherter Quellenstatus. | KEV-Katalog ist kein Nachweis lokaler Vorfälle; Katalogalter separat prüfen. |
| 21 | BSI und CERT-Bund | Teilbelegt | 11.12.,06Uhr: WID/BürgerCERT/BITS tatsächlich integriert,100/30/30Einträge,je Teilfeed Original-/Abrufzeiten. Code14ae201,Warnungsworkflow48718836702 undPages48718882741 erfolgreich;sechs Python- und erweiterte UI-/Offline-/Uhrentests sowie tatsächliche Anzeige beider öffentlicher UIs mitAbruf06:12:02. | Drei amtliche RSS-Teilfeeds,keine vollständige BSI-/Herstellerabdeckung oder lokale Angriffsfeststellung. Geräte-/Hintergrundabnahme offen. |
| 22 | Demonstrationen deutschlandweit | Lücke | Berliner Originalimport ohne 30-Tage-Abschneiden, gemeinsame Such-/Seitenansicht, Fehlerarchiv; sechs Parserfälle, CI114Tests und beide öffentlichen UIs am12.12.,13Uhr belegt. | Weiter keine deutschlandweite Abdeckung; langfristige Ankündigung ist weder Durchführung noch Gefahr. Keine amtlichen Koordinaten, keine erfundenen Punkte. |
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

## Nachweise 04.12.2026 · Abendausgabe

Die 37 Bereiche und13offenen Funktionslücken bleiben unverändert zugeordnet. Neue Teilnachweise zu14/15: echter offizieller EFA-Abruf18:02:48 mit Fahrt4 Waldstadt Zentrum→Waldstadt, Soll18:36/Prognose18:41 (=+5Min). Damit ist die frühere Aussage „keine echte>=5-Fahrt im geprüften Ausschnitt“ überholt. Kein GPS, keine kontinuierliche Abdeckung und keine Geräteabnahme. Beide öffentlichen Ansichten um18:04 praktisch auf gespeicherten Stand17:50:47/Archivkennzeichnung und wichtigen Filter geprüft; je3Ausfälle gefiltert, spätere+5-Prognose noch nicht in diesem älteren Pages-Snapshot. ALT31-Verkehrsmittelpräfix korrigiert, tatsächlicher Folgeabruf18:09:01 zeigt ALT31. Explizite Entenfang-Notarzt-Aufhebung17:12 wird nun wie andere belegte Aufhebungen archiviert; Restverspätungs-/Fahrtausfalltext bleibt erhalten. 52Python-Tests, JS-/GDACS-/SW-/KVV-SW-Prüfungen lokal erfolgreich. Arbeitsumgebungsunterbrechung begrenzt anschließende Readbacks; neue CI/Pages separat nachweisen. Keine kosmetische Statusverbesserung. Nächste Schritte: Produktionsabruf der neuen Parserfälle und beide UIs, weitere Haltestellen nur mit Beleg, getrennte Pushkanäle/GPS/Geräte offen.

04.12.18:19: konkreteEFA-Produktionsformatabweichungbelegt (Nullminuten in raw='2026120419.00.00' werden weggelassen),gezielt repariert und umtechnischen/sichtbarenZeitvergleich ergänzt. 54lokalePython-Tests bestanden. KeineFrischegrenzeverlängert,keinegesamteEchtzeit/GPS/Push-Abnahme. Details undnachfolgendeCI-Nachweise im18-Uhr-Protokoll.


## Neue Teilnachweise 10.12.2026 · geplanter 10-Uhr-Lauf

Keine der 37 Funktionen wird hier als vollständig abgenommen hochgestuft. Nationale Verkehrsdatei um 10:06 mit Quellenzeit 09.12.22:47:14 nach Gzip-Dekodierung gut elf Stunden alt. Autorisierter Wiederanlauf von Job148693624628, Run48413068358/Versuch2: erfolgreich; Pages48511450559 und tatsächlich öffentlich dekodierte Datei10:11 mit Quellenzeit10:07:44/Abruf10:08:20,374Meldungen nachgewiesen. Der unabhängige Watchdog hatte bislang nur security/kvv als Ziele; nationale Metadatenprüfung und zugehörige Wiederanlaufzuordnung werden ergänzt. JSON-Metadaten ersetzen keine stündliche echte Gzip-/Hashprüfung.

Bereiche14/15: echte Browser-Direktabfrage in index und lage,Quellenzeiten10:11:52/10:12:33,je40Fahrten mit getrennter Soll-/Prognoseanzeige. Nur Waldstadt Zentrum,kein GPS/ganzer Linienweg/Push/Gerätetest. Archivsnapshot bleibt wegen Drei-Minuten-Grenze veraltet,ist keine Livequelle. Mannheim-Supabase7Tafeln tatsächlich aktuell,251Zeilen; öffentlicher >=5-Minuten-Filter zeigte S5Mainz10:15→10:21(+6). Quellen-Erstellungszeit dort nicht separat geliefert.

Bereiche21/12: CERT-Bund-Originaleinträge und Maxau396cm(Quellenzeit09:45) in beiden öffentlichen Ansichten gesehen. Karten23–26: geladene OSM-/Esri-Kacheln und Attribution in Straße/Satellit/Hybrid kontrolliert,keine neue Hardware-/Offlineabnahme. Neue konkrete VRN-Netzlücke: offizieller Linienexport132262790Bytes überschreitet50MB-Clientgrenze; geprüftes Geoportal liefert keine CORS-Freigabe. Netzschalter endete ohne bestätigten Export. Stuttgart-Sollnetz706Linien/9973Halte/5325Geometrien,Abruf09.12.23:35:25,Serviceprüfung nur09.12.; heutige Servicegültigkeit deshalb noch offen.

Weitere offene Grenzen: vollständiger Feuerwehr-/Versorgungsausfallfeed,16-Länder-Demonstrationsabdeckung,HVZ-Warnungsimport,Fahrplan-/3D-Gesamtmigration,GPS,getrennte KVV-/Regional-Pushzustellung und echte Geräteabnahme bleiben offen. Keine vollständige Integration oder Entwarnung behauptet.


10.12., 10:26 Uhr: Nationale Wiederherstellung und neue echte Watchdog-Probe bestätigt; vier lokale und vier CI-Regressionen erfolgreich. Kein automatischer Produktions-Störtest erzwungen. Sechs Straßenquellen erneut geprüft; Export bewahrt ausschließlich öffentliche lizenzierte Originaldaten und Geometrien, zwei zusätzliche Exporttests bestanden. VRN zeigte kurz über 180 Sekunden alte Tafeln und danach erneute Abrufe; keine durchgehende Livegarantie. Vollständige Abnahmen und Status der 37 Bereiche bleiben offen, wo nur Teilnachweise vorliegen. Details und neue Restfehler im Protokoll des 10-Uhr-Laufs.


10.12., 10:45 Uhr: Drei verifizierte rnv-Hinweise in beiden öffentlichen Ansichten und Listenfilter über Beschriftung tatsächlich geprüft (984fbaa, Pages48516221890). Offline-/Fehlererhalt im Serviceworker-Vertragstest und CI bestanden, keine neue Geräteabnahme. GDACS nach einmaligem Wiederanlauf wieder frisch; Berlin-Demonstrationen weiter HTTP429, letzter erfolgreicher Abruf10:20:10. Daher keine vollständige Quellenabnahme trotz erfolgreichem Pages48516633422. Bestehende Julia-MP4 technisch47,852s/720p/AAC geprüft, keine Produktion oder Push. Heutige VVS-Serviceprüfung und VRN-Netzexport bleiben offen. Alle ursprünglichen37Prüfbereiche/13Lücken bleiben erhalten; neue Teilnachweise im Tagesprotokoll.


## Neue Teilnachweise 10.12.2026 · 11-Uhr-Prüfung

VVS-Tagesgültigkeitslücke tatsächlich repariert: Kalender-Wochentag und Ausnahmen, aktive referenzierte Fahrten, Berliner Tagesgrenze;7Python-Tests und8Prüfungen der tatsächlichen UI-Funktion bestanden. Frischer öffentlicher Snapshot11:04:58,Verkehrstag20261210,268aktive Kalender/30816Fahrten. Beide UIs zeigen diesen Verkehrstag;Soll-S-Bahnfilter und reale VVS-Geometrien auf Straße/Hybrid visuell geprüft. EFA-BW-iframe tatsächlich gelesen,Stand11:06,S3+10Minuten. Kein Nachweis einer vollständigen unabhängigen Echtzeit-API oder Geräteabnahme. Commits4360d0d/55bde7f.

Nationaler tatsächlicher Metadatenfehler repariert: reine Fahrzeugausstattung und Attribution werden eng gefiltert,unbekannte Hinweise und echte Störungen bleiben erhalten.3neue und4bestehende Python-Tests lokal/CI erfolgreich;öffentlicherGzip/Hash/Uhrennachweis nach Commit75c6280 undPages48522377469. Unabhängiger Watchdog-Dispatch10:50 fürnational/kvv/security mit erfolgreichem Datennachlauf nachgewiesen;Berlin429vorübergehend wiederhergestellt. Archiv-KVVälter3Minuten bleibt ausdrücklich veraltet,auch beiok:true;Browserdirektpfad getrennt. Keine vollständige Hintergrund-KVV-/GPS-/Pushabnahme. Details und verbleibende13Lücken/37Bereiche im docs/master-run-20261210-1100.md,keine kosmetische Hochstufung.


## Neue Teilnachweise 10.12.2026 · Nachmittagsprüfung

Nationaler Wiederanlauf:25-Minuten-Frischefenster/30-Minuten-Sperrzeit führten zusammen mit asynchronen Fünf-Minuten-Schritten zu real35Minuten Aktualisierungsabstand. Ausschließlich national auf15/15Minuten Vorlauf/Sperrzeit korrigiert,unveränderterCron/andereZiele/Schlüsselgrenzen. NativeMigration und tatsächlicheSQL-Prüfungen(7Grenzfälle,Funktionsdefinition,Cron) erfolgreich;vorhandenesrecover() löste16:02einen echtenLauf aus. National48575253311/Pages48575317769erfolgreich,öffentlicheGzipQuelle16:02:14/Abruf16:02:55mitHashvergleich. KeineGarantie zukünftigerVerfügbarkeit.

KombinierteAusstattungsmetadaten-Endprüfung9b3acc5abgeschlossen:7nationaleTests,CI48524164748undPages48524285521erfolgreich;aktuelleDatei undbeideBrowseransichten ohne geprüfte reineKlimaanlagenmetadaten. ArchivierterKVVSnapshot bleibt unabhängig davon nach3Minuten veraltet,security stale_or_error weiteroffen;frischerBrowserdirektpfad16:04:45und>=5Filter0belegtkeine vollständigeHintergrundversorgung. PrivateVersion106 ergänzt2neuePforzheimerHaltestellenhinweise mitQuellwiderspruch,konkreteS1/S11-Fahrtausfallliste und archivierteentfernteDurmersheimmeldungohneFreigabebehauptung. Stand/Nachweise/Restgrenzenin docs/master-run-20261210-1600.md.37Bereiche und13offeneLücken bleiben ohnekosmetischeHochstufung erhalten.


## Teilnachweise 10.12.2026 · 17-Uhr-Lauf

KVV-Veröffentlichungszeit erstmals separat aus explizitem Originaldatum erfasst; keine Gültigkeitsfenster umgedeutet, DST-Zweideutigkeit bleibt unbekannt. Beide UIs zeigen Veröffentlichung/Abruf getrennt in Europe/Berlin, Veraltungsgrenze von90auf60Minuten korrigiert, SWv17. Commit64a0537;14Parser-/Erhaltungstests lokal/CI sowie SW-Regressionsprüfungen bestanden. S2-Unfall/SEV und vierS5-Teilausfälle in privaterVersion107 undöffentlichenOriginalenveröffentlicht. EchterBrowser-Direktpfad17:10:35mitLinie4+9Minuten, vorherigerTimeoutundArchivhinweisdokumentiert. AutorisierterWarnungsjob-Retrywiedererfolgreich. ZusätzlicherKVV-Server-RapidJSON-Test200/40Fahrten/0Prognosen schließt die Hintergrundlücke ausdrücklich nicht. KeineCron-/Rechteänderung undkeineHochstufungder37Bereiche/13Lücken. Details docs/master-run-20261210-1700.md.


## Tatsächliche Teilnachweise 10.12.2026 · 22 Uhr

Die unabhängige KVV-HTML-Minutenversorgung aus d8d0105 wurde beidseitig mit echten fortschreitenden Quellenzeiten und realer +7-Minuten-Fahrt geprüft. Vorhandener Minuten-Cron 3 bedient KVV und VRN; keine neue Aufgabe. Watchdog prüft unabhängige KVV-Quelle getrennt vom GitHub-Archiv. Sieben lesende Datenbank-Frischefälle bestanden. Die am 18-Uhr-Zwischenstand angewandte Migration und ihre Tests jetzt im Repository nachgetragen; keine erneute Datenbankänderung. Bereich 15 aufgrund dieses neuen Belegs Teilbelegt, übrige Abnahmegrenzen und alle 37 Zeilen erhalten.

Nationaler Filter 986ace5 trennt weitere exakt erkannte Ausstattungs-/Tarifmetadaten von Störungen, erhält fehlende Einstiegshilfe/defekten Aufzug/unbekannte Texte. Neun nationale Tests lokal und im dedizierten Workflow erfolgreich. Öffentliche Gzip-Quelle 22:03:44/Abruf22:04:01 mit identischem Sidecar-Hash und erhaltenem Störungswortlaut bestätigt. Regionale Originalprüfung übernimmt S1/S11-Aufhebung und S6-Unterbrechung; private Version 109 mit 90 regionalen Hinweisen, beide JSON-Dateien unabhängig bytegleich bestätigt. Straße/Hybrid Karlsruhe und Satellit Deutschland einschließlich Zoom wirklich im Browser geprüft. Kein realer Mobilgeräte-/Offline-/Pushnachweis daraus.

GDACS-Timeout und Berliner HTTP429 im aktuellen Warnungsnachlauf erkannt; Daten erhalten, autorisierten kompatiblen Job auf aktuellem main einmal erneut gestartet. Versuch 2 erfolgreich, 65 Python-Tests und vorhandene JS-/SW-Prüfungen im CI bestanden, öffentliche Quellen22:08 wieder alle11ok. Amtliche HVZ-Meldung Murg/Alb18:56 als Actual/Public im vollständigen CAP gelesen; keine vollständige HVZ-Integration behauptet. VRN sieben Tafeln frisch, VVS-Verkehrstag20261210 und tatsächliche EFA-Zeilen geprüft. Alle verbleibenden Abdeckungs-/GPS-/Push-/Geräte-/Migrationslücken im [22-Uhr-Protokoll](master-run-20261210-2200.md). Keine Gesamtfertigstellung.


## Tatsächliche Teilnachweise 10.12.2026 · 23 Uhr

KVV-Mitternachtsfehler in drei Parsern behoben (f8dd4e8); reales EFA-Format 20261211.005.00 wird unter Erhalt der Datums-/Anzeige-/Frischeprüfungen akzeptiert. Native hashgeschützte Parsermigration erfolgreich. Unabhängiger Minutenabruf mit echten fortschreitenden Quellenzeiten und 40 Fahrten wiederhergestellt; beide öffentlichen UIs zeigen die 00:05-Prognose. Neun lokale Python-Tests, JS-/SW-Prüfungen und 66 CI-Python-Tests erfolgreich, Pages 48657847703 bestätigt. Öffentliche Parser-/SW-Dateien bytegleich mit Commit. Keine Hochstufung der 37 Bereiche oder vollständige Geräte-/Push-Abnahme. Neue amtliche Stromstörungsmeldung Bergwald/Wolfartsweier vom 10.12. direkt inhaltlich bestätigt. Details: [23-Uhr-Protokoll](master-run-20261210-2300.md).


## Tatsächliche Teilnachweise 11.12.2026 · 00 Uhr

VVS-Verkehrstagwechsel nach real erkanntem veraltetem Tagesstand wiederhergestellt: bestehender kompatibler Job erneut ausgeführt, Quelle 00:05:59, Verkehrstag20261211, 276 aktive Services/31290 Fahrten. Neue kleine Statusdatei aus exakt validiertem Snapshot und Originalabrufzeit erzeugt; Hash gegen öffentliche Netzdatei bestätigt. Vorhandener Fünf-Minuten-Watchdog um Stuttgart erweitert, keine neue Aufgabe/Schlüssel-/Rechteänderung. Native Migration20261210231236 erfolgreich, alle vier echten HTTP-Probes ok und Recovery fresh_no_dispatch; kein absichtlicher Produktionsausfall oder unbelegter Dispatch-E2E. Sieben neue Python- und sieben lesende SQL-Fälle erfolgreich, 73 CI-Python-Tests plus vorhandene JS-/SW-Prüfungen bestanden. Straßen-/Satelliten-/Hybrid-/Geräte-Gesamtabnahme bleibt getrennt.

Tägliche sechs Baustellenquellen neu verarbeitet, 10486 Einträge und unabhängige Geometrie-/Katalog-QA bestanden. GTFS.DE-Neubau mit SIGKILL beendet: keine Aktivierung, gültiger letzter aktiver Stand erhalten. Private Version111 mit sichtbarem Wartungshinweis, nationalem Datenstand und vier entfernten Originalen ohne erfundene Wiederaufnahme veröffentlicht. Kein kosmetischer Statuswechsel der 37 Bereiche. Siehe [00-Uhr-Protokoll](master-run-20261211-0000.md).


## Tatsächliche Teilnachweise 11.12.2026 · 04 Uhr

GTFS-Neubau nach reproduziertem Sortier-Speicherfehler auf begrenzte Abfragen umgestellt; 24999 Linien/2509825 Fahrten vollständig gebaut, Roh-QA aller256 Pakete/615 Kacheln und819 Originalfahrten bestanden. Private Version113 veröffentlicht. Aktivierung ausdrücklich weiterhin offen: normaler autorisierter PUT trotz erneuerter kurzlebiger Autorisierung HTTP403; letzter aktiver Fahrplan bis12.12. erhalten, sichtbare Wartungsanzeige und Beleg aktualisiert. Kein kosmetischer Statuswechsel der37 Bereiche. Öffentlicher Nationalfeed04:08:44 dekodiert und Hash bestätigt, echte erfolgreiche National-/KVV-/Pages-Nachläufe und aktuelle SQL-/Cron-/Servertafeln gelesen. Browser Hybridkarte und EFA-BW04:08 mit realen Prognosezeilen geprüft. Einzelne NINA-Abrufstände widersprechen sich zeitlich; keine Entwarnung. [04-Uhr-Protokoll mit allen Änderungen, Tests und Restblockern](master-run-20261211-0400.md).


## Neuer Teilnachweis Versorgung · 11.12.2026

Vorher nur Netzservice-Teaser, jetzt begrenzt auch geprüfte aktuelle Originalartikel in der bestehenden Pipeline. Tatsächlicher Detailabruf04:37:58 belegt Teilwiederherstellung Bergwald/Wolfartsweier um22:23 und laufende vollständige Behebung; keine Entwarnung oder künstliche Quellenzeit. Acht Python-Tests und bestehende UI-/Offline-/Fehler-/Erhaltungsprüfungen mit realem Datensatz erfolgreich. Warnungsworkflow48707400304 mit gesamten vorhandenen Regressionen erfolgreich, Pages48707539636 erfolgreich. Öffentliche JSON tatsächlich geladen und in beiden echten Browseransichten vollständiger Originaltext/Abruf04:39:31 gelesen. Dieser konkrete Datenpfad abgenommen;37 Bereiche und Gesamt-/Gerätegrenzen unverändert erhalten. [Änderungen und Grenzen](master-run-20261211-0435.md).


## Tatsächliche Teilnachweise 11.12.2026 · 05 Uhr

Drei rnv-Originale vollständig neu abgerufen und exakt roh-bytegleich bestätigt; echte Prüfzeiten in der bestehenden Datei nachgeführt, keine Ereigniszeit/Geometrie/Entwarnung verändert. Mannheim-Filter im echten Browser auf reale +12-Minuten-Prognose und Ausfall angewendet; KVV-Serverdaten in beiden UIs sowie direkte Betreiberantwort/CORS/40geparste Fahrten geprüft. Stuttgarter Originaliframe05:02 und gerenderte OSM-Karte gelesen. Kein Gesamt-/Geräteabschluss,keine kosmetische Hochstufung. Private GTFS-Aktivierung weiterhin HTTP403-Blocker,aktives Manifest bis12.12. erneut gelesen. [Prüfprotokoll](master-check-20261211-0500.md).


## Tatsächliche Reparatur 11.12.2026 · 06 Uhr

BSI/CERT-Bund-Modul vom WID-Teilfeed auf drei tatsächlich geprüfte amtliche Feeds erweitert:100WID/30BürgerCERT/30BITS mit getrennten Original-/Abrufzeiten,keine künstlichen Uhren. Sechs Python-Tests,einschließlich aller Teilfehlerpositionen/atomarem Erhalt,erweiterte UI-/Offline-/Uhren-/Races- und bestehende SW-Tests erfolgreich. Echter Abruf06:09:45 mit160Einträgen. Neue Metadatenvalidierung und Cachev20. Status der37Bereiche vor CI-/Live-Abnahme unverändert. Neue S1/S11-Fahrtausfallliste aus05:33Original erhalten,unklare Schreibweise09;05 nicht still korrigiert. [Änderungsprotokoll](master-run-20261211-0600.md).


VRN-Nachtrag06:26:Sechs Tafeln213Sekunden alt erkannt;native Migration20261211052127 korrigiert nur Fälligkeitsjitter. Sechs SQL-Fälle,regulärer Nachlauf auf06:25 und alle sieben Tafeln100Sekunden alt sowie echte Ludwigshafen-Anzeige89Sekunden belegt. Keine Gesamt-/GPS-/Push-/Gerätehochstufung. [Protokoll](master-run-20261211-0600.md).


## Tatsächliche Teilnachweise 11.12.2026 · 10 Uhr

Warnungsworkflow unterscheidet früheren Fehler von nachweislich erfolgreicher Wiederherstellung;16 ausgeführte Shell-Fälle,echter Fehlererhalt bei Berlin429 und erfolgreicher einmaliger Retry mit vollständiger vorhandener CI belegt. Heutiger öffentlicher Straßenexport aus bereits geprüften sechs Originalfeeds mit unveränderter00:06-Quellenzeit,Originalgeometrien und zwei Exporttests. PrivateVersion116/neue regionaleDetails,weitere echteKVV/VRN- undStuttgart-Originaltafelprüfung. Keine Hochstufung der37Bereiche;GTFS-Aktivierung bis12.12. bleibtHTTP403-Blocker. [Alle Änderungen, Tests und Grenzen](master-run-20261211-1000.md).


## Tatsächliche Teilnachweise 11.12.2026 · 11 Uhr

GDACS-Timeout erkannt,kompatiblen Job einmal autorisiert wiederholt und echte öffentliche Wiederherstellung sowie Watchdog11:05alleok bestätigt. Fetcher wiederholt nur den exaktenGDACS-Endpunkt nach nachgewiesenemTimeout einmal;HTTP429/403/503,DNS,Schema/Größenfehler und andereQuellen unverändert. Sechs neueTests,88Python-Tests und vorhandeneJS-/Offline-CI bestanden;Pages48759655108erfolgreich. PrivateVersion117/neueS4-Liste und archivierteentfernteS1/S11-Quelle mit97regionalenHinweisen,echterGzip-/Rohcache-QAundbytegleichemReadback. BeideBrowseransichten/KartenundEFA-BW-Originaltafelngeprüft;keineStatushochstufungder37Bereiche. NetzserviceZeitwiderspruch11:20gegenAbrufvor11:03undfehlendeautomatischePolizei-Publikationszeitbleibenoffen. [Protokoll](master-run-20261211-1100.md).


### Lauf 11.12.2026, 12 Uhr – neue begrenzte Nachweise

Polizei-Veröffentlichungszeit im Newsroom-Fallback für höchstens drei neueste fehlende Daten über exakte Originalartikel ergänzt; sechs neue Tests sowie echter Nordstadt-Originalzeitnachweis erfolgreich. Öffentliche Nachabnahme im [12-Uhr-Protokoll](master-run-20261211-1200.md) fortführen. Private Version118 mit98Hinweisen und frischen Nationaldaten erfolgreich veröffentlicht und unabhängig bytegleich. Drei rnv-Originale12:09:39 hashgleich erneut geprüft. Alle37Bereiche und offenen Abnahmen bleiben erhalten; kein Status allein aufgrund programmierter Funktion hochgestuft.

Nachabnahme12:20: Reparaturf375181 tatsächlich live in beiden Ansichten, drei Originalzeiten. CI94Python-Tests und vorhandeneJS-/Offline-Checks sowie Polizei-/KVV-Lauf erfolgreich; Pages48771575937 und echteDateienbestätigt. BestehendeJulia06.12. Originaldatei47,852s/720p/AAC und completed-Anbieterjob geprüft, keine neueProduktion. 37Bereiche bleiben mit allen Restlücken erhalten; vollständigePush-/GPS-/Geräte-/Migration-/GTFS-Aktivierungsabnahme offen. Details im12-Uhr-Protokoll.


### Lauf 11.12.2026, 13 Uhr – begrenzte Fortschritte

Polizei-Veröffentlichungszeiten über identische Original-URL/Titel aus zuvor geprüftem Snapshot erhalten; drei neue direkte Originalabrufe bestätigen jetzt sechs statt drei Zeiten. Vier neue Tests, insgesamt zehn Zeitparser- und drei Snapshot-Tests lokal bestanden. Öffentliche Nachabnahme im [13-Uhr-Protokoll](master-run-20261211-1300.md) fortführen. PrivateS5/S51-Liste14Ausfälle bis23:06 bei widersprüchlichemAVG-Kopf18Uhr;kein Endeerfunden. GTFS-AktivierungHTTP403 undübrigeLücken aller37Bereiche bleibenoffen.


## Nachweise 11.12.2026, 16-Uhr-Lauf – Zwischenstand

Private Version 119, Quelle 1ca1b2d8580da23257866d3f332f420e17802de2: 101 regionale Hinweise mit neuer S8-Störung Rastatt und Bauschlott-Bauhinweisen. Nationale Quelle 16:03:44 Uhr, 209 Hinweise, 26 belegte Haltezuordnungen, keine Fahrzeuge. QA und Build bestanden; drei echte Live-Dateien bytegleich, anonymer Zugriff abgewiesen. GTFS-Manifest weiterhin 20261114_aca2479cdefb, gültig bis 12.12.; letzter Upload HTTP 403, nicht behoben.

Polizeizeit-Reparatur 9ab5414 nachabgenommen: 98 Python-CI-Tests einschließlich zehn Polizeizeit-Tests bestanden (CI 48779145851). Echter öffentlicher 15:35-Snapshot mit 15 von 30 belegten Originalzeiten; beide Browseransichten zeigen diese. Vier neue Regressionstests erhalten vorhandene Zeiten und weisen ungültige/widersprüchliche Daten zurück. Die fehlenden 15 Zeiten bleiben Lücke.

Browser 16:02 Uhr: 60/60 Hybridkacheln geladen; amtliche Stuttgart-EFA mit aktuellen Prognosen. Heutiger VVS-Service und Netzdateihash erneut bestätigt; statisches Netz ist kein GPS. SQL: acht Boards 75–135 Sekunden alt, alle ok; Cron 3 aktiv, tatsächliche Daten zusätzlich gelesen. Öffentliches nationales Gzip dekodiert, 328 Hinweise, Quelle 15:44:44 Uhr; bei Nachprüfung 1.358 Sekunden alt, Uhren/Anzahl/komprimierter Sidecar-Hash identisch. Drei rnv-Originale fachlich erneut geprüft; zwei HTML-Hashänderungen ohne Änderung der kuratierten Betriebsangaben.

Keine kosmetische Statusänderung der 37 Bereiche. Mobil-/Offline-/Geräte-Push-Gesamtabnahme und vollständiger 16-Länder-Demoabgleich bleiben offen. [Vollständiges 16-Uhr-Protokoll](master-run-20261211-1600.md).


## Nachweise 11.12.2026, 17 Uhr – Zwischenstand

Versorgungsauswertung repariert: scripts/utility_publications.py erkennt ausdrücklich veröffentlichte vollständige Wiederherstellung im echten Betreiberartikel zu Bergwaldsiedlung/Wolfartsweier. Negation, Teilversorgung, Absichtserklärungen und späterer erneuter Ausfall bleiben unbestätigt; keine erfundene Uhrzeit oder Live-Entwarnung. Drei neue Regressionstests; nach Korrektur zweier zunächst gefundener Gegenbeispiele alle elf Utility-Tests und bestehende Fehler-/Offline-UI-Prüfungen bestanden. Echter vollständiger Originalartikel separat erfolgreich geparst. Nachabnahme bestanden: CI48822320400 mit101PythonTests und bestehendenJS-/Offline-Tests erfolgreich,Pages48822404949 erfolgreich. ÖffentlicheJSONQuelle17:12:53 mit restoration-published; beide echtenBrowseransichten zeigen den historischenOriginalbeleg, keineLive-Entwarnung.

Private Version120 / Quelle2eebceee62c7e7be3fec08be403fdaac443d9741 mit nationaler Quelle17:07:44,218Hinweisen/26belegtenHaltezuordnungen/0Fahrzeugen veröffentlicht. QA und Build bestanden; dreiLive-Dateien unabhängigbytegleich, anonymerZugriffabgewiesen; aktiveManifestgültigkeitbis12.12.erneutbestätigt. Regionale Originale61/61/14 fachlich unverändert,101Hinweise erhalten. GTFS-AktivierungHTTP403 weiter offen. ÖffentlichesGzip368Hinweise,Quelle16:59:44,beiPrüfung345secalt; Sidecar-Uhren/Anzahl/komprimierterHash identisch. Browser30/30Hybridkacheln undStuttgart-EFA17:07 geprüft. SQLachtBoards118–177secalt,alleok. DreiRNVOriginale tatsächlich hashgleich neu gelesen. Polizeizeiten jetzt21/30öffentlich belegt,neunweiterunbekannt. Keine kosmetische Änderung der37Bereichsstatus. [17-Uhr-Protokoll](master-run-20261211-1700.md).


## Nachweisergänzung 11.12.2026, 18 Uhr

Private Version121 / Quelle35a3a465f8fe38d2ed1107cebc6876366dd12ecf: S6-Quellenkonflikt transparent gekennzeichnet, konkrete Sekundärquelle begrenzt validiert; 101 Regionalhinweise und historische35Linien erhalten. Neue nationale Quelle18:00:44/205gefilterteHinweise; QA/Build und dreifacher privater Live-Bytevergleich bestanden, anonymerZugriffabgewiesen. GTFS-Routing weiter alterStandbis12.12., UploadHTTP403offen. Drei rnvOriginale18:08hashgleich wirklich neu gelesen; echtePrüfzeiten nachgeführt. Öffentlichegzip352Hinweise/Quelle17:49:44 mit Sidecar-Uhren/Anzahl/Hashidentisch; Nationalworkflow/Pageserfolgreich. Beide Browseransichten/KVV-Ausfälle und frischeVRN-Daten tatsächlich gelesen, Straßenkarten15/15jeAnsicht. SQLProbes18:05alleok;keine vollständigePush-/GPS-/Geräte-/16Länderabnahme. Fällige18UhrTextausgabeprivaterstellt;keineVideoproduktion. 37Bereichsstatus unverändert. [18-Uhr-Protokoll](master-run-20261211-1800.md).


### Nachweise 11.12.2026, 19- und 21-Uhr-Lauf

Nationale Positiv-Ausstattungsmetadaten: tatsächliche Reparatur fa5f005b634084856e274d3a436f986e40bd23e5 in scripts/refresh_national_traffic.py und tests/test_national_metadata.py. Sechs exakt geprüfte reine Ausstattungsvarianten werden unterdrückt; unbekannte Ergänzungen, Defekte und Einschränkungen bleiben erhalten. National-Run 48842824976, Warnungsrun 48842824550 und Pages 48842909389 erfolgreich. 21-Uhr-Nachprüfung: neun gezielte Python-Tests bestanden; echte öffentliche Gzip-Datei dekodiert, Uhren und komprimierter SHA256 gleich Statusdatei, keine der sechs Metadatenvarianten, Einschränkung „Universaltoilette fehlt“ weiter vorhanden. Keine Hochstufung vollständiger Betreiber-/Linien-/Halte-/GPS-Abdeckung.

Private Version 122/43288fc im 19-Uhr-Lauf: S6-Wiederaufnahme erstmals durch neues KVV-/AVG-Original bestätigt, widersprüchliche ältere Meldung archiviert; genaue Wiederaufnahmezeit unbekannt. Neue S5/S6-Personalausfallliste vom 11.12.,18:32 integriert; frühere Liste archiviert. 21-Uhr-Prüfung aller drei Betreiberindizes und Details: keine neuen/geänderten Einträge, 103 Hinweise erhalten. Private nationale Daten auf Version 123/b6d6c180 mit tatsächlicher Quelle 21:03:44/Abruf 21:03:51 aktualisiert, 176 gefilterte Hinweise, 25 belegte Haltezuordnungen, keine Fahrzeugpositionen. QA und Build bestanden; vollständige Abnahme siehe Laufprotokoll.

21-Uhr-Browser: Hauptseite und lage.html mit Straßenkarten je 15/15 geladen; Hauptseite Satellit 15/15 und Hybrid 30/30, Lage-Satellit 15/15. Direkter KVV-Abruf in beiden Ansichten mit Quellenzeit 21:03:08 beziehungsweise 21:03:16 und Alter 14 beziehungsweise 2 Sekunden. Mannheim Hbf 40 tatsächliche Zeilen aus Servercache, Abruf 21:02 und Alter 67 Sekunden. Acht SQL-Boards ok, alle Abrufe 21:03; Cron-Erfolg und Datenfortschritt getrennt geprüft. VVS-Datei für Verkehrstag 20261211 mit 276 aktiven Services und 31290 Fahrten erhalten. Kein neuer Geräte-/Push-/Offlinefehlerfall oder vollständiger Deutschland-Zoomtest behauptet.

Restblocker: neuer GTFS-Sollfahrplan nicht aktiviert (letzter Upload HTTP403), aktives Manifest 20261114_aca2479cdefb bis 12.12.2026. 16-Länder-Demonstrationsabdeckung, vollständige Betreiberabdeckung, getrennte Push-Endabnahme, GPS und Geräteabnahme bleiben offen. [Laufprotokoll](master-run-20261211-2100.md). Alle 37 Bereiche und bisherigen Status erhalten.


Ergänzung21:13: Stuttgart-Run48724711678 Versuch2 nach belegtem Codevergleich autorisiert erneut ausgeführt und erfolgreich:14 Python-Tests und8 JS-UI-Prüfungen, gültiger Tagesbestand unverändert. Tatsächliche EFA-BW-Einbettung21:11 mit Ausfall-/Prognosezeilen geprüft. Lage-Hybrid30/30 geladen. KVV-Prognose21:35RichtungWaldstadt im Stand21:11 auf+3Minuten zurückgegangen. Keine weitere Funktionshochschreibung, kein neuer Soll-Abrufzeitstempel. Siehe Laufprotokoll.


### 12.12.2026, 05-Uhr-Nachweise

Private Version124/dbedaa22 veröffentlicht und dreiDateien unabhängig bytegleich bestätigt; heutige sechsStraßenquellen mit9612Abschnitten/9141Geometrien und aktuelle nationaleMeldungen105Hinweise/23Haltezuordnungen geprüft. Straßen-,Katalog-,Regional-,National-QA/Build und zweiöffentlicheExporttests bestanden. ÖffentlicheKarten beiderAnsichten Straße15/15,Satellit15/15,Hybrid30/30; aktuelleKVV-/VRN-Servertafeln und StuttgartOriginaliframe05:06 gelesen. Öffentlicher Straßenexport9Dateien wird auf heutigenStand synchronisiert. Keine kosmetische Hochstufung einer der37Funktionen; GTFS403-,GPS-,Push-,Geräte-,16Länder- und Abdeckungslücken bleiben offen. Neu konkret: privatesVite8.0.13 in betroffenemDevserver-Versionsbereich; engesUpdateinPrüfung, keine unbelegte Produktionskompromittierung. CISA-Direkt403 und älterer amtlicherSpiegel getrennt dokumentiert. [Änderungen und Prüfergebnisse](master-run-20261212-0500.md).


05:16-Nachtrag: Vite8.1.7/Rolldown1.1.8 nach gefrorenerInstallation und tatsächlichemProduktionsbuild in privaterVersion125/59c7775 veröffentlicht; dreiDatenfiles erneutbytegleich. ÖffentlicherStraßenexportdf3b643,Pages48929373734erfolgreich; alle9Filesbytegleich und beideUIsheutigerStand05:05. KeineHochstufung anderer37Bereiche, Restlücken bleiben offen.


### 12.12.2026, 06-Uhr-Nachweise

Mannheim-Netzreparatur: Offizieller132MB-Linienexport überschrittBrowserlimit und hattekeinebestätigteCORS-Freigabe; line_efa-Feldwurdeübersehen. ValidierteSame-Origin-Snapshots446Linienfeatures/3731Haltepunkte mitQuellzeit08.12.undtatsächlichenAbrufzeiten12.12. integrieren,nichtGPS. SeparaterGitHub-Datenworkflowtäglichmit24h-Sperrzeit,keinminütlicherpg_net-Großdownload,keineneueChatGPT-Aufgabe. Provenienz-/Zeit-/Geometrie-/Archiv-/FehlererhaltprüfungundbestehendeSW-/KVV-SW-Regressionenbestanden. TatsächlicheCI/Pages/Kartenabnahmeim[Laufprotokoll](master-run-20261212-0600.md) ergänzen. PrivateVersion126mitnationalerQuelle06:05veröffentlicht,QA/Buildund3Bytevergleichebestanden. Alle37Bereichebeibehalten;keineGesamtstatusverbesserungohneEnd-to-End-Nachweis.


06:20-Nachabnahme: VRN-Reparatur b9df668 öffentlich beidseitig mit tatsächlich gezeichnetem Canvas-Netz und 446 Linienfeatures/3731 Haltepunkten bestätigt. Beide Gzip-Dateien vollständig bytegleich, getrennte ursprüngliche Quellenänderung 08.12. und echte Abrufe 12.12. sichtbar. VRN-CI48935147244, Warnungs-CI48935147275 (101 Python-Tests plus JS/Offline), Pages48935231088 erfolgreich. Drei rnv-Originale heute 06:19 roh hashgleich neu gelesen; ausschließlich echte Prüfzeiten nachgeführt. Erstes Lage-UI-Timeout beim großen JSON-Laden dokumentiert; mobile Leistung/Geräteabnahme weiter offen. Nationales Gzip Quelle06:15:14 tatsächlich dekodiert und Metadaten/Hash identisch; unabhängige Recovery/aktuelle Tafeln erneut gelesen. Keine kosmetische Hochstufung aller 37 Bereiche. [Vollständige Nachabnahme und Grenzen](master-run-20261212-0600.md).


### 12.12.2026, 07 Uhr – BSI-Transportfehler

Tatsächlicher öffentlicher BSI-BITS-Verbindungsreset im Lauf48938309856 erkannt, letzte gültige Datei erhalten. Autorisierter kompatibler Jobretry erfolgreich, direkter Abruf aller drei amtlichen Teilfeeds mit160Einträgen bestätigt. Enge Wiederholungsreparatur nur für bestehende drei CERT-/BSI-RSS-URLs bei Timeout/Reset, keine HTTP-/DNS-/Parserwiederholung oder Sperrumgehung. Fünf neue Tests plus sechs vorhandene GDACS-Retrytests bestanden; lokale Teilkopie83Tests. Öffentliche Endabnahme und vollständige CI im [07-Uhr-Protokoll](master-run-20261212-0700.md) ergänzen. Keine kosmetische Hochstufung der37Funktionen; GTFS-AktivierungHTTP403 und weitere dokumentierte Grenzen offen.


07:09-Nachabnahme: Reparatur506059a mit106CI-Python-Tests (3übersprungen) und allenbestehendenJS-/Offlineprüfungen, CI48939481534/Pages48939664482 erfolgreich. Beide tatsächlichenöffentlichen UIs mit160CERT-/BSI-Einträgen und echtenTeilabrufen07:03 bestätigt; unabhängigeSecurity-Probe07:05wiederok. NationalesGzipQuelle07:04:44 vollständigdekodiert undUhren/Anzahl/Hashgeprüft,232Hinweise. PrivateVersion127/63bb82c0mit159Hinweisen/25Haltezuordnungen nachQA/Buildveröffentlicht,3Dateienbytegleich,anonymerZugriffabgewiesen. AktuelleKVV-/VRN-Tafeln,StuttgartOriginaliframe07:05 undbeidseitigeStraßen-/Satelliten-/Hybridkarten tatsächlichgeprüft. Keinekosmetische37erHochstufung;GTFS-AktivierungHTTP403undweitereGesamtabnahmelückenbleibenoffen. [VollständigesProtokoll](master-run-20261212-0700.md).


### 12.12.2026, 08 Uhr – nachgewiesene Pflege und Grenzen

Zuerst öffentlicheStatusdateien/dekodiertesNationalgzip/SQLProbesundRecoverygeprüft. NationalerNachlauf48944112591/Pages48944135944erfolgreich,echteQuelle07:54:44,257Hinweise,Hash/Anzahl/Uhrenidentisch. AlleachtunabhängigenBoards08:01frisch. BeideöffentlichenUIsbestätigenneueLinie4-AusfälleabWaldstadtZentrum08:22Oberreut/09:35Waldstadt,keineerfundeneUrsache/Ersatzstrecke. BeideMorgenkartenStraße15/15,Satellit15/15,Hybrid30/30undStuttgartOriginaliframe07:58tatsächlichgeprüft. KurzzeitigerSW503beimeinzigenRetrybehoben. PrivateVersion128/ff25685emit175Hinweisen/25HaltezuordnungennachQA/Buildveröffentlicht,dreiDateienbytegleich,Freigabeerhalten. Dreirnv-Originale08:02rohhashgleichneuabgerufen,nurPrüfzeitennachgeführt. Fälligeprivate08-Uhr-Textausgabe1282Wörtererstellt,keinneuesVideo. Keinekosmetische37erHochstufung;GTFS-AktivierungHTTP403undweitereGesamtabnahmelückenbleibenoffen. [VollständigerÄnderungsbericht](master-run-20261212-0800.md).


### 12.12.2026, 11 Uhr – LHP-Reparatur in Nachabnahme

Fehlenden fünften BBK-LHP-Kanal und Parserlücke de-DE anhand echter CAP-Antworten korrigiert. Acht NINA-Python-Tests, 91 lokale Teilkopie-Tests (drei übersprungen), NINA-UI und SW-/KVV-SW-Checks bestanden; echter Gesamtabruf mit drei aktiven LHP-Warnungen samt Originalzeiten und Geometrien. Öffentliche CI-/UI-Abnahme noch offen; alle37Bereiche vorerst ohne Statushochstufung erhalten. [Änderungen, Kernprüfungen und Restblocker](master-run-20261212-1100.md).

11-Uhr-Nachabnahme: fehlende Hauptseiten-Einbindung tatsächlich gefunden und in76010e0 korrigiert; eigenes Zeitmodul ohne Lage-Helfer getestet. Beide Browseransichten zeigen sechs Hinweise einschließlich drei LHP-Warnungen; Voll-CI110Tests/3übersprungen erfolgreich. Berlin429 durch einmaligen autorisierten Job-Retry behoben und öffentlich11:11:17 bestätigt. Bereich12 deshalb anhand neuer begrenzter Live-Belege Teilbelegt; übrige37er-Grenzen unverändert. PrivateVersion129 dreifachbytegleich, Zugriff401ohneAutorisierung; GTFS-AktivierungHTTP403offen. Siehe11-Uhr-Protokoll.


### 12.12.2026, 12 Uhr – begrenzte Nachweise

ErneutenBerlinerHTTP429 erkannt, vorhandenen kompatiblenJob einmal autorisiert wiederholt. Warnungslauf48964810900Versuch2 mit110Python-Tests/3übersprungen undJS-/Offlineprüfungen erfolgreich; öffentlicheelfQuellen12:06:19ok, unabhängigevierProbes12:10wiederok. NeueLinie4-Ausfallmeldung13:46Waldstadt inbeidenUIs unddirekt12:15mitCORSbestätigt. PrivateVersion130/bce40c54 mit182Hinweisen/25Haltezuordnungen nachQA/Build veröffentlicht,3Dateienbytegleich,Freigabeerhalten. GTFS-Manifesttatsächlichweiter20261114bisheute12.12.;Upload403offen. Dreirnv-Originale12:12hashgleichneuabgerufen,nurPrüfzeitennachgeführt. FälligeprivateTextausgabe1249Wörtererstellt,keinVideo/Push. NeuekonkreteAbruflückenDemokalender/Demopin403 undBSI-Einzelseiten503 dokumentiert,PrimäralternativeMicrosoftgelesen. Alle37Statusbeibehalten;keinekosmetischeHochstufung. [12-Uhr-Protokoll](master-run-20261212-1200.md).


## Teilnachweise 12.12.2026, 13 Uhr

Reparatur7993266 entfernt belegtes 30-Tage-Abschneiden im Berliner Import und übernimmt die gemeinsame sichere Such-/Seitenansicht in beide UIs. Vollständige CI48972918259:114Python-Tests,dreiübersprungen,JSbestanden;Pages48972960635undöffentlicheDateienbytegleich. EchterBrowser:1196Termine,50→100,Langfristsuche2034inbeidenAnsichten,keineerfundenenPunkte. RegionaleS5-FahrtausfälleundneuerLinie4-Ausfall14:11Oberreutbelegt;privateVersion131mit105Regional-/164NationalhinweisennachQAveröffentlichtund3Dateiengeschütztbytegleich. GTFS-Aktivierung403bleibtoffen,aktivesManifestgültigbis12.12.2026. Bereich22bleibtLücke;alle37Bereiche/13Abnahmelückenbleibenfachlichzugeordnet. Einzeländerungen,Quellenzeiten,Tests,VeröffentlichungundRestblockerim[13-Uhr-Protokoll](master-run-20261212-1300.md).


## Teilnachweise 12.12.2026, 16 Uhr

Rnv-Zeitfensterfehler mit9ab742d behoben: belegte Enduhrzeiten statt bloßem Tagesvergleich, sichere Prüfung und Tagesfallback. CI48977876081 mit114Python-Tests,dreiübersprungen,JSbestanden;Pages48977906748 und beideBrowseransichten bestätigen Archivkennzeichnung ohne Betriebsfreigabe. DreiOriginale16:06hashgleich erneutgeprüft. PrivateVersion133 ergänzt bestätigte S1/S11-(Teil-)Ausfälle und archiviert entferntenS5Text;106Einträge,vierAnsichten-QA/Build erfolgreich. Neuer nationalerPrivateKartenabruf16:06 wegen geänderter statischerETag-/Zuordnungsbasis inQA abgewiesen;14:08Altbestand bewahrt, sichtbarerFehlerstatus veröffentlicht. GTFS-Aktivierung403 und 37Bereiche/13Abnahmelücken bleiben ohnekosmetischeHochstufung. [Quellen,EinzeländerungenundTests](master-run-20261212-1600.md).


## Teilnachweise 12.12.2026, 17 Uhr

Private nationale Anzeigezuordnung durch getrennte aktuelle offizielle Labelquelle repariert, Commit e17400c/Version134; Roh-GTFS-QA, zwei neue Tests, vier regionale Ansichten und Produktionsbuild bestanden. 139aktuelleMeldungen/19Haltezuordnungen mit echtenQuellenzeiten17:02, drei geschützte Dateien nachDeploymentbytegleich. Routingkandidat unverändert, Aktivierung403 bleibt offen. Öffentlicher nationalerRecoverylauf48995310988/Pages48995372631 erfolgreich, Gzip250Hinweise Quelle17:04:44 vollständigdekodiert undUhren/Hash/mainidentisch. Rnv-Originale17:05hashgleichgeprüft, nur echtePrüfzeiten nachgeführt. Neuer17-Uhr-Browsernachweis wegen Page.enable/Runtime.evaluate-Timeout blockiert; keineGesamtabnahme oder kosmetische37erHochstufung. [JedeÄnderung,Tests,QuellenundRestblocker](master-run-20261212-1700.md).


## Teilnachweise 12.12.2026, 18 Uhr

Browsersteuerung wieder verfügbar: beide veröffentlichten Ansichten mit15/15 Straßen-,15/15 Satelliten- und30/30 Hybridkacheln sowie echten KVV-/VRN-Tafeln geprüft. Auffällige VRN-Prognoseabstände über120Minuten in tatsächlicher Original-RapidJSON-Antwort nachgewiesen; neue produktive Anzeige kennzeichnet sie ausdrücklich als nicht unabhängig bestätigte Betreiberwerte und erhält Originalzeiten, Ausfälle, Filter und Archiv. Produktionstests für Grenze120/121, negativeWerte, Ausfall, Soll und Archiv bestanden; Voll-CI/Pages folgen inNachabnahme. PrivateVersion135/6776fa6 mit126Nationalmeldungen/15Haltezuordnungen, QAgegenunverändertenhashgeprüftenCachemitvorherigerRoh-QA, regional106Einträge/vierAnsichten/Buildbestanden. NeuerAVG-Spiegel282760 anbestehendenS1/S11-Vorfallangefügt stattDoppelmeldung;14:28Betreiberzeitbewahrt. Neueprivate18-Uhr-Textausgabe1224Wörterbereitgestellt,keinVideo/Push. Routingaktivierung403undübrige37er-Grenzenbleibenoffen. [EinzeländerungenundPrüfnachweise](master-run-20261212-1800.md).

18-Uhr-Nachabnahme:6ad14fa1mit114CI-Python-Tests/3übersprungenundJS-/Offlineprüfungenbestanden;Pages49002402959undöffentlicheJS/SW/rnvbytegleich. BeideechtenUIszeigenqualifizierteRNV4+282/+273BetreiberprognosenmitunverändertenOriginalzeiten,bedienter5MinFilterbestanden;KVV/VRNAbruf18:14/74–76Sekundenalt. PrivateVersion135nachQA/Build3Dateiengeschütztbytegleich;Routing403undübrigeGesamtabnahmegrenzenunverändert. Vollständiges18-Uhr-Protokollergänzt.

18:20-Nachtrag:NeueGDACSTimeout-Störungöffentlich18:16nachgewiesen,vorhandenenkompatiblenJobeinmalautorisiertwiederholt.Run49002549654Versuch2/Pages49002906740erfolgreich;StatusundGDACSDatenbytegleichmitmain,Abruf18:18:21/Quelle18:15:03. Vorhandenessoc_watchdog.tick()zusätzlichausgeführt,vierProbes18:15okunter5Minuten. KeinFehlerunterdrückt,keineGesamtabnahmebehauptet;Detailsim18-Uhr-Protokoll.


## Ergänzung 12.12.2026, 22-Uhr-Lauf

Sicherheitsdaten beim Start über 74 Minuten alt: echter KVV-Teilabruf blockierte über den Produktionssnapshot-Test den unabhängigen Warnungsworkflow. Validator bleibt unverändert strikt; Test prüft nun die erwartete Ablehnung bei Teilfehler. Begrenzter KVV-Detailwiederholungsversuch ergänzt, ohne 403/429-Wiederholung oder künstliche Quellenzeit. 17 KVV- und 10 Polizeizeit-Tests sowie KVV-Events mit gesundem/partiellem Snapshot lokal erfolgreich. CI und öffentliche Wiederherstellung noch offen; keine Ampel oder Abnahmesumme geändert. Details: [22-Uhr-Protokoll](master-run-20261212-2200.md).


Nachabnahme 12.12., 22:12 MEZ: Reparatur 1bad027 veröffentlicht, Warnungsrun49025938315 mit117Python-Tests/3übersprungen und vorhandenenJS-Prüfungen erfolgreich; Verkehrsrun49025938420 und nachfolgende automatische Läufe erfolgreich. Sicherheitsdaten wieder22:05:30, unabhängige Probe22:06:58ok. BeideLive-UIsmitneuenCERT-/Maxau-Daten und tatsächlichenKVV/VRNPrognosen bestätigt; StuttgarterEFA-Einbettung nach Browserretry sichtbar. PrivateVersion138/50a8195 mit144National-/110Regionalhinweisen nachQA/Build veröffentlicht,3Dateiengeschütztbytegleich. Gzip233HinweiseQuelle22:04:44/HashundUhrenmitmainbestätigt. DWDGlätte/Frost/WindböenfürKreisundStadtKarlsruheausOriginalwarnregiongeprüft,keineEntwarnungausfehlendemaltenRegionalschlüssel. [VollständigerÄnderungsbericht](master-run-20261212-2200.md),[historischer19UhrNachtrag](master-run-20261212-1900.md). BestehendeFunktionslückenundAbnahmesummenbleibenunverändert;keineGeräte-/Push-/GPS-/16LänderGesamtabnahme.


## Teilnachweise 12.12.2026, 23 Uhr

Vollständiges älteres Kandidatenpaket20261205 wiedergefunden:967Objekte/444472510Bytes tatsächlich hashgleich, Voll-QA256Shards/615Tiles/819Rohbeispiele/89Quellchunks bestanden23:10. Lokale Paketlücke damit behoben; normaler geschützter ObjektPUT erneut403 text/plain, genaue Sperrschicht unbelegt, keine Aktivierung. Separate Statusschreibung/Readback/Einmalschlüssel-Sperre bestanden, alterRoutingnamespace20261114 bisheute12.12.erhalten. BeideöffentlichenKartenansichten Straße15/15,Satellit15/15,Hybrid30/30 und aktuelleKVV-/VRN-Tafeln bestätigt; Nationalgzip233Hinweise/Uhren/Hashgeprüft, aktuelleöffentlicheSicherheitsabrufewiederok. Private147Nationalhinweise/28Haltezuordnungen und110Regionalhinweise geprüft, entferntenS7/S8-Text archiviert ohneEntwarnung. KeineHochstufungder37Bereiche; tatsächlicheÄnderungen/Quellen/403Restblockerim[23-Uhr-Protokoll](master-run-20261212-2300.md).


## Nachprüfung ab 12.12.2026, 23:56 MEZ

Reparatur de62c8d: Stuttgart-Wiederholungen laden aktuellen main statt des alten Lauf-Checkouts. Belegter Rebase-Konflikt behoben; Run 49038298809 mit 14 Python-/8 JS-Prüfungen erfolgreich. Pages 49038357709 und beide öffentlichen UIs bestätigen Verkehrstag 20261213/Abruf 13.12.00:08:12. Vollständiger öffentlicher Snapshot roh auf Hash und tatsächliche Servicegültigkeit geprüft.

Mehrere VRN-Tafeln vorübergehend unavailable; bestehende Wiederholungen stellten alle sieben mit echten Abrufen wieder her. Private Diagnosemigration 20261212230323 speichert begrenzte Fehlerklasse/HTTP-Status, ohne Rechte-, Quellenzeit- oder Retryänderung. Erfolgspfad, Cron und Zugriffssperren belegt; frühere Ursache ungeklärt, kein neuer realer Fehlerzweigtest behauptet.

Private Version 141/d7b59af kennzeichnet den abgelaufenen Sollbestand 20261114 ausdrücklich als Archiv mit Berliner Tagesgrenze und Minutenprüfung. Grenztests, QA, Build und geschützter Readback bestanden; privater Browser zeigt Anmeldeseite. Objekt-PUT 403 und Aktivierung bleiben offen. Drei rnv-Originale 13.12.00:10:54–58 hashgleich neu gelesen; nur echte Prüfzeiten nachgeführt. Keine kosmetische Hochstufung der 37 Bereiche. [Alle Einzeländerungen, Zeiten, Veröffentlichung und Restblocker](master-run-20261212-2356.md).


## Masterlauf 13.12.2026, 03 Uhr MEZ

Vorübergehender Reisehinweis-Fehler HTTP 400 (letzter Erfolg 01:50:26) durch bestehende Wiederanlaufsteuerung wiederhergestellt; öffentliche 11 Quellen 03:00:38–44 und Probes 03:05 ok. Ursache des 400 ungeklärt. Täglicher öffentlicher Straßenexport aus sechs realen Abrufen 03:02:26: 9456 Quellabschnitte/8987 Originalgeometrien, Straßen-/Katalog-QA und beide Exporttests bestanden. Private Version 142 aktualisiert Daten/Status; Status-POST mit unverändertem abgelaufenem Routing-Namespace erfolgreich, Objekt-PUT-403/Aktivierung weiter offen. Nationalgzip Quelle 03:05:14/Abruf 03:05:29 dekodiert und gegen Sidecar geprüft; Frankfurt zwei Texte ohne strukturierte Linien/Halte, kein GPS. Browser nur teilweise prüfbar (15 Satellitenkacheln und Tafeln; weitere Steuerung Timeout). Keine Hochstufung der 37 Bereiche. [Einzeländerungen und tatsächliche Tests](master-run-20261213-0300.md).


## Masterlauf 13.12.2026, 04 Uhr MEZ

Reisehinweise erneut HTTP400; letzter Erfolg 03:00:42. Regulärer Watchdog-Wiederanlauf 04:06:17 angenommen, Run 49059790590 dennoch failure, öffentliche Nachprüfung bestätigt travel=false. Zwei amtliche RSS-Adressen und amtliche HTML-Übersicht direkt HTTP400; genaue Ursache offen. Andere Quellen bleiben aktualisiert. Beide öffentlichen Kartenansichten im echten Browser Straße15/15, Satellit15/15, Hybrid30/30 geladen. Stuttgart nach Wiederholung in beiden UIs mit Verkehrstag20261213/702Linien/9885Halte bestätigt, VRN446Linienabschnitte in zweiter UI, erste Linienansicht noch Fehlabruf. KVV-Serverpfad nach kurzer unavailable-Phase wieder frisch, sieben VRN-Tafeln mit echten Quellenabrufen. Drei rnv-Originale 04:11 hashgleich neu gelesen; keine Wiederaufnahme aus Planfenstern. Private Version143 aktualisiert echte nationale Quelle04:08:44/Abruf04:08:55,84Hinweise/27Haltezuordnungen, Regionalprüfung04:07:56 ohne neueDetails. Routing/Objekt-PUT403 weiter offen. Keine Hochstufung aller37Bereiche. [Änderungen, echte Teilabnahmen und Restblocker](master-run-20261213-0400.md).


## Masterlauf 13.12.2026, 05 Uhr MEZ

AA HTTP400 als tatsächlich ausgelieferte Enodia-Verifikation belegt. Reparatur d245b8c klassifiziert maximal4096Fehlerbytes, ohne Challenge/Retry/Archivverlust; vier neue und elf verwandte Tests bestanden. CI49064516174:121Python-Tests,3übersprungen, weitere Regressionen bestanden; Gesamtworkflow bleibt wegen travel korrekt failure. Neue konkrete Fehlermeldung in beiden öffentlichen UIs bestätigt. Nationale Gzip zuletzt148Hinweise, Quelle05:07:44/Abruf05:07:52, Hash/Uhren/Anzahl nach zwischenzeitlich gemischtem Versionspaar wieder konsistent. Vorhandener Stuttgartjob einmal wiederholt:Run49038517100/Versuch2 erfolgreich, tatsächlich aktuellerCheckout8a7fd79,14Python-/8JS-Prüfungen, kein neuerGTFS-Download. Drei rnv-Originale05:05hashgleich gelesen. Beide Kartenansichten Straße15/15,Satellit15/15,Hybrid30/30 und VRN446Linienabschnitte wieder bestätigt; vorherige ersteVRN-Ladelücke nicht reproduziert. PrivateVersion144 mit96nationalenHinweisen/27Haltezuordnungen und tatsächlicherRegionalprüfung veröffentlicht, QA/Build/geschützteReadbacks/Status-Einmalschlüssel bestanden. Routing/Objekt-PUT403 und AA-Zugangsprüfung bleiben offen, keine Hochstufung aller37Bereiche. [Einzeländerungen und Nachweise](master-run-20261213-0500.md).


## Prüfung 13.12.2026, 09 Uhr MEZ

Reisehinweise weiter SourceVerificationRequired/Enodia, letzter Erfolg03:00:42; autorisierter Wiederanlauf09:05 HTTP204, Lauf49085149359 weiter failure wegen travel. 125Python-Tests bestanden,3übersprungen, vorhandene JS-/Karten-/Offline-Regressionsprüfungen erfolgreich; kein erfolgreicher Quellenabruf behauptet. Nationale Gzip220Meldungen, Quelle08:49:44/Abruf08:50:18, Hash/Uhren/Anzahl tatsächlich konsistent, Quellenalter unter30Minuten. Sechs Frankfurt/RMV-Texttreffer ohne belegte strukturierte Linien/Halte/GPS. Neue EMS-Integration3146dcb vom06-Uhr-Stand hier mit acht Einzeländerungen und tatsächlicher Verkehrs-CI-/Pages-/Browserabnahme nachgetragen; aktuell267Originalmeldungen. Beide öffentlichen Kartenansichten erneut Straße15/Satellit15/Hybrid30geladeneKacheln, KVV/VRN-Serverprognosen aktuell. PrivateVersion146/c825ca8 mit130nationalenHinweisen/20Haltezuordnungen und regionalerOriginalprüfung veröffentlicht, QA/Build/geschützteReadbacks/Status-Einmalguard erfolgreich; Routingarchiv und Objekt-PUT403 weiter offen. Fehlende08-Uhr-Textausgabe klar verspätet nachgeholt. DWDOriginal09:02: KarlsruheWindböenwarnung09–24Uhr. Alle37Status unverändert, keine Gesamtfertigstellung. [Einzeländerungen und Nachweise](master-run-20261213-0900.md).


## Prüfung 13.12.2026, 10 Uhr MEZ

Reisehinweise weiter durch amtliche Enodia-Verifikation blockiert, letzter Erfolg03:00:42; bestehende Wiederanlaufsteuerung tatsächlich geprüft und tick()/recover() aufgerufen, keine Umgehung des cooldown. Nationaler Wiederanlauf10:00 erfolgreich, öffentliche Gzip nach Pages erneut dekodiert:240Meldungen,Quelle10:00:14/Abruf10:00:29,Hash/Uhren/Anzahl stimmen. Sechs anfängliche Frankfurt/RMV-Texttreffer ohne strukturierte Linien/Halte/GPS. Korrektur c8161ac:69generische DB-Übersichtslinks in EMS nun ausdrücklich als Betreiberübersicht statt individuelle Originalmeldung beschriftet; JS-Syntax und beide realen UIs geprüft, Pages49090365592 erfolgreich. KVV-DirektantwortHTTP200/CORS und aktueller Produktionsparser mit40Fahrten/Quellenzeit10:04:37 belegt; direkte Browser-/Geräte-/Pushabnahme weiter offen. Beide Karten Straße15/Satellit15/Hybrid30,aktuelleKVV/VRN-Serverstände83s. PrivateVersion147/f9238f3 mit127Hinweisen/20Haltezuordnungen veröffentlicht,QA/Build/geschützteReadbacks/Status-Einmalguard bestanden; Routingarchiv und Objekt-PUT403 weiter offen. Alle37Status unverändert. [Einzeländerungen und tatsächliche Tests](master-run-20261213-1000.md).


## Prüfung 13.12.2026, 11 Uhr MEZ

AA-Reisehinweise weiter stale_or_error: letzter Erfolg 03:00:42, Verifikationsantwort HTTP 400, autorisierter Wiederanlauf 49095276849 erneut fehlgeschlagen. Unabhängige BMEIA-Quelle tatsächlich abgerufen und in Commit 11910395aa5633fe31c332ce455b9770e0bf62fb als begrenzter Nur-Lese-Prüfpfad dokumentiert: 202 Records, Quellenzeit unbekannt bleibt null, vier Tests bestanden; noch keine Produktions-/UI-/Pushintegration. CI 49096065843: 129 Tests, 126 bestanden/3 übersprungen; Gesamtfehler weiterhin travel. Pages 49096108810 erfolgreich, öffentliche Probe nachgelesen. Private Version 148/e940669 mit zwei neuen Wiernsheim-Originalen (13.–18.12. Bürgersaal aufgehoben/Mühlstraße verlegt), 138 nationalen Hinweisen/19 Haltezuordnungen veröffentlicht; QA/Build/geschützte bytegleiche Readbacks/Status-Einmalguard erfolgreich. Beide öffentlichen Kartenansichten erneut Straße 15/Satellit 15/Hybrid 30 geladene Kacheln, KVV-/VRN-Serverprognosen unter 180 Sekunden. Nationale öffentliche Gzip 255 Meldungen, Quelle 10:49:44/Abruf 10:50:10, Hash/Uhren/Anzahl stimmen, bei 11:06 unter 30 Minuten. Routingarchiv und Objekt-PUT 403 weiter offen. Keine Ausgabe fällig, kein Video/Push. Alle 37 Status unverändert; dies ist keine Gesamtfertigstellung. [Einzeländerungen und tatsächliche Tests](master-run-20261213-1100.md).


## Prüfung 13.12.2026, 12 Uhr MEZ

Fällige Mittags-Textausgabe nach Quellenprüfung geliefert, kein Video/Push. AA weiterhin HTTP400-Verifikation, letzter Erfolg 03:00:42; autorisierte Wiederanlaufsteuerung tatsächlich geprüft. Neue KVV-Titelkorrektur in Commit2c088635 und Folgekorrektur49193181: eindeutiger amtlicher Originaltitel statt generischer Indexlabels, Metadaten betroffener Linien bleiben unabhängig erhalten. 20 gezielte KVV-Tests bestanden; CI132Tests/129bestanden/3übersprungen, Gesamtfehler wegen AA und neuem GDACS-Timeout. Direkter GDACS-Inhaltsabruf wieder erfolgreich; autorisierten Job-Wiederanlauf gestartet, Veröffentlichung noch separat zu prüfen. Verkehrsworkflow/Pages und beide öffentlichen KVV-Ansichten erfolgreich geprüft. PrivateVersion149/8e39345 mit korrigierten Wiernsheim-Linien736s/739 und nationalem Stand12:06:44 veröffentlicht;112regionale/138nationaleHinweise, QA/Build und3geschütztebytegleicheReadbacks bestanden. Serverprognosen unter180Sekunden; NationalGzip259Hinweise/Quelle12:04:44/Abruf12:05:11, Hash/Uhren/Anzahl stimmen. Stuttgart-Solltag gültig, Routingarchiv und Objekt-PUT403 weiteroffen. Alle37Funktionsstatus unverändert; keine Gesamtfertigstellung. [Einzeländerungen und tatsächliche Tests](master-run-20261213-1200.md).

GDACS-Nachtrag: autorisierter Job-Wiederanlauf49102603307/Versuch2 erfolgreich für GDACS; Gesamtstatus nur wegen AA fehlerhaft.132Tests/129bestanden/3übersprungen. Pages49102994804 erfolgreich, source-status.json und global-disasters.json danach öffentlich tatsächlich gelesen: GDACS ok:true/frisch. Kurzzeitige GDACS-Störung damit behoben, keine allgemeine Entwarnung.


## Nachweis 13.12.2026, 14 Uhr MEZ – begrenzter KVV-Fortschritt

Alle 37 Funktionsstatus bleiben unverändert. Commit 54a68df523c043c017aff2ebf401d59d8e4c16ac ergänzt eindeutige amtliche H2-Linienlisten als Fallback; Mühlstraße jetzt Linien736s/739. 22 gezielte Tests bestanden, CI134Tests/131bestanden/3übersprungen. Verkehrsrun49113241942 und Pages49113295889 erfolgreich; JSON sowie beide aufgeklappten öffentlichen UIs tatsächlich geprüft. PrivateVersion150/38a430ff:112regionale/136nationale Hinweise, QA/Build und drei geschützte bytegleiche Readbacks, Zugriff unverändert. AA weiter HTTP400/Enodia, letzter Erfolg03:00:42MEZ, rund elf Stunden alt; autorisierte Steuerung tatsächlich geprüft/aufgerufen, keine Wiederherstellung behauptet. Watchdog14:10 frisch, security stale_or_error/travel; übrigeProbesok. Routingmanifest abgelaufen, Objekt-PUT403/Aktivierung ungeklärt; keine Umgehung. [Jede Änderung, Prüfung und verbleibende Grenze](master-run-20261213-1400.md).


## Nachweis 16.12.2026, 21 Uhr MEZ – Julia und private Quellenstörung

Alle37Bestandsstatus bleiben unverändert. Fehlende Julia-Ausgabe15.12. einmalig mit Job5333e4e4d698b522a09a0d8fb5e292e9 kostenlos nachgeholt;58,071Sekunden/720p/AAC/deutscheVTT, öffentliche MP4 bytegleich und echte Wiedergabe in beiden Ansichten bestätigt. Alte Videos erhalten. Commits9fb68fc/b845b838, Pages49894598171 erfolgreich. Julia-Push0/6: Nachhol-Datumsgate repariert und9Tests bestanden, aber nur im Repository vorbereitet; produktive sichere Geheimniskonfiguration ungeklärt, kein Versand. PrivateVersion151 weiterveraltet (Meldungen13.12., rund78Stunden), frischerGit-Zugriff scheitert anTLS-Zertifikatskette; keine Umgehung. Routing bis12.12.Archiv. Öffentliche11Quellen nach Wiederanlauf frisch/ok, NationalGzip258Meldungen/Quelle20:59:44 undHash/Uhren bestätigt; VRN/KVVServerprognosen unter180Sekunden; beide Kartenmodi15/15/30Kacheln geprüft. [Alle Änderungen, Tests und Restblocker](master-run-20261216-2100.md).

Abschlussnachtrag: CI135Tests/132bestanden/3übersprungen und9Julia-Tests bestanden. Neuer amtlicher BerlinerVersammlungsfeed-FehlerHTTP429um21:21:49, letzter bestätigterAbruf21:14:37bewahrt; Abrufstörung offen, keine neue Risiko-/Vollständigkeitsbehauptung. Pages49895947956erfolgreich. [Nachweise](master-run-20261216-2100.md).

## 18.12.2026, 16:01 MEZ – Stuttgart: amtliche Prognosen in beiden veröffentlichten Ansichten

Die EFA-BW-Abfahrtstafel für Stuttgart Hbf ließ sich auf `index.html` und `lage.html` einblenden. Der gerenderte Inhalt zeigte die Betreiberzeit 16:01 Uhr und mehrere Soll-/Prognosepaare, darunter ICE 1072 nach Hamburg-Altona 15:49 → 16:01 und MEX12 nach Tübingen 15:53 → 16:02. Damit ist die Einbettung für diesen Desktop-Abruf und diese Betriebsarten belegt. Vollständige Echtzeitabdeckung, mobile Geräteabnahme und getrennte Push-Kanäle bleiben offen. Das getrennte VVS-Sollnetz meldet Verkehrstag 20261218 und 31.262 aktive Fahrten; es liefert keine Fahrzeugpositionen. Die öffentliche Kartenprüfung im selben Lauf ergab je Ansicht 15 Straßen-, 15 Satelliten- und 30 Hybridkacheln; keine Änderung der Einstufungen der 37 Funktionen.


### KVV-Abrufwege · 19.12.2026, 04 Uhr MEZ

Die Quellenübersicht hatte den minütlichen Supabase-Serverabruf als Browser-Direktabruf beschriftet. Der Abrufweg wird jetzt bei der Übergabe ausgewiesen. Beide Ansichten unterscheiden Serverabruf, Browser-Direktabruf und GitHub-Archiv. Gespeicherte Prognosen werden auch innerhalb von drei Minuten historisch dargestellt; die Offline-Kennzeichnung bleibt erhalten. Der Abfahrtstest prüft die drei Pfade, Filter, Fehler und veraltete Antworten. Der Quellenstatus-Test prüft die Kennzeichnung der Abrufwege und den Offlinewechsel. Keine Änderung der Abdeckung oder der bestehenden Push-Kanäle. Geräteabnahme, vollständige Linie-4-Abdeckung und GPS bleiben offen.


## Nachweise 20.12.2026, 05 Uhr MEZ – Verkehr, Archiv und offene Quellenstörung

- In beiden Pages-Ansichten sind die präzisierten Heidelberger Weihnachtsmarkt-Hinweise ([Commit 71b5556](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/commit/71b55563f19e2e45fa2d02410ecc6d6b9c241935)) und beide ausdrücklich angekündigten rnv-Feiertagsfahrpläne ([Commit d470bd1](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/commit/d470bd135021e77951534569b4deab6ccdfc0a00), [Pages](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/actions/runs/50568611347)) belegt. Kein GPS, keine Prognose aus Sollangaben.
- [Pages vom 20.12., 05:01 Uhr](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/actions/runs/50578511829): Die öffentliche komprimierte Deutschlanddatei war bytegleich mit dem Deploy-Commit; 127 Meldungen, Quellenzeit 05:00:46 Uhr, Abruf 05:00:50 Uhr. Sieben Frankfurt/RMV-Freitexttreffer ohne strukturierte Linien oder Haltestellen. KVV-Direktabruf: 40 Zeilen mit CORS-Freigabe; frischer unabhängiger Serverabruf separat in beiden Ansichten erkennbar. Sieben VRN-Haltestellen unter 180 Sekunden. Das VVS-Sollnetz (Verkehrstag 20261220, 13.900 Fahrten) stimmt mit dem veröffentlichten SHA-256 überein.
- Die vorhandenen gezielten Tests für Warnungsstatus, Deutschlandverkehr, VRN-Archiv und KVV-Service-Worker bestanden. Der Service-Worker-Test simulierte Nachrichten; kein Broadcast, keine Geräte- oder Push-Gesamtabnahme. Die Browserprüfung belegte OSM-Straßenkacheln in beiden Ansichten sowie Esri-Satellit und Hybrid auf der Hauptseite.
- Der [Wiederanlauf der Sicherheitsquellen](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/actions/runs/50578439345) veröffentlichte die übrigen Quellen. Der Reisehinweis-Feed bleibt mit HTTP 400 / Enodia gesperrt; letzter erfolgreicher Abruf 19.12., 10:40 Uhr. Privates Sites-Git meldete weiterhin eine nicht vertrauenswürdige TLS-Zertifikatskette. Keine Änderung der Einstufungen der 37 Funktionen.


## Nachweise 20.12.2026, 20 Uhr MEZ – Julia-Kurzausgabe und Quellenprüfung

- [Julia-Veröffentlichung a93a129](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/commit/a93a1290c5a93f12a2672dff9e096c2ea77263ce): Die zuvor reine Vorlesefassung in `index.html` und `lage.html` wurde um HD-MP4 und deutsche VTT ergänzt; Vorlesetext und ältere Ausgaben bleiben erhalten. [Pages-Nachweis](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/actions/runs/50666156939): öffentliche MP4 und VTT stimmen bytegenau mit den geprüften Produktionsdateien überein. Lokaler Decode ohne Fehler; H.264 1280×720, AAC, 43,522 Sekunden. Beide öffentlichen Browserplayer lieferten laufende Wiedergabe ohne Medienfehler. Keine Julia-Push-Zustellung bestätigt, keine Änderung an Wetter-Push oder Freigaben.
- Beide öffentlichen Kartenansichten zeigten geladenes Straßenmaterial; Satellit und Hybrid einschließlich Beschriftung wurden im Browser geprüft. Stuttgarter EFA-Tafel mit tatsächlichen Prognosen um 19:59 Uhr im Probebetrieb, VVS-Sollnetz für den Verkehrstag 20261220. Waldstadt Zentrum: 40 Abfahrten im Betreiberabruf mit Pages-CORS um 19:58:41 Uhr, Servercache separat frisch. Sieben VRN-Servertafeln mit Abrufzeiten um 19:57 Uhr.
- [Nationaler Wiederanlauf](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/actions/runs/50665037215): 271 Einträge; öffentliche Gzip-Datei, Prüfsumme und `main` stimmen überein. Quelle 19:44:46 Uhr, Abruf 19:45:22 Uhr. Der Feed meldete den Notarzteinsatz im Raum Gießen im Freitext; keine strukturierte Linien-/Haltestellenzuordnung oder GPS. RMV direkt HTTP 503. Sicherheitsstatus mit Reisehinweisfehler HTTP 400 / Enodia; zuletzt erfolgreicher Abruf 19.12., 10:40 Uhr. Das Straßenbaustellenregister bleibt auf dem Stand 13.12., 03:02 Uhr; der private Sites-Git-Abruf ist durch die TLS-Vertrauenskette blockiert. Die Einstufungen der 37 Funktionen bleiben unverändert.

## 26.12.2026 – AA-OpenData-Reparatur, technische Teilabnahme

Dokumentierter amtlicher Ersatzpfad real geprüft: 200 Länder/Gebiete und 200 vollständige Detailtexte. Parser-/Cache-/Fehlerfall- und UI-Tests bestanden; 143 Python-Tests, 140 bestanden/3 GTFS-abhängig übersprungen. Ländertexte mit Originalzeiten und Haftungshinweisen erhalten; RSS-Schutz unverändert. Veröffentlichung und tatsächliche Produktionsabnahme werden separat nachgeprüft, keine pauschale Hochstufung der 37 Funktionen. Siehe [AA-Reparaturprotokoll](AA-OPENDATA-2026-12-26.md).

AA-Produktionsabnahme ergänzt: Workflow 51862201112 und Pages 51862369027 erfolgreich. Öffentlicher Länderbestand 200/200, Abruf 26.12. 00:11:16 MEZ, Originaländerung 24.12. 11:26:06 MEZ, SHA256 d96697e0…; Browserstatus in beiden Ansichten, Schweizer Originaltext aufklappbar. Funktionsstatus 5 bleibt Teilbelegt wegen verbleibender Endgeräte-/Offline-/Pushgrenzen; keine pauschale Änderung der anderen 36 Status.

## 26.12.2026 – VVS-Veröffentlichung gegen konkurrierende Datencommits abgesichert

Commit 04cac620813a928bd4d2681ce28be2369fbebadb ergänzt höchstens drei normale Pull/Rebase-/Pushversuche im bestehenden Stuttgart-Workflow; echter Inhaltskonflikt bleibt ein Fehler, kein Force und keine fremden Überschreibungen. Zwei echte lokale Git-Racetests bestanden: unabhängige Änderungen erhalten und erfolgreich veröffentlicht; widersprüchlicher Snapshot abgelehnt und fremde Version erhalten. Produktionslauf nach Codecommit gesondert prüfen. Alle 37 fachlichen Status unverändert; keine pauschale Geräte-/Gesamtfreigabe. [Reparatur und Tests](VVS-PUBLISH-RETRY-2026-12-26.md).


### 26.12.2026 02:07 MEZ — rnv-Originalprüfung (Zwischenstand)

Fünf kuratierte Originale inhaltlich erneut geprüft; M4-Planbeginn auf ca. 00:30 korrigiert. Heidelberg-Weihnachtsmarkt-Original HTTP 404: letzte Bestätigung erhalten, Einzelabruf gestört und Gesamtstand als Archiv gekennzeichnet. Tests für Teilfehler/Offline/Recovery und Service Worker bestanden. Kein Abschluss und keine Änderung der 37 Abnahmestatus. Beleg: `docs/RNV-SOURCE-REVIEW-2026-12-26.md`.


### 26.12.2026 ca. 04:04 MEZ — erneute Quellen-/Browserprüfung

- AA-OpenData: tatsächliches Register 200 Länder; österreichischer Detailabruf erfolgreich. Öffentliche UI bestätigt Abruf 04:00:24 MEZ bei originaler Quellenzeit 24.12.2026 11:26:06 MEZ. OpenAPI erneut gelesen; Bedingungsseite direkt HTTP 400, keine Schutzumgehung.
- Hauptseite im frischen Browser-Tab: Straßenmodus 15 geladene Kacheln; Satellitenmodus 15; Hybridmodus 30 (Bild plus Beschriftung). KVV und VRN zeigen echte aktuelle Serverstände 04:00:04, bei Beobachtung 89 Sekunden alt. Lageansicht navigierbar; vertiefte DOM-/Kachelprüfung dort durch Page.createIsolatedWorld-Timeout blockiert. Keine mobile/Deutschland-Zoom-/Gesamtabnahme daraus ableiten.
- Warnungsworkflow 51887375702 und Pages 51887431006 erfolgreich; letzter Pages-Abschluss 04:01:21 MEZ. GitHub-CLI-HTTP-Abfrage lieferte 403, verbundener GitHub-Lesezugriff funktionierte. Keine parallelen Wiederanläufe.
- Baustellenexport weiter Stand 13.12.2026 03:02:26 MEZ. Unabhängige Alternative tatsächlich geprüft: https://api.mobidata-bw.de/datasets/traffic/roadworks/roadworks_geojson.json liefert 498 Features (530899 Bytes), GeoJSON-Geometrien und Original-Gültigkeitsfelder starttime/endtime. Keine allgemeine Quellen-Erstellungszeit im Antwortobjekt. Lizenz laut bestehendem Quellenregister DL-DE BY 2.0. Noch keine Übernahme: erforderlich sind sicherer Adapter, quellenspezifische Prüfstände und Erhalt der fünf übrigen Archive; ein neuer globaler Zeitstempel würde deren Aktualität verfälschen. Sites-Quellzugriff nicht verfügbar. Damit ist eine unabhängige BW-Teilerneuerung technisch belegbar, jedoch nicht integriert/abgenommen.
- NINA Karlsruhe direkt leer; DWD, GDACS, CERT, Pegel, Versammlungsfeed und Versorgungsseite tatsächlich abgerufen. CISA-Direktabruf dieser Umgebung HTTP 403, Produktionsabruf erfolgreich. Nationale Gzip-Datei dekodiert: Quellenzeit 03:45:16 MEZ, Abruf 03:45:19 MEZ, 71 Meldungen. Bekannte Betreiber-/Linien-/Haltestellen-/GPS-Lücken bleiben.

Keine funktionale Statusaufwertung der 37 Bereiche. Nur neue Prüfnachweise und ausführbare Grundlage für die nächste Baustellenreparatur dokumentiert; keine Reparatur des veralteten Gesamtbestands behauptet.


### 26.12.2026 05:03 MEZ — BW-Adapter implementiert, Produktionsintegration offen

`scripts/refresh_bw_construction.py` und `tests/test_bw_construction.py`: unabhängiger BW-Stagingabruf implementiert; drei Testfälle bestanden und 498 echte Features validiert. Beleg `docs/BW-CONSTRUCTION-ADAPTER-2026-12-26.md`. Keine Aufwertung der 37 Bereiche: Produktionsmerge, zeitlich getrennte Quellenmetadaten und UI-Abnahme noch offen. Öffentlicher Baustellenbestand bleibt veraltet.


### 26.12.2026 06:00 MEZ — unabhängige BW-Publikation eingerichtet, Kartenintegration offen

Vorhandener Verkehrsworkflow aktualisiert künftig `traffic/construction/bw-current.json.gz` aus dem amtlichen BW-Feed. Atomarer Gzip-Export mit echter Abrufzeit; unbekannte Quellen-Erstellungszeit bleibt null. Fehler behalten die letzte gültige Datei und lassen den Workflow Fehler melden; KVV/EMS-Abrufe laufen unabhängig weiter. Vier Tests bestanden, echter Abruf 498 Features. Die sechs bisherigen Archive und ihr Datum bleiben unverändert. Die neue Datei ist noch nicht mit der Kartenanzeige verbunden; keine funktionale Statusaufwertung und keine Fertigmeldung. Code: `scripts/refresh_bw_construction.py`, Tests: `tests/test_bw_construction.py`, Ablauf: `.github/workflows/update-public-reports.yml`.


### 26.12.2026 07:02 MEZ — getrennte BW-Kartenanzeige, Zwischenstand

`bw-construction.js` in index.html und lage.html ergänzt; SW-Cache v32. Eigener BW-Abrufstatus, Suche, Original-Gültigkeit, schaltbare amtliche Geometrien (maximal 300), Originaltext sicher als Text. Keine Aktualisierung des alten Gesamtregisterdatums. Ungültiger/älterer Folgeabruf erhält den letzten geprüften Bestand; Offline-/Fehlerzustand als Archiv sichtbar. UI-Test mit echtem 498-Feature-Snapshot bestanden: Layerlimit, Suche, fehlerhafter Refresh, Offline und Recovery. Neues Testskript `tests/test-bw-construction-ui.cjs`. Echte öffentliche Browserabnahme steht noch aus; keine Gesamt-Statusaufwertung.


### 26.12.2026 08:00–08:02 MEZ — öffentliche BW-Desktopabnahme

Neue tatsächliche Browsernachweise für die bereits veröffentlichte Änderung 88abca823e8d611b4f40aadf337f92dbf26dcd48: Beide öffentlichen Ansichten zeigen den getrennten BW-Abruf 07:50:22 MEZ und 498 laufende/angekündigte Abschnitte; Quellen-Erstellungszeit ausdrücklich nicht geliefert. Hauptseite: 15 geladene Straßenkacheln; BW-Schalter erhöht SVG-Pfade 24→324. Suche Karlsruhe begrenzt auf fünf Abschnitte und 29 Gesamtpfade. Lageansicht: 15 geladene Straßenkacheln, Schalter erhöht Pfade 3938→4238. Erster automatischer Checkbox-Klick dort bestätigte keinen Zustandswechsel; nach frischem DOM war Checkbox aus, semantischer Labelklick aktivierte sie erfolgreich. Keine Anwendungs-JavaScriptfehler daraus belegt; keine künstliche Erfolgswertung des ersten Klicks.

Öffentliche Kernprüfung: Sicherheitsstatus 07:35:24 MEZ alle elf Abrufe ok; KVV 07:50:16 MEZ; nationaler Gzip tatsächlich dekodiert, 180 Meldungen, Quellenzeit 07:44:15/Abruf 07:44:45 MEZ. Watchdog-Probes 07:50 alle vier ok, Wiederanlaufsteuerung 07:55 geprüft, KVV/VRN-Servertafeln 07:56–07:57 aktuell. Pages 51911589346 und Verkehrsworkflow 51911542347 erfolgreich. AA-Verzeichnis mit 200 Ländern und österreichischem Detail real erneut gelesen; Originalzeit unverändert, Nutzungsbedingungsseite aktuell nicht lesbar. Keine neue AA-Quellenzeit erfunden.

Das deutschlandweite Baustellenarchiv bleibt Stand 13.12.2026 03:02:26 MEZ; private Sites-Quelle weiterhin nicht verfügbar. BW-Teilabnahme ersetzt weder Gesamtmigration noch mobile/Geräte-/Offline-/Pushabnahme. Alle 37 fachlichen Einstufungen bleiben unverändert. Fällige 08-Uhr-Nachrichtenausgabe als gekürzte Feiertags-Textausgabe bereitgestellt; keine Videoerzeugung, kein Push oder Broadcast.


### 26.12.2026 10 Uhr MEZ — BW-Offline-Lücke repariert

Aktueller main-Serviceworker enthielt bw-construction.js im Shellcache, aber nicht traffic/construction/bw-current.json.gz in PUBLIC_JSON. Nach Offline-Neuladen war deshalb kein BW-Snapshot garantiert verfügbar. sw.js ergänzt ausschließlich diese öffentliche Route und erneuert Cache auf v33-bw-offline; alle Pushpfade unverändert. tests/test-sw.cjs prüft mit echtem Produktions-Gzip die Archivierung, fehlerhaften Gzip-Folgeabruf und Offline-Neuladen bei unverändertem retrievedAt/sourceTime=null. Bestehende Root/Lage-Trennung, RNV/EMS/Nationalarchiv, API-/Fremdhostausschluss und simulierte Push-Isolation bestanden lokal. Kein Broadcast, keine reale Geräte-Netztrennung behauptet. Veröffentlichung separat nachprüfen. Deutschlandweites Sechs-Quellen-Archiv weiterhin 13.12.03:02:26 MEZ; BW ist nur Teilbestand. Alle 37 fachlichen Einstufungen bleiben unverändert.


### 26.12.2026 11 Uhr MEZ — Schutz des BW-Offlinearchivs gegen ungültige und ältere Antworten

Gezielter Regressionstest mit echter öffentlicher Gzip-Datei belegt: formal gültiges JSON mit featureCount=0 überschrieb bisher den guten Cache. SW übernimmt nun dieselbe Inhaltsvalidierung wie die BW-Anzeige (Schema, Quellen-ID, echte Abrufzeit, Quellenzeit null, Geometrien/Koordinaten, IDs, Original-Gültigkeit) und lehnt ältere Abrufstände vor cache.put ab. Cache v34-bw-validated-archive. Neue Testfälle für abweichende Anzahl, alten Snapshot und ungültige Geometrie zunächst fehlgeschlagen und nach Reparatur bestanden. Bestehende Archiv-/Root-/API-Ausschluss-/simulierte Pushprüfungen erfolgreich. Keine Geräte-Netztrennung oder Änderung an Pushkanälen. Veröffentlichung separat nachprüfen; Einstufungen der 37 Funktionen unverändert. Deutschlandweiter Baustellenbestand bleibt 13.12., BW nur Teilbestand.


### 26.12.2026 13 Uhr MEZ — echte Browserprüfung wieder möglich, Sites-Quellzugriff blockiert

Frischer Browser-Tab statt der zuvor zeitüberschreitenden alten Bindung: Hauptseite mit 15 Straßen-/15 Satelliten-/30 Hybridkacheln; lage.html mit 15 Straßenkacheln geprüft. Tatsächlicher Mannheim-Filter >=5/Ausfälle zeigt vier Fahrten im Serverstand 13:00:04 MEZ: S3 Germersheim Soll13:04 ausgefallen; Betreiberbezeichnung918 Dortmund13:07→13:13; RNV4 Waldhof13:19→13:27;2013 Oberstdorf13:23→13:29. Original-Prognosen und Betreiber-Minutenwerte nicht gleichgesetzt mit GPS oder garantierter Ankunft; keine Ersatzverbindung erfunden. KVV/VRN-Serverstände bei Browserprüfung rund eine Minute alt. Keine mobile/Offline-Geräte-/Pushabnahme.

AA erneut 200 Länder/200 vollständige Texte, österreichischer Detailabruf 34730 Bytes; Originalzeit24.12.11:26:06 bleibt unverändert. Nutzungsbedingungsseite HTTP400. Öffentliche Sicherheitsprüfung12:51:12 und KVV12:50:18 ok; nationales Gzip223Meldungen,Quelle12:39:46/Abruf12:40:17 dekodiert. Pages51943639921 erfolgreich. Watchdog/Recovery und aktive Cronjobs2/3 lesend geprüft. CISA-Direktabruf dieser Umgebung HTTP403, Produktionsquelle erfolgreich.

Konkreter neuer Quellzugriffsblocker: Sites-Metadaten erfolgreich, Version151 bestätigt, vorgesehenen kurzlebigen Quellzugang erneuert (keine Werte veröffentlicht). Unterstützter site-workflow.mjs endet bereits beim Öffnen mit Unable to prepare the Site; auch in separat leerem Arbeitsverzeichnis. Kein Checkoutresultat/keine passende Git-Wiederaufnahmeaufforderung, deshalb keine weiteren identischen Versuche oder Schutzumgehung. Notwendige externe Klärung: Sites-/OpenAI-Support für den Quellhelfer und Projekt appgprj_6ad78e64349c8191b2f697f5433954ba. Sechs-Quellen-Baustellenarchiv bleibt13.12.03:02:26MEZ veraltet; unabhängiger BW-Bestand12:50:24MEZ bleibt getrennt. Alle37fachlichen Einstufungen unverändert.


## Prüfnachweis 26.12.2026 · geplanter 14-Uhr-Lauf (MEZ)

AA-Live-Verzeichnis und öffentliche Ausgabe erneut gegeneinander validiert: 200/200 Länder/Gebiete, keine fehlenden Volltexte oder abweichenden lastModified-Werte. Österreich-Detail 210962 HTTP200, Identität, Warnflags, Text, Disclaimer und Version mit Produktionsvalidator geprüft. Live-Verzeichnis plus vorhandene Volltexte mit collect() erfolgreich: genau ein Verzeichnisabruf, keine redundanten Detaildownloads. Fehlerproben {}, leere/ungültige response sowie leerer Detailtext werden abgewiesen. Jüngste inhaltliche Quellenzeit unverändert 24.12.2026 11:26:06 MEZ, Abruf 26.12.13:30:32 MEZ. Aktuelle Nutzungsbedingungen über angegebenen Link nicht verifizierbar; keine Schutzumgehung, notwendiger Kontaktweg Auswärtiges Amt/Kontaktformular https://www.diplo.de/kontakt. Keine erneute Reparatur oder zusätzliche Last für die funktionierende AA-Pipeline.

Öffentliche Statusdateien Sicherheitsquellen/KVV 13:30:33/13:30:36 MEZ; National-Gzip inhaltlich dekodiert:229Meldungen, Quelle13:54:46/Abruf13:55:17 MEZ, vier Frankfurt/RMV-Texttreffer ohne nachgewiesene vollständige Betreiber-/Linien-/Haltestellen-/GPS-Abdeckung. Pages51950710796 erfolgreich. Watchdogprobes13:55 MEZ alle vier ok, Recovery14:00 MEZ:security/KVVcooldown,nationaldispatch_accepted,Stuttgartfresh_no_dispatch; aktive Cronjobs2/3 und drei jüngste erfolgreiche Job3-Läufe geprüft. Tatsächliche VRN/KVV-Daten13:58/13:59 MEZ. VVSheutige Sollgültigkeit weiterhin88Services/14219Trips; keine Echtzeitabnahme daraus. BW498Geometrien Abruf13:30:44 MEZ, Quellen-Erstellungszeit weiterhin null. Browser Hauptseite:15tatsächlich geladene OSM-Straßenkacheln und serverseitige KVV-/VRN-Daten sichtbar. Hybrid-Umschaltung dieses Laufs durch Browser-Runtime-Zeitüberschreitung nicht abgenommen; frühere Abnahme bleibt historisch.

Neue Inhaltslücke: SWR-Originalrecherche https://www.swr.de/swraktuell/baden-wuerttemberg/karlsruhe/polizeieinsatz-verletzte-karlsruhe-muehlburg-100.html (Erstveröffentlichung26.12.04:56MEZ, aktualisiert10:40MEZ) berichtet unter Berufung auf Polizei drei Verletzte nach Auseinandersetzung25.12.abends in Mühlburg und flüchtigen Tatverdächtigen. Kein entsprechender Eintrag im aktuellen public-reports.json; getrennte Medienquelle, keine amtliche Feedmeldung oder allgemeine Gefahrenwarnung behauptet. DirektabrufeNINA/DWD/CERT/Pegel/Versorgung/Berlin/KVV/rnv/VRN/Polizei erfolgreich; NINA Karlsruhe[] und keine Karlsruhe-DWD-Warnung, PegelMaxau427cm13:45MEZ. GDACS-Direktabruf dieser Umgebung503 und CISA403, während veröffentlichte Produktionsprüfung13:30 erfolgreich war; nicht als globale Anbieter-Störung oder Entwarnung gewertet. Bundesweite Demonstrationsabdeckung, Sites-Quellhelfer und Gesamtintegration bleiben offen; Sechs-Quellen-Baustellenarchiv13.12.03:02:26MEZ weiterhin veraltet. Keine neue Gesamt- oder Geräteabnahme, keine veränderten Funktionssummen, kein Push.


## Versorgungsarchiv-Reparatur · 26.12.2026 nachmittags

Ursache: enrich_recent prüfte Details nur innerhalb von sieben Tagen. Die jüngste Meldung vom10.12. verlor dadurch beim erneuten Indeximport den bereits belegten vollständigen Wiederherstellungstext. Fix58bcfd592863a6acaa1c14f4b8e9248b71bac3ec: zusätzlich jüngste ungeklärte Archivmeldung bounded im Original prüfen; ältere bereits im Index geklärte Meldungen weiterhin nicht erneut abrufen. Unveränderte fünf-Details-Obergrenze, Quellenzeit/publishedAt bleiben null, Fehler bewahren gesamten letzten geprüften Snapshot. Zwölf Utility-Python-Tests bestanden, einschließlich neuem Regressionstest über die Sieben-Tage-Grenze. Echter aktueller Originalabruf bestätigt historische vollständige Wiederherstellung Bergwald/Wolfartsweier; keine aktuelle Entwarnung. CI/Pages und tatsächliche UI-Auslieferung separat prüfen, keine Gesamt- oder Geräteabnahme. AA200/200Volltexte und DetailabrufAT erfolgreich; Originalzeit24.12.11:26MEZ unverändert. Gesamtbaustellenarchiv13.12.03:02MEZ/Sites-Quellhelfer und aktuelle AA-Nutzungsbedingungen weiterhin offen. Keine Änderung von Push, Freigaben, Kosten oder Funktionssummen.


### 26.12.2026 · 20-Uhr-Lauf · AA-Archiv und USGS-Renderer

Browserprüfung: Die öffentliche AA-Datei enthielt 200 vollständige Ländertexte mit identischen Länder-IDs und Versionen zum amtlichen Index; Österreich-Detail HTTP 200. Jüngste Originaländerung unverändert 24.12.2026, 11:26:06 MEZ. Das Frontend blendete den vollständigen Bestand nach 15 Minuten komplett aus. `lage.html` erhält nun einen validierten letzten Bestand, markiert ihn ab 15 Minuten oder nach Abruffehler sichtbar als ARCHIVSTAND mit unverändertem Abrufalter, auch in Länderansichten. Fehlende, unvollständige, zukünftige und ältere Antworten ersetzen den geprüften Bestand nicht. Ein minütlicher Anzeigecheck verhindert eine dauerhaft aktuelle Kennzeichnung beim Altern. Die bestehenden serverseitigen Zeitpläne bleiben erhalten.

Ein versehentlich in den USGS-Renderer eingefügter AA-Detailblock referenzierte die dort nicht vorhandene Variable x. Dieser Block wurde entfernt. Der echte Renderer wurde mit einer nichtleeren Antwort ausgeführt und erreicht wieder den Erfolgsstatus.

Lokal bestanden: erweiterter AA-/USGS-Regressionstest (frisch, älteres gültiges Archiv, sieben ungültige Antworten, Offline-Erhalt, Wiederherstellung, ältere Antwort, Anfrage-Rennen, leerer Start, sichere Textausgabe, Länder-Archivhinweis) sowie Syntaxprüfung aller zehn Inline-Skripte beider Ansichten. Straßenkarte Deutschland auf lage.html und Straßen-/Satellitenbild Mannheim auf index.html tatsächlich gerendert; Hybrid-Umschaltung ausgeführt, keine vollständige mobile oder Geräteabnahme. Versorgungskorrektur aus dem 17-Uhr-Lauf in der veröffentlichten Lageansicht mit vollständigem historischem Wiederherstellungstext bestätigt.

Offen: Gesamtbaustellenarchiv weiterhin Stand 13.12.2026, 03:02:26 MEZ; aktueller BW-Teilbestand ersetzt keine deutschlandweite Abdeckung. AA-Nutzungsbedingungen aktuell nicht vollständig lesbar; notwendige Klärung beim Auswärtigen Amt über https://www.diplo.de/kontakt, keine Schutzumgehung. Sites-Quellcheckout weiterhin nicht bestätigt. CI-, Pages- und Browserabnahme dieser Änderung erfolgt nach dem Commit; noch keine Gesamtfertigstellung.


Nachabnahme desselben 20-Uhr-Laufs: Reparaturcommit [278e5e3aea3e6ce53a0173215153e6e09ebea667](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/commit/278e5e3aea3e6ce53a0173215153e6e09ebea667), [Warnungsworkflow 51994227509](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/actions/runs/51994227509) einschließlich Regressionen erfolgreich. [Pages 51994374007](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/actions/runs/51994374007) erfolgreich auf nachfolgendem Datencommit d967fb27b0; öffentliches lage.html bytegleich mit geprüftem Reparaturstand. Im frisch geladenen Browser: 200 AA-Einträge, gesicherter Abruf 20:05:23 MEZ, jüngste Originaländerung unverändert 24.12. 11:26:06 MEZ. Österreich-Filter, Aufklappen des vollständigen Originaltexts und Haftungshinweis tatsächlich sichtbar. USGS zeigt sieben Erdbeben mit Originalstand 20:06:18 MEZ statt Abbruch. Waldstadt-Serverprognose 20:05:01 MEZ mit 130 Sekunden Alter im Browser bestätigt. Fehler-/Archivfälle sind durch isolierte Ausführung des echten Frontendcodes geprüft; kein echter Geräte-Offlineversuch und keine vollständige Gesamt-Abnahme behauptet.


### 26.12.2026 · 21-Uhr-Prüfung · AA-Offlinearchiv gegen leere/ältere Antworten geschützt

Reproduzierter Fehler: Der echte Service Worker akzeptierte HTTP-200-JSON `{}` und ersetzte damit den zuvor vollständig geprüften AA-Länderbestand. Der neue Test schlug vor der Korrektur mit tatsächlicher Rückgabe `{}` statt des gespeicherten 200-Länder-Bestands fehl. Die im 20-Uhr-Lauf reparierte UI allein konnte dieses Überschreiben des dauerhaften Archivs beim späteren Neuladen nicht verhindern.

`sw.js` validiert nun AA-Snapshots vor dem Speichern: nichtleere Einträge, amtliche URLs, echte zulässige Zeitstempel und bei vollständigem OpenData-Bestand passender countryCount, eindeutige Länder-IDs, Warnflags, Originaltext, Änderungshinweis und Haftungshinweis. Ältere gültige Antworten ersetzen keinen neueren bestätigten Stand. Bereits ungültige Archive werden nicht als gültige Länderantwort zurückgegeben; ohne bestätigten Bestand folgt HTTP 503. Eine gültige Archivrückgabe erhält X-SOC-Archive: 1; `lage.html` kennzeichnet sie sofort als ARCHIVSTAND, auch bei noch geringem Abrufalter. Der bestehende Cache-Namensraum bleibt erhalten, damit die Worker-Aktualisierung geprüfte Archive anderer Module bewahrt.

Lokale Tests bestanden: `tests/test-sw.cjs` mit echtem 200-Länder-Snapshot, neun ungültigen oder älteren Antwortvarianten, Offline-Neuladen, bereits beschädigtem Archiv und Wiederherstellung; bestehende BW-Gzip-, VRN/EMS-, Root/index-, Push- und Fremdquellen-Abgrenzungstests. `tests/test-travel-opendata-ui.cjs` zusätzlich um die unmittelbare Archivkennzeichnung anhand des Service-Worker-Headers erweitert, bestanden. Worker-Syntax ebenfalls geprüft. Veröffentlichungs-/Browserabnahme folgt nach dem Commit und wird nicht vorweggenommen.

Quellenkontrolle: AA-Index und Österreich-Detail HTTP 200; alle 200 Länder-IDs und lastModified-Versionen identisch zum veröffentlichten Bestand, sämtliche Originaltexte und Haftungshinweise vorhanden. Abruf der Nutzungsbedingungen liefert HTTP 400 mit Enodia Verification; deshalb keine aktuelle Bestätigung der Nutzungsbedingungen und keine Umgehung oder identischen Wiederholungsversuche. Notwendiger Kontaktweg Auswärtiges Amt https://www.diplo.de/kontakt. NINA Karlsruhe lieferte eine leere gültige Übersicht; daraus keine allgemeine Entwarnung. DWD, GDACS, CERT, Pegel, Versammlungsquelle, Betreiberarchiv und KVV-Inhalt tatsächlich abgerufen; CISA-Direktabruf HTTP 403, veröffentlichter Pipelinebestand separat erfolgreich geprüft. Bundesweite Demonstrationen bleiben Teilabdeckung, kein Nachweis aller 16 Länder. Gesamtbaustellenarchiv weiterhin Stand 13.12.2026, 03:02:26 MEZ; aktueller BW-Teilbestand ersetzt das alte Gesamtarchiv nicht. Servercron und alle acht KVV-/VRN-Boards aktuell; keine GPS- oder vollständige Netzabdeckung behauptet.
