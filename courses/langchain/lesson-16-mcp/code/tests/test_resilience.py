# test_resilience.py: fast checks of the failure counters. No network, no model and no key are needed.
from mylc.middleware.resilience import OutageCounter
from mylc.tools.flaky import Flaky


def test_flaky_fails_the_first_times_and_then_works():
    flaky = Flaky(failures=2)
    for _ in range(2):
        try:
            flaky.call()
        except ConnectionError:
            continue
        raise AssertionError("expected a ConnectionError")
    flaky.call()  # the third call works
    assert flaky.calls == 3


def test_the_outage_counter_fails_only_the_first_calls():
    counter = OutageCounter(failures=2)
    assert [counter.should_fail() for _ in range(4)] == [True, True, False, False]
