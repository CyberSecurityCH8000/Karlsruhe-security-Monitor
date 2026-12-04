# KVV-Push: noch nicht aktivierter Vertrag

Der Serviceworker verarbeitet `kind: kvv` getrennt von DWD, Julia und GDACS. Es gibt weiterhin keinen als vollständig abgenommenen KVV-Versand oder eine fertige Abonnementoberfläche. Die Backendvorbereitung bleibt deaktiviert.

Erforderliche Felder: `recordKey` im Format `kvv:<Original-ID>` oder `avg:<Original-ID>`, `fingerprint` als 64 kleine Hexzeichen, `issuedAt` und `sourceRetrievedAt` als ISO-Zeitstempel mit Zeitzone, `title`, `body` und `sourceUrl`. Die Betreiberkennung unterstützt auch historische `_KVV_ICSKVV`-IDs. Quellenabruf darf nicht nach Ausgabe liegen; beide Zeiten dürfen höchstens eine Stunde alt sein. Maximal 60 Sekunden Uhrabweichung in die Zukunft sind erlaubt.

Quellenlink: HTTPS ohne Benutzerinformationen oder abweichenden Port, Host `www.kvv.de`, `www.vbk.info` oder `www.avg.info`, Pfad `/fahrplan/verkehrsmeldungen.html`. Der Worker prüft Metadatenform und Alter; die Bestätigung des fachlichen Inhalts muss der künftige serverseitige Dispatcher leisten. Individuelle Veröffentlichungszeit, Abrufzeit, Prognose und Soll sind weiter getrennt zu behandeln.

Titel und Text sind begrenzt. Ereignistag folgt Originalkennung und fachlichem Fingerprint. Benachrichtigungsklick öffnet ausschließlich `./#kvv-ticker`; ein mitgesendeter Fremdlink wird ignoriert. Ungültige Daten erscheinen als KVV-Datenhinweis ohne bestätigte neue Störung.

Nachweis: `node tests/test-kvv-sw.cjs` und `node tests/test-sw.cjs`; ausschließlich simulierte Ereignisse und Registrierungsobjekte. Kein realer Push versendet, kein Endgerät oder reales Abonnement geprüft.
