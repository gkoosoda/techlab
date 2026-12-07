"""Модели устройств считаются и дают физически осмысленные значения."""
import pytest
from physics import DEVICES


@pytest.mark.parametrize("key", list(DEVICES))
def test_default_simulation(key):
    res = DEVICES[key].run({})
    assert res["result"]


def test_press_pascal():
    r = DEVICES["press"].run({"Fh": 100, "k": 1, "d1": 2, "d2": 20})["result"]
    assert abs(r["gain"] - 100 * 0.85) < 1e-6
