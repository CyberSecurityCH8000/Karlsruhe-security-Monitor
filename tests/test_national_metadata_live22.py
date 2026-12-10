import unittest
from test_national_metadata import module

class LiveMetadataTests(unittest.TestCase):
    def test_exact_live_equipment_not_disruption(self):
        for text in ['Niederflurfahrzeug','Behindertengerecht','Kleinbus','Fahrradmitnahme reservierungspflichtig','Komfort Check-in verfügbar - wenn möglich bitte einchecken','Fahrradreservierung unter 030 2970 oder in Reisezentren + DB Agenturen','Deutschlandticket gültig (ohne Mitnahmeregelung)','Teilstrecke nur 2.Kl.']:
            with self.subTest(text=text): self.assertTrue(module.is_metadata_only(text,text))

    def test_faults_and_unknown_details_retained(self):
        for title,body in [('Niederflurfahrzeug','Heute ohne fahrzeuggebundene Einstiegshilfe'),('Behindertengerecht','Aufzug defekt Gl.5 TR'),('Deutschlandticket gültig (ohne Mitnahmeregelung)','Fahrt entfällt'),('Kleinbus','Unbekannter neuer Hinweis'),('Niederflurfahrzeug','Barrierefreier Einstieg nicht möglich')]:
            with self.subTest(title=title): self.assertFalse(module.is_metadata_only(title,body))
