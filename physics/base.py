"""Базовые классы платформы «ТехЛаб».

Каждое устройство описывается одним объектом Device:
  * params   — входные параметры, которые меняет ученик (ползунки);
  * outputs  — расчётные величины, которые показываются на экране;
  * simulate — функция-модель: словарь параметров -> словарь результатов;
  * theory   — разделы теории (HTML-фрагменты);
  * tasks    — инженерные задания с автоматической проверкой;
  * quiz     — тест на понимание теории.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable

G = 9.81  # ускорение свободного падения, м/с²


@dataclass
class Param:
    key: str
    label: str
    unit: str
    min: float
    max: float
    step: float
    default: float
    hint: str = ""

    def clamp(self, value) -> float:
        try:
            v = float(value)
        except (TypeError, ValueError):
            v = self.default
        return min(self.max, max(self.min, v))

    def to_json(self):
        return self.__dict__.copy()


@dataclass
class Output:
    key: str
    label: str
    unit: str
    digits: int = 2

    def to_json(self):
        return self.__dict__.copy()


@dataclass
class Criterion:
    """Одно условие задания: label — текст, test(p, r) -> (bool, строка-значение)."""
    label: str
    test: Callable[[dict, dict], tuple[bool, str]]


@dataclass
class Task:
    id: str
    title: str
    story: str
    fixed: dict                      # параметры, которые задаёт условие
    criteria: list[Criterion]
    hint: str
    level: int = 1                   # сложность 1..3
    start: dict = field(default_factory=dict)  # стартовый (неудачный) проект ученика

    def evaluate(self, p: dict, r: dict) -> dict:
        items = []
        for c in self.criteria:
            ok, value = c.test(p, r)
            items.append({"label": c.label, "ok": bool(ok), "value": value})
        solved = all(i["ok"] for i in items)
        return {"solved": solved, "items": items,
                "hint": None if solved else self.hint}

    def to_json(self):
        return {"id": self.id, "title": self.title, "story": self.story,
                "fixed": self.fixed, "level": self.level, "start": self.start,
                "criteria": [c.label for c in self.criteria]}


@dataclass
class Question:
    text: str
    options: list[str]
    answer: int
    explain: str


@dataclass
class Device:
    key: str
    title: str
    section: str
    short: str
    laws: list[str]
    params: list[Param]
    outputs: list[Output]
    simulate: Callable[[dict], dict]
    theory: list[dict]
    tasks: list[Task]
    quiz: list[Question]
    parts: list[dict] = field(default_factory=list)  # детали устройства

    # --- служебные методы -------------------------------------------------
    def normalize(self, raw: dict | None, task: Task | None = None) -> dict:
        raw = raw or {}
        p = {pr.key: pr.clamp(raw.get(pr.key, pr.default)) for pr in self.params}
        if task:
            for k, v in task.fixed.items():
                p[k] = v
        return p

    def task(self, task_id: str | None) -> Task | None:
        for t in self.tasks:
            if t.id == task_id:
                return t
        return None

    def run(self, raw: dict | None, task_id: str | None = None) -> dict:
        task = self.task(task_id)
        p = self.normalize(raw, task)
        r = self.simulate(p)
        res = {"params": p, "result": r}
        if task:
            res["check"] = task.evaluate(p, r)
        return res

    def meta(self) -> dict:
        return {
            "key": self.key, "title": self.title, "section": self.section,
            "short": self.short, "laws": self.laws,
            "params": [p.to_json() for p in self.params],
            "outputs": [o.to_json() for o in self.outputs],
            "theory": self.theory, "parts": self.parts,
            "tasks": [t.to_json() for t in self.tasks],
            "quiz": [{"text": q.text, "options": q.options} for q in self.quiz],
        }

    def grade_quiz(self, answers: list) -> dict:
        details, score = [], 0
        for i, q in enumerate(self.quiz):
            a = answers[i] if i < len(answers) else None
            ok = a == q.answer
            score += ok
            details.append({"ok": ok, "answer": q.answer, "explain": q.explain})
        return {"score": score, "total": len(self.quiz), "details": details}


# --- помощники для критериев ---------------------------------------------
def le(key: str, limit: float, unit: str = "", digits: int = 1):
    return lambda p, r: (r[key] <= limit, f"{r[key]:.{digits}f} {unit} (норма ≤ {limit} {unit})")


def ge(key: str, limit: float, unit: str = "", digits: int = 1):
    return lambda p, r: (r[key] >= limit, f"{r[key]:.{digits}f} {unit} (норма ≥ {limit} {unit})")


def ple(key: str, limit: float, unit: str = "", digits: int = 1):
    """Ограничение на входной параметр."""
    return lambda p, r: (p[key] <= limit, f"{p[key]:.{digits}f} {unit} (норма ≤ {limit} {unit})")
