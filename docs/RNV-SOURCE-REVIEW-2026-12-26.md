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
