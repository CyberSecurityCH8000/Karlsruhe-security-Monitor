import http.client, pathlib, ssl, sys, unittest, urllib.error
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'scripts'))
from fetch_retry import retry_transient

class FetchRetryTests(unittest.TestCase):
    def run_retry(self, side_effects):
        calls = []
        def operation():
            calls.append(1)
            effect = side_effects[len(calls) - 1]
            if isinstance(effect, Exception):
                raise effect
            return effect
        return calls, lambda: retry_transient(operation, delays=(0, 0), sleeper=lambda _: None)

    def test_transient_failures_recover_within_three_attempts(self):
        for error in (TimeoutError(), ConnectionResetError(),
                      http.client.IncompleteRead(b'partial'),
                      urllib.error.URLError(ConnectionResetError()),
                      urllib.error.HTTPError('https://example.invalid', 503, 'x', {}, None)):
            with self.subTest(error=type(error).__name__):
                calls, run = self.run_retry([error, error, b'ok'])
                self.assertEqual(run(), b'ok')
                self.assertEqual(len(calls), 3)

    def test_persistent_transient_failure_still_raises(self):
        calls, run = self.run_retry([TimeoutError()] * 3)
        with self.assertRaises(TimeoutError):
            run()
        self.assertEqual(len(calls), 3)

    def test_non_transient_failures_are_not_retried(self):
        for error in (ValueError('invalid data'),
                      urllib.error.HTTPError('https://example.invalid', 403, 'x', {}, None),
                      urllib.error.URLError(ssl.SSLCertVerificationError('bad cert'))):
            with self.subTest(error=type(error).__name__):
                calls, run = self.run_retry([error])
                with self.assertRaises(type(error)):
                    run()
                self.assertEqual(len(calls), 1)

if __name__ == '__main__':
    unittest.main()
