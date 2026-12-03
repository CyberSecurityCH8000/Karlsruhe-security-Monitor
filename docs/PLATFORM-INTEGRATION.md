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
| Baustellenregister Deutschland | Sechs Straßenfeeds, Ortsregister und unabhängiger Vollvergleich; produktiver Desktop-Stadt-/Radius-/Quellen-/Ebenentest bestanden | Fehlererhaltung jetzt durch tatsächlichen Modulcode geprüft; mobile Offline-Abnahme und redaktionelle Bahn-/Kommunalprojekte offen |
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


## Nach Veröffentlichung tatsächlich bestätigt –03.12.2026 gegen14:34

Implementierungsc6095b225bd427145fb7ea5638dd88df70072e0c: bestehender Warnungsjob47116559571 und öffentlicher Meldungsjob47116559417 erfolgreich. Produktiver Gesamt-KVV-Import14:31:22:72Originaldetails, keine erhaltenen Fehlerzeilen, Quellenstatusok ohne Fehler. Lokaler früherer Timeout bleibt als historischer Prüfpfad dokumentiert, kein aktueller globaler Quellenfehler. Weiterer bestehender Warnungsrefresh47116689131 erfolgreich. Pages-Run47116726263 zu25e775fbef7454f78a5d15e79093d3f0febfb75b erfolgreich.

Live-PWA-Hauptadresse tatsächlich im Desktop-Browser geprüft:232Meldungen,26davon mit belegten Haltestellen. OrtssucheRastatt liefert5Meldungen ohne Punkte; Rücksetzen stellt232wieder her.203tatsächlich gerenderte Haltestellen-Punktobjekte wurden beim Ebenenschalter auf0reduziert und wieder auf203hergestellt. Das sind mehrere Punkte je Meldung, keine203Fahrzeuge. SEV-Filter liefert26Hinweise ohne erfundene Ersatzbusroute. Waldstadtfilter im KVV-Teil liefert den Originalhinweis zur Linie31; Detail geöffnet, Gültigkeit bis18.12. und Alternativen im vollständigen Betreibertext sichtbar. Gemeinsame Navigation zur Lagekarte tatsächlich bedient; dort beide neuen Module mit aktuellen Zeitangaben sichtbar. Keine Push-Schaltfläche oder Ortungsberechtigung ausgelöst.

Mobile CSS-Regeln sind ergänzt, aber der aktuelle Browser lief nicht als echtes Mobilgerät. Keine mobile Installation, keine echte Offline-Netztrennung, keine Geräte-Pushzustellung und keine Hardware-GPS-Abnahme behauptet. Die ursprüngliche37erZuordnung bleibt unauffindbar; keine Gesamtzahlen künstlich verbessert. Nächste reale Schritte: öffentlich freigabefähiges Baustellenregister/Stadtfilter und belegte Geometrien migrieren, Routing-/Prognosebackend kompatibel anbinden, gesonderten KVV-Push samt Besitznachweis/Deduplikation ergänzen und echte Endgeräte-Abnahmen durchführen. Keine Gesamtfertigstellung.


Ergänzender HTTP-Readback: index.html,lage.html,kvv-panel.js,traffic-alerts.js,traffic-platform.css,sw.js und traffic/national-alerts.json.gz byteidentisch zur geprüften Implementierung. Öffentlicher gzip-Snapshot-SHA256 eb9cc53af5b790118fb00bf41fadf10dc9591f38fdbda786f1bbcebaccd3a040. Produktive KVV-Datei:72Originaldetails, Abruf14:31:22, Statusok ohne Fehler. Private Atlas-Publikation84 am03.12.14:36 erfolgreich; unabhängiger Readback14:37:49 bestätigt sechs Quelldateien, unveränderten Routingnamensraum und verweigerten anonymen Zugriff. Freigabepolitik unverändert. Diese getrennte private Prüfung macht den Atlas nicht öffentlich und ersetzt keine offene Plattformmigration.


## Straßenregister und Stadtwahl –03.12.2026 gegen15:40, vor produktiver Nachprüfung

Ausgang74f6a87 und aktueller Atlas-Quellstanda5862c9 geöffnet. Heute bereits00:11geprüfte Straßenfeeds wiederverwendet, keine großen Rohdownloads wiederholt. Neuer Feld-Allowlist-Export übernimmt ausschließlich sechs lizenzierte offizielle Straßenfeeds:10586Quellabschnitte,10107Originalgeometrien und10747amtliche Gemeinden.350redaktionelle Datensätze bleiben von diesem Export ausgeschlossen. Unabhängiger Vergleich aller übernommenen IDs, aller Geometrien und aller Gemeindedatensätze gegen den ursprünglichen Archivstand bestanden; SHA256-Nachweis docs/construction-export-20261203.json. Keine privaten Page-/Sites-Inhalte oder Geheimnisse übernommen.

Neue schaltbare Baustellenebene in beiden vorhandenen Ansichten: Quellenfilter, Textsuche, angekündigte Abschnitte ein/aus, Stadt-/Gemeindesuche mit AGS und5/10/25/50kmUmkreis, Detailkarten mit Quelle/Lizenz/Zeitfenster und Zoom auf die Originalgeometrie. Ortslagepunkte steuern nur den Ausschnitt und werden nicht als Baustellenmarker ausgegeben. Ein Umkreis ist keine amtliche Gemeindegrenze. Mehrere Quellabschnitte sind nicht automatisch mehrere unabhängige Bauvorhaben. Maximal300passende Abschnitte im sichtbaren Kartenausschnitt gleichzeitig gezeichnet; sichtbare Begrenzung, vollständiges importiertes Textregister bleibt filterbar.

Quellgeometrien werden unverändert übertragen. Der Umkreisfilter berücksichtigt kreuzende Segmente, nicht nur Endpunkte. Abgelaufene Tages-/Zeitfenster werden ausgeschlossen. Unterschiedliche Katalog-/Geometriestände werden zurückgewiesen, auch beim Offlinefallback; keine Vermischung frischer Metadaten mit alten Fahrwegen. Fest begrenzte neue öffentliche Dateien im bestehenden Offlinearchiv ergänzt, keine Drittanbieter-Kachelarchive oder privaten APIs. Exportfehler erhalten alle vorherigen Ausgabedateien.

24Python-Regressionen, JavaScript-Syntax, bestehende SW-/Push-/GPS-/NINA-Prüfungen plus neuer Orts-/Geometrie-/Zeitfiltertest bestanden. Zusätzliche echte Voll-Datensatz-QA:10586IDs,10107Geometrien und10747Gemeinden exakt verglichen. Nationalen gemeinsamen Meldungsexport auf tatsächlich geprüften Stand15:33erneuert. CI/produktiver Browser, Navigation und Stadtfilter nach Veröffentlichung gesondert nachprüfen. Keine mobile Hardware-/Installations-/Push-Gesamtabnahme und keine neue37/37-Zahl. Noch offene Gesamtintegration: weitere redaktionelle Baustellen, Fahrstrecken/SEV, Routing-/Prognosebackend, Atlas-3D und Geräte-Ende-zu-Ende.


Ein kleiner Zeitstempel-Endpunkt prüft im geöffneten Browser alle fünfMinuten auf einen neu geprüften Straßenstand. Die größeren Register-/Geometriedateien werden erst bei einem neuen Datenstand nachgeladen; Originalalter bleibt sichtbar, ab36Stunden deutlicher Veraltungshinweis. Gleiche Katalog-/Geometriestände sind Voraussetzung; unveränderte heutige Rohfeeds werden nicht erneut geladen. Quellen-/Stadtfilter bleiben bei Aktualisierung soweit möglich erhalten.


## Produktive Nachprüfung – 03.12.2026, 15:53 Europe/Berlin

Implementierung: 54d92ba584858e2d6cdce9f06fdbc9a051eff5dc. Die tatsächliche Browserprüfung deckte einen Fehler auf: Der Wechsel von 10 auf 25 km aktualisierte die Trefferliste, ließ die Kamera aber im engen Ausschnitt. Korrektur 5a8c8a1465676dcdaadb90cfefd0f60bcac5b306 in construction-layer.js passt die Kamera nun an Ortslage und Radius an. Bestehende Warnungs-CI 47130784132 erfolgreich; Pages-Run 47130825177, build/report/deploy erfolgreich, Datenfolgecommit 916f5a02439b67a77c6736695147a1ae67083948.

Produktiver Desktop-Browser: Karlsruhe, Stadt (08212000), 10 km: 2 Quellabschnitte. Nach Radiuswechsel auf 25 km: 22 Quellabschnitte, 14 Originalgeometrien im sichtbaren Ausschnitt und 14 tatsächlich vorhandene orange SVG-Pfade. Filter BEMaS/Baden-Württemberg: 15 Abschnitte und 15 sichtbare Geometrien. Ausschalten der Ebene: 0 orange Pfade. Gemeinsame Navigation zur Sicherheitslage bedient; dort Register vollständig geladen, 10.310 zum aktuellen Zeitpunkt passende Abschnitte. Satellitenmodus im ersten Prüflauf gewählt, Baustellenoverlay blieb erhalten; Bildqualität der Satellitenkacheln damit nicht abgenommen.

Ein anfänglicher unmittelbarer Checkbox-Prüfschritt nach Stadtwahl meldete unveränderten Schaltzustand; nach frisch beobachtetem vollständig geladenem UI funktionierte derselbe Schalter. Kein belegter Quellenverlust, kein pauschal behaupteter Betreiberfehler. Eine gesonderte Regression auf konkurrierende frühe Eingaben bleibt offen.

24 Python-Tests sowie neue JavaScript-Orts-/Geometrie-/Zeitfilterprüfung, Syntax, SW-Fehlererhaltung, Push-Besitzprüfung, GPS-Simulation und NINA-Regression bestanden. Vollständiger Exportvergleich: 10.586 IDs, 10.107 Originalgeometrien, 10.747 Gemeinden exakt; 350 redaktionelle Datensätze ausgeschlossen. Das sind Quellabschnitte und keine unabhängigen Baustellen.

Private Atlas-Version 85 am 03.12.2026 um 15:47 veröffentlicht. Unabhängiger Live-Readback 15:49:51: sechs Dateien byteidentisch, aktiver Routingnamensraum unverändert, anonymer Zugriff verweigert und private Freigabepolitik erhalten. Page aktualisiert und nicht betroffene Inhalte im Readback erhalten. Keine private Page-Spiegelung.

Offen bleiben insbesondere kuratierte Baustellen, Fahrstrecken/SEV, öffentlicher kompatibler Routing-/Prognosepfad, Atlas-3D, KVV-Abonnement und echte Pushzustellung, echte mobile Offline-/Installations-/GPS-Abnahme. GTFS-RT lieferte keine Fahrzeugpositionen; reale Verspätungen ab fünf Minuten für Waldstadt/Linie 4 nicht als abgenommen ausgeben. Die ursprüngliche 37er-Liste ist weiterhin nicht auffindbar, deshalb keine künstliche Fortschrittszahl. Keine Gesamtfertigstellung.



## Fehlererhaltung der Straßenebene – 03.12.2026, 16:10 Europe/Berlin

Aktueller Quellstand ff157e9d49e23caee0d013edf79f59881bdf0e98 und bestehende vier Workflows vor Änderung gelesen. Konkreter Fehler: refreshRegister ersetzte Katalog/Gemeinden und löschte die vorhandenen Geometrien bereits vor dem neuen Geometrieabruf. Bei dessen Fehler verblieben neue Metadaten ohne den vorherigen geprüften Kartenstand. Jetzt wird ein kompletter benötigter Snapshot einschließlich passender Geometrien gestagt und erst nach erfolgreicher Prüfung übernommen. Bei Fehler bleibt der alte Katalog mit Originalzeit, Geometrien und Auswahl sichtbar; Fehlhinweis ist keine Entwarnung. Ein leerer gültiger Stand darf weiterhin den alten ersetzen.

Anfangs deaktivierte Bedienelemente verhindern Eingaben in den halbfertigen ersten Ladevorgang. Eine überholte asynchrone Stadtwahl wird verworfen; verspätete Geometrieantworten dürfen keinen anderen Katalogstand überschreiben. Quellenangaben werden bei erfolgreichem Wechsel ersetzt, statt sich bei jeder Aktualisierung zu vervielfachen. Keine Änderung an Quellenumfang, DWD-/Julia-Push, GPS oder Zugriffsrechten.

Neue Regression tests/test-construction-ui.cjs führt den echten construction-layer.js mit kontrollierten DOM-/Fetch-/Kartenobjekten aus: initiale Ladesperre, nach neuem Katalog auftretender Geometrie-Zeitfehler mit erhaltenen alten Originalpfaden und ursprünglichem Prüfzeitpunkt, erfolgreiche Wiederaufnahme, begrenzte Quellenliste sowie abgebrochene Stadtwahl. Keine nur gespiegelt nachgebaute Geschäftslogik. Beide bestehenden Warnungsworkflows führen die neue Regression zusätzlich aus. 24 Python-Tests sowie Syntax und vorhandene SW-/Push-/GPS-/NINA-/Geometrieprüfungen erfolgreich. Live-Netztrennung/Hardware-PWA bleiben ungetestet; diese Simulation ist keine Endgeräteabnahme.

Offizielle KVV/VBK/AVG-Prüfung 16:04:18: vollständige Indizes 57/57/15, aktive Originale fachlich unverändert; bekannte entfernte Alt-URLs keine neuen Fehler oder Freigaben. Nationaler geprüfter GTFS-RT-Stand Feed 16:04:44/Abruf16:05:20, Alter36Sekunden, 439Alerts/119302TripUpdates/0VehiclePositions; öffentlicher Allowlist-Export238Hinweise mit24Meldungen mit rohgeprüften Haltestellen. Keine neue fünfminütige Prognosequelle oder GPS-Lücke als geschlossen ausgegeben. Tagesprüfung00:11 nicht wiederholt. Neuer beobachteter Aachen-West–Herzogenrath-Text wird als Feedhinweis geführt; Gegenprüfung in amtlicher Landesauskunft ergab keinen Treffer, Websuche keinen bestätigenden aktuellen Betreibertext. Keine zusätzliche bestätigte Betreiberquelle behauptet.

Noch offen: vollständige Atlasmigration einschließlich weiterer Bahn-/SEV-Geometrien, Routing/Prognosebackend und3D, KVV-Abonnement/Zustellung, Hardware-GPS, echte Offlineinstallation und vollständige End-to-End-Abnahme. Die ursprüngliche37erZuordnung weiterhin unbekannt; keine künstliche Fortschrittszahl. Kein Gesamtabschluss.


Produktive Nachprüfung 03.12.2026 gegen16:11: Warnungs-CI47135013778 und Pages-Run47135059084 (Datenfolgecommit369a347f835b4b99e03aa1229f1d074fa0e1c62a) erfolgreich. Implementierung ea0f644d341911f503805a80b91db4ee6ab49f59. Tatsächlicher Desktop-Browser: Karlsruhe10km liefert2Abschnitte, 25km22Abschnitte und14sichtbare orange Originalpfade, Ausschalten0Pfade. Navigation zur Lagekarte bedient, Register und238nationale Meldungen dort vollständig geladen. Produktive construction-layer.js und national-alerts.json.gz byteidentisch mit geprüften neuen Dateien; unveränderte index.html/lage.html/sw.js stimmen mit ihren originalen Git-Blobs überein. Ein anfänglicher lokaler Bytevergleich scheiterte ausschließlich an beim Wiederherstellen hinzugefügtem Schlusszeilenumbruch; Original-Git-Vergleich bestätigt unveränderte Produktionsdateien. Keine Endgeräte-Netztrennung künstlich ausgelöst und keine Hardware-Abnahme behauptet. Private Karte Version86 erfolgreich unter unveränderter privater Freigabe veröffentlicht; Page-Readback bestätigt erhaltene andere Inhalte. Restlücken und ursprüngliche37erZuordnung unverändert offen.


## KVV-Linienzuordnung und Betriebszeitraum – 03.12.2026, 17:40 Europe/Berlin

Aktueller Quellstand7d62ea6 und index.html/lage.html/sw.js/public-reports.json sowie alle vier vorhandenen Workflows vor Änderungen geprüft. Belegter Fehler: „Linien:2,5,17,NL2“ wurde als2und6erfasst;6stand als Pendellinie im weiteren Originaltext und bleibt dort vollständig erhalten. „Linie129,131,140“ enthielt nur129, „731,731s“ nur731. scripts/kvv.py erfasst jetzt die ausdrücklich in der Betreiberüberschrift bezeichnete gesamte Liniengruppe, ersatzweise die erste explizite Linienangabe im Originaltext. Keine Zugnummern/Uhrzeiten als Linien und keine Alternativen als betroffene Linien. Beispiele S7/S8, S1/S11, SEV14/14X/14N/15 und X45 werden getrennt erhalten.

KVV-/AVG-Listenfenster werden als listWindowText getrennt geführt. Ein „Von16.11.07:27…“ im Kopf wird nicht mehr als eigentlicher Betriebsbeginn ausgegeben. Ein ausdrücklich beschrifteter Zeitraum wird wörtlich übernommen; sonst bleibt die tatsächliche Gültigkeit im vollständig erhaltenen Originaltext. kvv-panel.js kennzeichnet beide Begriffe getrennt. Unvollständige/missgebildete Folgesnapshots werden vor dem Ersetzen des letzten gültigen UI-Standes abgewiesen. Originaltexte als Text statt HTML, PDF-Links und bisherige Filter erhalten. Keine ungeprüfte Haltestellenstruktur, Verspätung oder Geometrie ergänzt.

Zwei neue Python-Regressionen mit mehreren konkreten Betreiber-Liniengruppen und Listen-/Betriebszeit-Konflikten:26Python-Tests bestanden. Neuer Test tests/test-kvv-ui.cjs führt das tatsächliche UI-Modul aus: vollständige Liniengruppen, getrennteZeitangaben, lokalerFilter, reinesTextrendering, fehlerhafter/Netzfehler-Folgestand behält geprüfte Inhalte; gültigerleererStand ersetzt. Bestehende Syntax-, SW-, Push-Besitz-, GPS-Simulations-, NINA- und Baustellenprüfungen erfolgreich. Beide bestehenden Warnungsworkflows führen die neue UI-Regression aus; kvv-panel.js löst bestehende Prüfung aus. Vorhandener öffentlicher Datenworkflow prüft KVV-Parser vor dem Datenabruf; keine neue Automatisierung, Zeitpläne und Zugriffsrechte unverändert.

Tatsächlicher lokaler Gesamtabruf17:37:21:72Originaldetails ohne Fehler, alle mit neuer Metadatenableitung;31mit ausdrücklich extrahiertem Zeitraum. PolizeiRSS404, vorhandener amtlicherNewsroomfallback erfolgreich mit30Artikeln; Veröffentlichungszeiten weiterhinunbekannt. Keine bloßenLinks als Integration gezählt. Nationalen öffentlichen Allowliststand auf17:36erneuert;220Hinweise nach zwei belegtenArchivierungen. KeineGPSVehiclePositions. Private Inhalte und Geheimnisse nicht übernommen.

Offen bleiben gesonderter KVV-Push samt realer Zustellung, echte>=5Minuten-Prognosen für Linie4/Waldstadt, vollständige Fahrstrecken-/SEV-/3D-/Routingmigration sowie Hardware-/Offline-/End-to-End-Abnahmen. Keine Verbesserung einer unbekannten37erGesamtzahl; keineFertigmeldung. ProduktiveCI,Datensatz undBrowser nachVeröffentlichung separat belegen.


Produktive Nachprüfung 03.12.2026 gegen17:44: Implementierung dd1012a22e8c5f15744c347ca8e97be8271920be, Warnungs-CI47153493399 und öffentlicher Meldungsworkflow47153493277 erfolgreich. Pages-Run47153602134 zu5df05477ebf397983ffdb86912ceadc3cbc98b1d erfolgreich. Produktiver Gesamt-KVV-Import17:41:11:72Originaldetails,0Detailfehler; Liniengruppen2/5/17/NL2,129/131/140 und731/731s sowie Listenfenster unabhängig perRepositorydatei bestätigt.

Tatsächlicher Desktop-Browser: Originaldetail2/5/17/NL2 geöffnet, vollständige Liniengruppe und getrennter Listenfensterhinweis sichtbar, weitere Pendellinie6 im erhaltenen Originaltext. Lokaler Waldstadtfilter und Bus31-Detail bedient; ErsatzhalteHallescheAllee/Fächerbad und18.12. im Original sichtbar. Aktualisieren-Schaltfläche erfolgreich bedient. DeutschlandsucheNeckargemünd:2Hinweise ohne erfundenePunkte; RE10a-Detail und ausdrücklich gekennzeichneter unterschiedlicher Betreiberstand zumSEV sichtbar. Navigation zurLagekarte bedient, derselbe aktuelleKVV-/nationaleStand dort geladen. KeineOrtungs-/Pushberechtigung ausgelöst, keinTestbroadcast. Echte mobile Netztrennung/Installation/GPS-/Push-Ende-zu-Ende weiterhin offen. PrivateKarteVersion87 erfolgreich bereitgestellt, Freigabepolitik und anderePage-Inhalte erhalten. KeinGesamtabschluss.
