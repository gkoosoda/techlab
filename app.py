"""ТехЛаб — веб-сервер образовательной платформы.

Запуск:  python app.py   затем откройте http://localhost:8000
"""
import os
import random
from flask import Flask, jsonify, request, send_from_directory, abort

from physics import DEVICES
from physics.lessons import LESSONS

ROOT = os.path.dirname(os.path.abspath(__file__))
FRONT = os.path.join(ROOT, "frontend")

app = Flask(__name__, static_folder=None)
app.json.ensure_ascii = False


@app.after_request
def cors(resp):
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
    resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    return resp


def device_or_404(key):
    d = DEVICES.get(key)
    if not d:
        abort(404, description="Устройство не найдено")
    return d


@app.get("/api/devices")
def list_devices():
    return jsonify([{
        "key": d.key, "title": d.title, "section": d.section, "short": d.short,
        "laws": d.laws, "tasks": [{"id": t.id, "title": t.title, "level": t.level} for t in d.tasks],
        "quiz": len(d.quiz),
    } for d in DEVICES.values()])


@app.get("/api/devices/<key>")
def device_meta(key):
    return jsonify(device_or_404(key).meta())


@app.route("/api/simulate/<key>", methods=["POST", "OPTIONS"])
def simulate(key):
    if request.method == "OPTIONS":
        return "", 204
    d = device_or_404(key)
    body = request.get_json(silent=True) or {}
    return jsonify(d.run(body.get("params"), body.get("task")))


@app.route("/api/quiz/<key>", methods=["POST", "OPTIONS"])
def quiz(key):
    if request.method == "OPTIONS":
        return "", 204
    d = device_or_404(key)
    body = request.get_json(silent=True) or {}
    return jsonify(d.grade_quiz(body.get("answers", [])))


# ---------------------------------------------------------------- уроки и расчётные задачи
def problem_or_404(key, pid):
    lesson = LESSONS.get(key)
    if not lesson:
        abort(404, description="Урок не найден")
    p = lesson.problems().get(pid)
    if not p:
        abort(404, description="Задача не найдена")
    return p


def body():
    return request.get_json(silent=True) or {}


@app.get("/api/lessons/<key>")
def lesson(key):
    lesson = LESSONS.get(key)
    if not lesson:
        abort(404)
    meta = device_or_404(key)
    data = lesson.to_json()
    data.update({"title": meta.title, "section": meta.section, "laws": meta.laws, "short": meta.short,
                 "quiz": [{"text": q.text, "options": q.options} for q in meta.quiz]})
    return jsonify(data)


@app.route("/api/problem/<key>/<pid>", methods=["POST", "OPTIONS"])
def problem(key, pid):
    """Новое условие. seed можно передать, чтобы восстановить своё условие."""
    if request.method == "OPTIONS":
        return "", 204
    p = problem_or_404(key, pid)
    seed = body().get("seed")
    if not isinstance(seed, int):
        seed = random.randint(1, 10 ** 9)
    return jsonify(p.public(seed))


@app.route("/api/problem/<key>/<pid>/check", methods=["POST", "OPTIONS"])
def problem_check(key, pid):
    if request.method == "OPTIONS":
        return "", 204
    p, b = problem_or_404(key, pid), body()
    stage = int(b.get("stage", 0))
    if not 0 <= stage < len(p.stages):
        abort(400)
    return jsonify(p.check(int(b.get("seed", 0)), stage, b.get("values") or {}))


@app.route("/api/problem/<key>/<pid>/solution", methods=["POST", "OPTIONS"])
def problem_solution(key, pid):
    if request.method == "OPTIONS":
        return "", 204
    p, b = problem_or_404(key, pid), body()
    stage = int(b.get("stage", 0))
    if not 0 <= stage < len(p.stages):
        abort(400)
    return jsonify(p.solution(int(b.get("seed", 0)), stage, b.get("values") or {}))


@app.route("/api/problem/<key>/<pid>/assemble", methods=["POST", "OPTIONS"])
def problem_assemble(key, pid):
    if request.method == "OPTIONS":
        return "", 204
    p, b = problem_or_404(key, pid), body()
    if p.build is None:
        abort(400)
    return jsonify(p.assemble(int(b.get("seed", 0)), b.get("values") or {}, device_or_404(key)))


@app.get("/")
def index():
    return send_from_directory(FRONT, "index.html")


@app.get("/<path:path>")
def static_files(path):
    return send_from_directory(FRONT, path)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    print(f"ТехЛаб запущен: http://localhost:{port}")
    app.run(host="0.0.0.0", port=port, debug=False)
