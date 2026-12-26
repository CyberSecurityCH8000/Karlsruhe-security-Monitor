# rnv-Originalprüfung 26.12.2026, 02:07 MEZ — Zwischenstand

Fünf der sechs kuratierten rnv-Originalseiten wurden tatsächlich abgerufen und inhaltlich mit den Betriebsangaben verglichen. Aktuelle Antwort-Hashes und erfolgreiche Prüfzeiten stehen je Datensatz. Veröffentlichungszeit bleibt null, da sie nicht belegt ist. Keine GPS-Daten oder Geometrien ergänzt.

## Änderungen

- Heidelberg, Feiertagsfahrplan: M4-Beginn laut Original etwa 00:30 Uhr des Folgetages statt bisher 01:00 Uhr. Planangabe, keine Prognose.
- Heidelberg, Weihnachtsmärkte: Original liefert HTTP 404. Planfenster endete am 23.12. etwa 16 Uhr. Inhalt und letzter erfolgreicher Prüfzeitpunkt vom 20.12. bleiben erhalten. Separater Fehlversuch mit realer Uhrzeit, kein Wiederaufnahmebeleg.
- Die UI zeigt Teilfehler als Archivstand und kennzeichnet den betroffenen Originalabruf. Ein frischer Gesamtprüfzeitpunkt verdeckt keine Einzelstörung mehr.
- Service-Worker-Cache v30 für die geänderte öffentliche JS-Datei.

## Nachweise und Grenzen

`node tests/test-rnv-source-status.cjs` bestanden: gemischter Erfolg/404, Originalzeit beibehalten, abgelaufenes Planfenster, Recovery und Offline, unzulässige Metadaten, M4-Korrektur. `node tests/test-sw.cjs` bestanden: rnv/EMS-Archivretention, Offline-Identitäten, keine API-/Drittanbieterarchivierung, Push-Kanalregression. JS-Syntaxprüfung bestanden.

AA-Live-Register: 200 Einträge; österreichischer Detailtext erneut zugänglich (31.274 Zeichen). Öffentlicher AA-Abrufstand 01:40 MEZ; Original-Quellenzeit 24.12.2026 11:26:06 MEZ unverändert. OpenAPI gelesen. Nutzungsbedingungsseite aktuell HTTP 400; auch Rechercheabruf nicht zugänglich. Keine Schutzumgehung und keine Erweiterung der bisherigen Nutzung. Die indexierte amtliche Seite wurde zusätzlich gelesen: vollständige, aktuelle Übernahme und erkennbare AA-Herkunft; Dokumentations-/Nutzungsmitteilung über https://www.diplo.de/kontakt unter Angabe der Anwendung. Eine bereits erfolgte Kontaktaufnahme ist in diesem Lauf nicht belegt; keine Nachricht versendet.

Watchdog und VRN-Cron aktiv (5 Minuten/1 Minute); tatsächliche Board-Antworten frisch, Cron-Erfolg allein nicht als Datennachweis verwendet. Öffentliche Hauptseite zeigt AA-Status und geladene OSM-Kacheln. Weitere Kartenmodi, mobile Vollabnahme und alle 37 Funktionen damit nicht vollständig abgenommen.

Baustellenexport bleibt Stand 13.12.; nationale Betreiber-/Linien-/Haltestellen-/GPS-Abdeckung bleibt lückenhaft. Keine Statusaufwertung der Gesamtintegration. Veröffentlichung und Browserabnahme der Änderung werden im Laufbericht mit Commit-/Pages-Belegen ergänzt.

## Veröffentlichungsabnahme im selben Lauf

- Code/Daten/Tests: Commit [275e38c](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/commit/275e38c0d409dcad932c313a9f6260dc09c838cf).
- Warnungsworkflow [51875418504](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/actions/runs/51875418504) erfolgreich. Alle elf Quellen im Produktionslauf erfolgreich; öffentlicher Status 26.12.2026 02:09:14 MEZ, AA 02:09:13 MEZ. Direkte Abrufe aus dieser Prüfumgebung lieferten separat GDACS HTTP 503 und CISA HTTP 403; die erfolgreiche Produktionspipeline ist davon zu unterscheiden.
- Pages [51875464069](https://github.com/CyberSecurityCH8000/Karlsruhe-security-Monitor/actions/runs/51875464069) erfolgreich, Ende 26.12.2026 02:10:28 MEZ. Öffentlich gelieferte JS-, SW- und rnv-JSON-Dateien bytegleich mit den getesteten Dateien. Beide HTML-Seiten enthalten die Integration.
- Browser: Hauptseite und lage.html zeigen den eingeschränkten rnv-Archivstatus. In lage.html wurden beide Meldungen aufgeklappt: HTTP-404-Hinweis und M4 00:30 bestätigt. OSM-Kacheln in beiden Ansichten geladen. Erweiterte Kartenmodusprüfung teilweise durch Browser-Runtime-Zeitüberschreitungen blockiert; Satellit/Hybrid/mobile Vollabnahme offen.
- Nationale Gzip-Datei dekodiert: Quellenzeit 02:05:15 MEZ, Abruf 02:05:27 MEZ, 146 Meldungen. Frankfurt: zwei vorhandene Meldungen, keine strukturierten Linien/Haltestellen und keine belegte GPS-Zuordnung. national-traffic.yml bestätigt 15-Minuten-Zeitplan (6/21/36/51).
- SQL 02:10:45 MEZ: alle vier Watchdog-Probes ok, letzte Prüfung 02:05; VRN-Abfahrten tatsächlich 02:08/02:09, alle sieben Boards ok; KVV-Serverboard 02:09 ok. Keine parallelen Wiederanläufe ausgelöst. Keine Pushs, keine neue Automation und keine Rechte-/Kostenänderung.
