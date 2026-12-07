"""Пошаговые уроки по устройствам. Ключ урока совпадает с ключом устройства."""
from . import press, pulley, gearbox, engine, gear_pump, rod_pump

LESSONS = {m.LESSON.key: m.LESSON for m in (press, pulley, gearbox, engine, gear_pump, rod_pump)}
