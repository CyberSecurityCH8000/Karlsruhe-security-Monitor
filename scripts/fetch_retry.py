"""Bounded retry for transient transport failures when fetching official sources.

Only the fetch itself is retried (same URL, at most three attempts with short
backoff). Validation errors, HTTP client errors and certificate failures are
never retried, and a source that stays down still raises, so callers keep
their existing fail-closed / alarm behaviour.
"""
import http.client
import ssl
import time
import urllib.error

ATTEMPTS = 3
DELAYS = (2, 5)


def is_transient(exc):
    if isinstance(exc, urllib.error.HTTPError):
        return exc.code in (408, 429) or exc.code >= 500
    if isinstance(exc, (TimeoutError, ConnectionError,
                        http.client.IncompleteRead)):
        return True
    if isinstance(exc, urllib.error.URLError):
        reason = getattr(exc, 'reason', None)
        if isinstance(reason, ssl.SSLError):
            return False
        return isinstance(reason, (TimeoutError, ConnectionError, OSError))
    return False


def retry_transient(operation, *, attempts=ATTEMPTS, delays=DELAYS,
                    sleeper=time.sleep, label='source fetch', retry_on=()):
    for attempt in range(1, attempts + 1):
        try:
            return operation()
        except Exception as exc:
            if attempt >= attempts or not (is_transient(exc)
                                           or isinstance(exc, retry_on)):
                raise
            delay = delays[min(attempt - 1, len(delays) - 1)] if delays else 0
            print(f'{label} attempt {attempt}/{attempts} failed '
                  f'({type(exc).__name__}: {exc}); retrying in {delay}s')
            if delay:
                sleeper(delay)
