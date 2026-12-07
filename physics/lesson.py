"""Пошаговые уроки и расчётные задачи ТехЛаб.

Идея: ученик не подгоняет ползунки, а СЧИТАЕТ.
  * У каждой задачи случайные исходные данные (генерируются по seed),
    поэтому ответ нельзя списать у соседа или подобрать на модели.
  * Правильные ответы вычисляются и хранятся только на сервере.
  * В большом проекте ученик сам принимает конструкторские решения
    (поле kind="design"), а затем рассчитывает следствия этих решений
    (поле kind="calc"). Сервер проверяет, что расчёт соответствует
    выбранной конструкции и что выполнены требования ТЗ. В конце
    устройство «собирается» из чисел ученика и запускается на модели.
"""
from __future__ import annotations

import math
import random
from dataclasses import dataclass, field
from typing import Callable, Any

Ctx = dict


# ---------------------------------------------------------------- форматирование
def num(v: float, digits: int | None = None) -> str:
    """Число в русской записи: 1 234,5. Без лишних нулей."""
    if isinstance(v, bool):
        return "да" if v else "нет"
    if digits is None:
        a = abs(v)
        digits = 0 if a >= 100 else 1 if a >= 10 else 2 if a >= 1 else 3
    s = f"{v:,.{digits}f}".replace(",", " ").replace(".", ",")
    if "," in s:
        s = s.rstrip("0").rstrip(",")
    return s


class _Fmt(dict):
    def __missing__(self, k):
        return "{" + k + "}"


def render(template: str, ctx: Ctx) -> str:
    """Подставляет значения: {m} — авто-формат, {m:2} — 2 знака после запятой."""
    out, i = [], 0
    while i < len(template):
        j = template.find("{", i)
        if j < 0:
            out.append(template[i:])
            break
        k = template.find("}", j)
        out.append(template[i:j])
        key = template[j + 1:k]
        name, _, dg = key.partition(":")
        if name in ctx and isinstance(ctx[name], (int, float)):
            out.append(num(ctx[name], int(dg) if dg else None))
        elif name in ctx:
            out.append(str(ctx[name]))
        else:
            out.append("{" + key + "}")
        i = k + 1
    return "".join(out)


def parse_number(raw: Any) -> float | None:
    if raw is None:
        return None
    if isinstance(raw, (int, float)):
        return float(raw) if math.isfinite(raw) else None
    s = str(raw).strip().replace(" ", "").replace("\u00a0", "").replace(",", ".")
    s = s.replace("·10^", "e").replace("*10^", "e").replace("×10^", "e")
    try:
        v = float(s)
    except ValueError:
        return None
    return v if math.isfinite(v) else None


# ---------------------------------------------------------------- генераторы
def off_grid(rng: random.Random, lo: float, hi: float, digits: int = 1) -> float:
    """Случайное число, не попадающее на «круглую» сетку ползунков (…,0 и …,5)."""
    for _ in range(100):
        v = round(rng.uniform(lo, hi), digits)
        last = round(v * 10 ** digits) % 10
        if last not in (0, 5):
            return v
    return v


def pick(rng: random.Random, lo: int, hi: int, step: int = 1) -> int:
    return rng.randrange(lo, hi + 1, step)


# ---------------------------------------------------------------- модель задачи
@dataclass
class Field:
    id: str
    label: str
    unit: str = ""
    kind: str = "calc"                 # calc — рассчитать; design — выбрать самому
    answer: Callable[[Ctx], float] | None = None
    formula: str = ""                  # формула для разбора решения
    hint: str = ""                     # подсказка после первой ошибки
    tol: float = 0.02                  # допустимая относительная погрешность
    integer: bool = False              # ответ — целое число (точное совпадение)
    lo: Any = None                     # границы для design: число или функция ctx
    hi: Any = None
    note: str = ""                     # пояснение под полем

    def bounds(self, ctx):
        f = lambda b: b(ctx) if callable(b) else b
        return f(self.lo), f(self.hi)

    def to_json(self, ctx):
        lo, hi = self.bounds(ctx)
        return {"id": self.id, "label": render(self.label, ctx), "unit": self.unit,
                "kind": self.kind, "lo": lo, "hi": hi, "note": render(self.note, ctx),
                "integer": self.integer}


@dataclass
class Constraint:
    """Требование ТЗ, проверяемое после верного расчёта этапа."""
    label: str
    test: Callable[[Ctx], bool]
    fail: str                          # что сказать, если требование не выполнено


@dataclass
class Stage:
    title: str
    text: str
    fields: list[Field]
    constraints: list[Constraint] = field(default_factory=list)


@dataclass
class Problem:
    id: str
    title: str
    story: str                         # условие (шаблон с {параметрами})
    gen: Callable[[random.Random], Ctx]
    stages: list[Stage]
    given: list[tuple[str, str, str]] = field(default_factory=list)  # (подпись, ключ, единица)
    # только для большого проекта:
    build: Callable[[Ctx], dict] | None = None          # ctx -> параметры модели устройства
    criteria: list[tuple[str, Callable[[Ctx, dict], tuple[bool, str]]]] = field(default_factory=list)
    level: int = 1

    # -- генерация условия
    def context(self, seed: int) -> Ctx:
        cache = self.__dict__.setdefault("_cache", {})
        if seed not in cache:
            if len(cache) > 5000:
                cache.clear()
            cache[seed] = self.gen(random.Random(f"{self.id}:{seed}"))
        return dict(cache[seed])

    def public(self, seed: int) -> dict:
        ctx = self.context(seed)
        return {
            "id": self.id, "title": self.title, "seed": seed, "level": self.level,
            "story": render(self.story, ctx),
            "given": [{"label": g[0], "value": num(ctx[g[1]]) if isinstance(ctx[g[1]], (int, float)) else str(ctx[g[1]]),
                       "unit": g[2]} for g in self.given],
            "stages": [{"title": s.title, "text": render(s.text, ctx),
                        "fields": [f.to_json(ctx) for f in s.fields]} for s in self.stages],
            "project": self.build is not None,
        }

    # -- проверка
    def _fill(self, ctx: Ctx, values: dict, upto: int) -> tuple[Ctx, dict]:
        """Подставляет конструкторские решения ученика и точные значения расчётов."""
        errors = {}
        for si, st in enumerate(self.stages[:upto + 1]):
            for f in st.fields:
                if f.kind == "design":
                    v = parse_number(values.get(f.id))
                    lo, hi = f.bounds(ctx)
                    if v is None:
                        errors[f.id] = "Введите число"
                        ctx[f.id] = lo
                    elif (lo is not None and v < lo) or (hi is not None and v > hi):
                        errors[f.id] = f"Допустимо от {num(lo)} до {num(hi)} {f.unit}".strip()
                        ctx[f.id] = min(max(v, lo), hi)
                    else:
                        ctx[f.id] = v
                else:
                    ctx[f.id] = f.answer(ctx)
        return ctx, errors

    def check(self, seed: int, stage: int, values: dict) -> dict:
        ctx, errors = self._fill(self.context(seed), values, stage)
        st = self.stages[stage]
        items, all_ok = [], True
        for f in st.fields:
            if f.kind == "design":
                ok = f.id not in errors
                items.append({"id": f.id, "ok": ok, "msg": errors.get(f.id, "Принято")})
            else:
                exp = ctx[f.id]
                v = parse_number(values.get(f.id))
                if v is None:
                    ok, msg = False, "Введите число"
                elif f.integer:
                    ok = round(v) == round(exp) and abs(v - round(v)) < 1e-9
                    msg = "Верно" if ok else "Неверно"
                else:
                    ok = abs(v - exp) <= f.tol * max(abs(exp), 1e-12)
                    msg = "Верно" if ok else ("Неверно: проверьте единицы измерения" if exp and 0.0009 < abs(v / exp) and any(abs(v / exp - 10 ** k) < 0.05 * 10 ** k for k in (-6, -3, -2, -1, 1, 2, 3, 6)) else "Неверно")
                items.append({"id": f.id, "ok": ok, "msg": msg, "hint": None if ok else f.hint})
            all_ok &= items[-1]["ok"]
        res = {"stage": stage, "ok": all_ok, "items": items, "constraints": []}
        if all_ok:
            for c in st.constraints:
                good = bool(c.test(ctx))
                res["constraints"].append({"label": render(c.label, ctx), "ok": good,
                                           "msg": "" if good else render(c.fail, ctx)})
            res["passed"] = all(c["ok"] for c in res["constraints"])
        else:
            res["passed"] = False
        res["last"] = stage == len(self.stages) - 1
        return res

    def solution(self, seed: int, stage: int, values: dict) -> dict:
        ctx, _ = self._fill(self.context(seed), values, stage)
        out = []
        for f in self.stages[stage].fields:
            if f.kind == "calc":
                out.append({"id": f.id, "formula": f.formula,
                            "value": num(ctx[f.id], 0 if f.integer else None), "unit": f.unit})
        return {"stage": stage, "fields": out}

    def assemble(self, seed: int, values: dict, device) -> dict:
        """Сборка устройства из чисел ученика и прогон на модели."""
        ctx, errors = self._fill(self.context(seed), values, len(self.stages) - 1)
        for si in range(len(self.stages)):
            r = self.check(seed, si, values)
            if not r["passed"]:
                return {"ok": False, "message": f"Сначала завершите этап {si + 1}: «{self.stages[si].title}»."}
        params = self.build(ctx)
        run = device.run(params)
        crit = []
        for label, fn in self.criteria:
            ok, val = fn(ctx, run["result"])
            crit.append({"label": render(label, ctx), "ok": bool(ok), "value": val})
        return {"ok": True, "params": run["params"], "result": run["result"],
                "criteria": crit, "solved": all(c["ok"] for c in crit)}

    # -- для автотестов: поиск решения перебором конструкторских решений
    def find_design(self, seed: int, tries: int = 4000, rnd_seed: int = 0):
        rng = random.Random(rnd_seed)
        base = self.context(seed)
        designs = [f for s in self.stages for f in s.fields if f.kind == "design"]
        for _ in range(tries):
            vals = {}
            ctx = dict(base)
            for st in self.stages:
                for f in st.fields:
                    if f.kind == "design":
                        lo, hi = f.bounds(ctx)
                        v = rng.uniform(lo, hi)
                        v = round(v) if f.integer else round(v, 2)
                        v = min(max(v, lo), hi)
                        vals[f.id] = v
                        ctx[f.id] = v
                    else:
                        ctx[f.id] = f.answer(ctx)
                        vals[f.id] = ctx[f.id]
            if all(self.check(seed, i, vals)["passed"] for i in range(len(self.stages))):
                return vals
        return None


@dataclass
class Step:
    id: str
    title: str
    html: str                          # текст с вставками [[fig:имя]]
    task: Problem | None = None


@dataclass
class Lesson:
    key: str
    intro: str
    steps: list[Step]
    final_html: str                    # раздел «Всё вместе»
    project: Problem

    def problems(self):
        ps = {s.task.id: s.task for s in self.steps if s.task}
        ps[self.project.id] = self.project
        return ps

    def to_json(self):
        return {
            "key": self.key, "intro": self.intro,
            "steps": [{"id": s.id, "title": s.title, "html": s.html,
                       "task": {"id": s.task.id, "title": s.task.title} if s.task else None} for s in self.steps],
            "final_html": self.final_html,
            "project": {"id": self.project.id, "title": self.project.title, "level": self.project.level},
        }


# ---------------------------------------------------------------- удобные конструкторы
def calc(id, label, unit, answer, formula, hint="", tol=0.02, integer=False, note=""):
    return Field(id, label, unit, "calc", answer, formula, hint, tol, integer, note=note)


def design(id, label, unit, lo, hi, note="", integer=False):
    return Field(id, label, unit, "design", lo=lo, hi=hi, note=note, integer=integer)


def area_cm2(d_cm):
    return math.pi * d_cm ** 2 / 4
