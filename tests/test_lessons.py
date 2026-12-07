"""Уроки: каждая задача шага решаема и не принимает неверный ответ,
каждый проект выполним и проходит испытание на модели."""
import pytest
from physics import DEVICES
from physics.lessons import LESSONS

SEEDS = range(1, 31)
STEP_PROBLEMS = [(k, s.task.id) for k, L in LESSONS.items() for s in L.steps]
PROJECTS = [(k, L.project.id) for k, L in LESSONS.items()]


def right_answers(P, seed):
    c = dict(P.context(seed))
    vals = {}
    for f in P.stages[0].fields:
        c[f.id] = f.answer(c)
        vals[f.id] = c[f.id]
    return vals


@pytest.mark.parametrize("key,pid", STEP_PROBLEMS)
def test_step_problem(key, pid):
    P = LESSONS[key].problems()[pid]
    for seed in SEEDS:
        vals = right_answers(P, seed)
        assert P.check(seed, 0, vals)["passed"], (pid, seed)
        # ответ с ошибкой 10% не принимается
        wrong = {k: v * 1.1 for k, v in vals.items()}
        assert not P.check(seed, 0, wrong)["ok"], (pid, seed)
        # ответ с запятой принимается так же
        comma = {k: str(round(v, 6)).replace(".", ",") for k, v in vals.items()}
        assert P.check(seed, 0, comma)["passed"], (pid, seed)


@pytest.mark.parametrize("key,pid", STEP_PROBLEMS + PROJECTS)
def test_conditions_differ(key, pid):
    """У разных учеников разные числа."""
    P = LESSONS[key].problems()[pid]
    stories = {P.public(s)["story"] for s in SEEDS}
    assert len(stories) >= 20


@pytest.mark.parametrize("key,pid", PROJECTS)
def test_project_feasible(key, pid):
    P = LESSONS[key].problems()[pid]
    for seed in range(1, 16):
        vals = P.find_design(seed, 8000)
        assert vals is not None, (pid, seed)
        res = P.assemble(seed, vals, DEVICES[key])
        assert res["ok"] and res["solved"], (pid, seed, res.get("criteria"))


@pytest.mark.parametrize("key,pid", PROJECTS)
def test_project_stages_in_order(key, pid):
    """Нельзя собрать устройство, не пройдя все этапы."""
    P = LESSONS[key].problems()[pid]
    res = P.assemble(1, {}, DEVICES[key])
    assert not res["ok"]


def test_public_has_no_answers():
    """В ответе сервера с условием нет правильных ответов."""
    import json
    for L in LESSONS.values():
        for pid, P in L.problems().items():
            pub = json.dumps(P.public(7), ensure_ascii=False)
            assert "answer" not in pub and "formula" not in pub
