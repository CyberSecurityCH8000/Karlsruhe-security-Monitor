# BW-Baustellenadapter — 26.12.2026 05:03 MEZ, Zwischenstand

Vorher kein eigenständig ausführbarer BW-Abruf im Security-Monitor. Jetzt scripts/refresh_bw_construction.py: begrenzter amtlicher HTTPS-Abruf, Prüfung der FeatureCollection, eindeutiger IDs, WGS84-Koordinaten und Original-Gültigkeitszeiten mit Offset. Atomare Ausgabe ausschließlich an explizites Stagingziel; bei Fehler keine Ersetzung des letzten gültigen Bestands. Quellenzeit bleibt null, da nicht geliefert; keine Ableitung aus Gültigkeitsdaten. Originalfelder unverändert, Lizenz und Herkunft enthalten.

Drei unittest-Testfälle bestanden: Originalerhalt, fehlerhafte/duplizierte/leere Daten und Timeout mit Archiv-Erhalt, atomarer Erfolgsfall. Echter Abruf erfolgreich: 498 Features, 26.12.2026 05:02:52 MEZ; Antwort-SHA256 457fe9dd8b300779b82db08694ac0ac5700191afc840b021d18ad3f13749526a.

Noch nicht mit Produktionsworkflow oder Karte verbunden. Erforderlich: quellenspezifisches Metadatenmodell, geprüfter Merge nur der BW-Zeilen/Geometrien unter Erhalt der fünf übrigen Archive, UI-Abnahme. Der öffentliche Gesamtbestand bleibt 13.12.2026; keine Wiederherstellung behauptet. Keine neue Automation, Kosten, Rechteänderungen oder Pushs.

Kernprüfung: öffentliche 11 Quellen ok, KVV-Meldungen 04:50 MEZ; Watchdog 04:55 MEZ ok, Wiederanlaufsteuerung 05:00 MEZ; tatsächliche VRN-/KVV-Boards bei Prüfung unter 180 Sekunden. Nationales Gzip dekodiert: Quellenzeit 05:00:16 MEZ, Abruf 05:00:21 MEZ, 106 Meldungen. Bestehender nationaler Workflow 51893752797 und Pages 51893794712 erfolgreich. AA-Verzeichnis 200 Länder und Detailabruf erneut geprüft; keine künstlichen Zeitstempel. Browser-Gesamtabnahme in diesem Schritt nicht durchgeführt.
