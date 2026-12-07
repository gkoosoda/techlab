"""Реестр устройств платформы. Чтобы добавить новое устройство,
создайте модуль с объектом DEVICE и добавьте его в список ниже."""
from . import press, gearbox, engine, pulley, gear_pump, rod_pump

DEVICES = {m.DEVICE.key: m.DEVICE for m in (pulley, gearbox, press, gear_pump, rod_pump, engine)}
