# timer.py: measure how long each stage takes, so you fix the slow one and not a guess.
import time
from contextlib import contextmanager


class Timer:
    def __init__(self):
        self.ms = {}

    @contextmanager
    def stage(self, name):
        start = time.perf_counter()
        try:
            yield
        finally:
            self.ms[name] = round((time.perf_counter() - start) * 1000)
