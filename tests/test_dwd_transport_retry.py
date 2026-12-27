import io
import pathlib
import ssl
import sys
import unittest
import urllib.error
from unittest.mock import patch

sys.path.insert(0, str(pathlib.Path(__file__).parents[1] / 'scripts'))
import refresh_public_data as feeds


class DwdTransport(unittest.TestCase):
    def test_tls_handshake_timeout_retries_same_official_url_once(self):
        raw = b'{"time":1798383676000,"warnings":{}}'
        timeout = urllib.error.URLError(TimeoutError('TLS handshake timeout'))
        with patch.object(feeds.urllib.request, 'urlopen', side_effect=[timeout, io.BytesIO(raw)]) as open_url:
            self.assertEqual(feeds.fetch(feeds.URLS['dwd'][1]), raw)
            self.assertEqual(open_url.call_count, 2)
            self.assertTrue(all(call.args[0].full_url == feeds.URLS['dwd'][1] for call in open_url.call_args_list))

    def test_repeated_timeout_is_bounded_and_stays_an_error(self):
        with patch.object(feeds.urllib.request, 'urlopen', side_effect=TimeoutError('timeout')) as open_url:
            with self.assertRaises(TimeoutError): feeds.fetch(feeds.URLS['dwd'][1])
            self.assertEqual(open_url.call_count, 2)

    def test_http_denial_and_certificate_failure_are_not_retried(self):
        errors = [urllib.error.HTTPError(feeds.URLS['dwd'][1], 403, 'Forbidden', {}, io.BytesIO(b'')),
                  urllib.error.URLError(ssl.SSLCertVerificationError('certificate verification failed'))]
        for error in errors:
            with self.subTest(error=type(error).__name__), patch.object(feeds.urllib.request, 'urlopen', side_effect=error) as open_url:
                with self.assertRaises(type(error)): feeds.fetch(feeds.URLS['dwd'][1])
                self.assertEqual(open_url.call_count, 1)


if __name__ == '__main__': unittest.main()
