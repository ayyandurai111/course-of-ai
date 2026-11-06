# retry.py: free tiers say "slow down" (HTTP 429). Wait a little, then try again.
import functools
import random
import time

RETRY_STATUS = (408, 429, 500, 502, 503, 504)
RETRY_NAMES = ("APITimeoutError", "APIConnectionError", "ReadTimeout", "ConnectTimeout", "ConnectError")


def retryable(error):
    status = getattr(error, "status_code", None) or getattr(getattr(error, "response", None), "status_code", None)
    return status in RETRY_STATUS or type(error).__name__ in RETRY_NAMES


def with_retry(fn, tries=5, base=1.0):
    """Call fn again after 1s, 2s, 4s, 8s... (with random jitter) when the error is temporary."""

    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        for attempt in range(tries):
            try:
                return fn(*args, **kwargs)
            except Exception as e:
                if attempt == tries - 1 or not retryable(e):
                    raise
                wait = base * 2**attempt * random.uniform(0.5, 1.5)
                print(f"(temporary error {type(e).__name__}, retrying in {wait:.1f}s)")
                time.sleep(wait)

    return wrapper
