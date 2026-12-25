# AA-OpenData-Reparatur – 26.12.2026

Ausgangslage: Der öffentliche Reisehinweisstand vom 21.12., 15:45:25 MEZ blieb erhalten, weil der bisherige RSS-Pfad HTTP 400 / Enodia zurückgab. Der Zugriffsschutz wird nicht gelöst oder umgangen.

## Tatsächlich geprüft

Die vom Nutzer genannte bundesAPI-OpenAPI-Spezifikation und der darin dokumentierte amtliche Endpunkt `/opendata/travelwarning` wurden gelesen. Die Nutzungsbedingungen unter https://www.auswaertiges-amt.de/de/service/opendata/open-data-schnittstelle-736118 wurden über den indexierten amtlichen Inhalt geprüft (direkter HTML-Abruf HTTP 400). Sie verlangen vollständige, aktuelle und klar zugeschriebene Übernahme. Kontakt für Dokumentation/Anbieterprobleme: https://www.diplo.de/kontakt; es wurde keine externe Nachricht versendet.

Der reale Gesamtcheck prüfte 200 eindeutige Länder/Gebiete und alle 200 vollständigen Detailantworten, darunter Schweiz, Österreich und Ukraine. Der fertige öffentliche Datenkandidat umfasst 9.332.508 UTF-8-Bytes. Jüngste Originaländerung: 24.12.2026, 11:26:06 MEZ. Das globale Listenfeld `lastModified` ist älter und wird separat erhalten; es wird nicht als jüngste Länderänderung ausgegeben. Ein erfolgreicher Abruf erzeugt keine neue Quellenzeit.

Amtliche Eigenheit: Der Listenname von Dominica enthält den ganzen Titel. Nur dieser reine Namensunterschied ist zulässig; IDs, beide ISO-Codes, Titel, Versions-/Gültigkeitszeiten und alle vier Warnflags werden unabhängig davon verglichen. Fehlende Texte, Haftungshinweise, IDs, Versionen oder Antwortteile verhindern die Gesamtübernahme.

## Änderungen

- `scripts/travel_opendata.py`: vollständige index-/detailgeprüfte OpenData-Erfassung; maximal vier parallele Abrufe in begrenzten Gruppen; Abbruch bei fehlerhafter Gruppe. Unveränderte validierte Ländertexte werden bei späterem Lauf aus dem geprüften Snapshot wiederverwendet.
- `scripts/refresh_public_data.py`: nach RSS-Ausfall einmal den dokumentierten OpenData-Pfad prüfen; nur einen vollständigen gültigen Bestand atomar übernehmen. Fehler bewahren das letzte geprüfte Archiv und seinen Zeitstempel. Konkrete gemeinsame Fehlerdiagnose mit amtlichem Kontaktweg.
- `lage.html`: vollständige Originaltexte, Änderungs- und Haftungshinweise aufklappbar, als inaktiver Text; Warnstufen sichtbar; vollständigen Länderbestand und Originaländerungszeit getrennt vom Abruf anzeigen; ältere Abrufe nach 15 Minuten zurückweisen.
- `monitor-status.js`: neutrale Quellenbezeichnung für RSS oder OpenData in beiden Ansichten.
- `sw.js`: Cache-Version v29 für die geänderte Oberfläche; bestehende Offline-/Pushregeln erhalten.
- `tests/test_travel_opendata.py`, `tests/test_travel_access_challenge.py`, `tests/test-travel-opendata-ui.cjs`: vollständiger/abgeschnittener Bestand, leer/deaktiviert/HTML, falsche Flags, zukünftige Quellenzeit, widersprüchliche Details, Namensabweichung, Cache-/Deltaabruf, Erhalt bei Fehler und korrekter Quellennachweis; UI prüft Vollständigkeit und Alter.
- `.github/workflows/update-warnings.yml`: zusätzlichen UI-Test im bestehenden Workflow ausführen; bestehende Zeitplanung unverändert.

## Abnahme vor Veröffentlichung

Python-Gesamtsuite: 143 Tests, 140 bestanden, 3 GTFS-Binding-Tests übersprungen (diese gehören in den dedizierten GTFS-Workflow). AA-UI-Test, Monitorstatus-Regression und beide Service-Worker-Tests bestanden. Alle Inline-Skripte von lage.html syntaktisch geprüft. Der Live-Gesamtcheck aller 200 Detailtexte bestand.

Produktionsabnahme ist beim Codecommit noch offen: bestehender Warnungsworkflow muss die Daten übernehmen, anschließend Pages, öffentliche JSON-Inhalte und Oberfläche erneut prüfen. Kein Abschluss aller 37 Funktionen. Straßenkarte im echten Browser: 15/15 geladene OSM-Kacheln. Unabhängige KVV-/VRN-Serverdaten in der öffentlichen App angezeigt. Baustellenregister weiterhin Prüfstand 13.12.; rnv-Meldungsarchiv 20.12.; Stuttgart-Serviceprüfung noch 25.12. nach Mitternacht. Diese Grenzen wurden nicht grün gefärbt.
