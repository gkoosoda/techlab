/* ТехЛаб — клиентская часть.
 * Вся физика и проверка ответов — на сервере (Python, папка physics/).
 * Клиент не знает правильных ответов: он только отправляет числа ученика и показывает вердикт. */
(function () {
  "use strict";
  const rawBase = window.__API_BASE__ || "";
  const API = rawBase.startsWith("__PORT_") ? "" : rawBase.replace(/\/$/, "");
  const app = document.getElementById("app");
  let refreshNav = null;

  // ---------- хранилище (работает и без localStorage) ----------
  const mem = {};
  const store = {
    get(k, d) { try { const v = localStorage.getItem("techlab:" + k); return v ? JSON.parse(v) : d; } catch (e) { return k in mem ? JSON.parse(mem[k]) : d; } },
    set(k, v) { try { localStorage.setItem("techlab:" + k, JSON.stringify(v)); } catch (e) { mem[k] = JSON.stringify(v); } },
    del(k) { try { localStorage.removeItem("techlab:" + k); } catch (e) { delete mem[k]; } },
  };
  const progress = () => store.get("progress", {});
  function markQuiz(key, score, total) { const p = progress(); p[key] = p[key] || {}; const old = p[key].quiz; if (!old || score >= old.score) p[key].quiz = { score, total }; store.set("progress", p); }
  // состояние задачи: seed, values, passed (число пройденных этапов), att, rev, solved, score, max
  const pstate = (pid) => store.get("prob:" + pid, null);
  const psave = (pid, st) => store.set("prob:" + pid, st);

  // ---------- сеть ----------
  async function api(path, body) {
    const res = await fetch(API + path, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" } : { credentials: "same-origin" });
    if (!res.ok) throw new Error("Сервер ответил " + res.status);
    return res.json();
  }
  let devicesCache = null;
  const metaCache = {}, lessonCache = {};
  const getDevices = async () => devicesCache || (devicesCache = await api("/api/devices"));
  const getMeta = async (k) => metaCache[k] || (metaCache[k] = await api("/api/devices/" + k));
  const getLesson = async (k) => lessonCache[k] || (lessonCache[k] = await api("/api/lessons/" + k));

  // ---------- анимация: полные модели (DRAW) и схемы уроков (FIG) ----------
  const scenes = new Set();
  let speed = 1, paused = false, last = performance.now(), simT = 0;
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { e.target.__vis = e.isIntersecting; }), { rootMargin: "120px" }) : null;
  function watch(c) { c.__vis = true; if (io) io.observe(c); }
  function addScene(canvas, key, data) { const sc = { canvas, key, data, state: {} }; watch(canvas); scenes.add(sc); return sc; }
  function addFig(canvas, def, vals) { const sc = { canvas, fig: def, vals, state: {} }; watch(canvas); scenes.add(sc); return sc; }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused) simT += dt * speed;
    for (const sc of scenes) {
      const c = sc.canvas;
      if (!c.isConnected) { scenes.delete(sc); if (io) io.unobserve(c); continue; }
      if (!c.__vis) continue;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = c.clientWidth, H = c.clientHeight;
      if (!W || !H) continue;
      if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      const ctx = c.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      try {
        if (sc.fig) {
          ctx.clearRect(0, 0, W, H);
          sc.t = (sc.t || 0) + dt;
          sc.fig.draw(ctx, W, H, sc.t, sc.vals, sc.state, dt);
        } else {
          const d = window.DRAW && window.DRAW[sc.key];
          if (!d || !sc.data.r) continue;
          d.draw(ctx, W, H, simT, sc.data.p, sc.data.r, sc.state, paused ? 0 : dt * speed);
        }
      } catch (e) { console.error(e); sc.canvas.__vis = false; }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- утилиты ----------
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (v, d) => {
    if (typeof v === "boolean") return v ? "да" : "нет";
    if (typeof v !== "number" || !isFinite(v)) return "—";
    if (d === 0) return Math.round(v).toLocaleString("ru-RU");
    return v.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  const decimals = (step) => { const s = String(step); return s.includes(".") ? s.split(".")[1].length : 0; };
  const levelName = (l) => ["", "Базовый", "Средний", "Сложный"][l] || "";
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; };
  function setActiveNav() {
    const h = location.hash || "#/";
    document.querySelectorAll(".topnav a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === h || (a.getAttribute("href") === "#/" && h.startsWith("#/d/"))));
  }
  function errorBox(e) {
    return `<div class="err">Не удалось связаться с сервером расчётов. Запустите <code>python app.py</code> и откройте сайт по адресу http://localhost:8000.<br><small>${esc(e.message)}</small></div>`;
  }

  // сводка по устройству для карточек и прогресса
  function deviceStatus(L) {
    const steps = L.steps.map((s) => { const st = pstate(s.task.id); return !!(st && st.solved); });
    const pr = pstate(L.project.id);
    const q = (progress()[L.key] || {}).quiz;
    return { steps, nSteps: steps.filter(Boolean).length, project: pr && pr.solved ? pr : null, quiz: q };
  }

  // ---------- интерактивные схемы ----------
  function figHTML(html) {
    return html.replace(/\[\[fig:([a-z_.]+)\]\]/g, (_, n) => `<figure class="fig" data-fig="${n}"></figure>`);
  }
  function mountFigs(root, key) {
    root.querySelectorAll("figure[data-fig]").forEach((el) => {
      const def = window.FIG && window.FIG[el.dataset.fig];
      if (!def) { el.remove(); return; }
      if (def.full) {
        el.classList.add("fig-full");
        el.innerHTML = `<div class="fig-canvas"><canvas style="aspect-ratio:8/5" aria-label="Модель устройства целиком"></canvas></div><figcaption>${esc(def.caption || "")}</figcaption>`;
        const data = { p: null, r: null };
        addScene(el.querySelector("canvas"), def.full, data);
        api("/api/simulate/" + def.full, { params: def.params || {} }).then((res) => { data.p = res.params; data.r = res.result; }).catch(() => {});
        return;
      }
      const vals = {};
      (def.controls || []).forEach((c) => (vals[c.k] = c.value));
      el.innerHTML = `<div class="fig-canvas"><canvas style="aspect-ratio:${def.w}/${def.h}" aria-label="${esc(def.caption || "Интерактивная схема")}"></canvas></div>
        ${def.controls && def.controls.length ? `<div class="fig-ctrls">${def.controls.map((c) => `
          <label class="fc"><span class="fl">${esc(c.label)}</span><output id="o_${el.dataset.fig}_${c.k}">${fmt(c.value, decimals(c.step))}${c.unit ? " " + esc(c.unit) : ""}</output>
          <input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.value}" data-k="${c.k}"></label>`).join("")}</div>` : ""}
        <figcaption>${esc(def.caption || "")}</figcaption>`;
      el.querySelectorAll("input[type=range]").forEach((r) => {
        const c = def.controls.find((x) => x.k === r.dataset.k), out = el.querySelector(`#o_${CSS.escape(el.dataset.fig)}_${c.k}`);
        r.addEventListener("input", () => { vals[c.k] = +r.value; out.textContent = fmt(+r.value, decimals(c.step)) + (c.unit ? " " + c.unit : ""); });
      });
      addFig(el.querySelector("canvas"), def, vals);
    });
  }

  // ---------- главная ----------
  async function renderHome() {
    app.innerHTML = `
    <section class="hero">
      <div>
        <div class="eyebrow">Механика · МКТ · инженерия</div>
        <h1>Разбери машину по шагам. Посчитай. Спроектируй свою.</h1>
        <p class="lead">Каждое устройство — интерактивный урок: от одного физического закона к целому механизму. На каждом шаге — живая схема и задача с вашими личными числами. В конце — инженерный проект: вы сами выбираете размеры, подтверждаете каждое решение расчётом, а модель собирает устройство из ваших чисел и испытывает его.</p>
      </div>
      <ol class="hero-steps">
        <li><b>01</b><div><strong>Шаг за шагом.</strong> Один закон — одна схема, которую можно покрутить.</div></li>
        <li><b>02</b><div><strong>Задача на каждом шаге.</strong> Числа случайные у каждого ученика — подобрать ответ не выйдет, только посчитать.</div></li>
        <li><b>03</b><div><strong>Всё вместе.</strong> Механизм целиком, где работают все законы сразу.</div></li>
        <li><b>04</b><div><strong>Проект.</strong> Техническое задание, расчёт по этапам и испытание вашей конструкции.</div></li>
      </ol>
    </section>
    <div id="cats"><div class="loading">Загрузка устройств…</div></div>`;
    let list, lessons;
    try { list = await getDevices(); lessons = await Promise.all(list.map((d) => getLesson(d.key))); }
    catch (e) { document.getElementById("cats").innerHTML = errorBox(e); return; }
    const sections = {};
    list.forEach((d, i) => (sections[d.section] = sections[d.section] || []).push([d, lessons[i]]));
    document.getElementById("cats").innerHTML = Object.entries(sections).map(([sec, ds]) => `
      <div class="section-title"><h2>${esc(sec)}</h2><span>${ds.length} ${plural(ds.length, "устройство", "устройства", "устройств")}</span></div>
      <div class="grid">${ds.map(([d, L]) => {
        const s = deviceStatus(L);
        return `<a class="card" href="#/d/${d.key}">
          <canvas data-key="${d.key}" aria-hidden="true"></canvas>
          <div class="body"><h3>${esc(d.title)}</h3><p class="muted" style="margin:0;font-size:14px">${esc(d.short)}</p>
          <div class="chips">${d.laws.slice(0, 3).map((l) => `<span class="chip">${esc(l)}</span>`).join("")}</div>
          <div class="steps-bar" aria-label="Шаги урока">${s.steps.map((ok) => `<i class="${ok ? "ok" : ""}"></i>`).join("")}<i class="pj ${s.project ? "ok" : ""}"></i></div>
          <div class="meta"><span>${L.steps.length} шага · проект · тест</span><span class="${s.project ? "badge-done" : ""}">${s.project ? "проект сдан" : s.nSteps + "/" + L.steps.length + " шагов"}</span></div></div></a>`;
      }).join("")}</div>`).join("");
    document.querySelectorAll("canvas[data-key]").forEach(async (c) => {
      const key = c.dataset.key, data = { p: null, r: null };
      addScene(c, key, data);
      try { const res = await api("/api/simulate/" + key, { params: {} }); data.p = res.params; data.r = res.result; } catch (e) { }
    });
  }

  // ---------- страница устройства ----------
  async function renderDevice(key, tab) {
    app.innerHTML = `<div class="loading">Загрузка…</div>`;
    let L;
    try { L = await getLesson(key); } catch (e) { app.innerHTML = errorBox(e); return; }
    tab = tab || "lesson";
    const draw = () => {
      const s = deviceStatus(L), open = !!s.project;
      return [["lesson", `Урок <small>${s.nSteps}/${L.steps.length}</small>`], ["project", `Проект ${s.project ? "<small>✓</small>" : ""}`], ["quiz", "Тест"], ["lab", `${open ? "" : "<span class=\"lk\" aria-label=\"закрыто\"></span>"}Свободный стенд`]]
        .map(([id, n]) => `<button class="tab ${id === "lab" && !open ? "locked" : ""}" role="tab" data-tab="${id}" aria-selected="${id === tab}">${n}</button>`).join("");
    };
    app.innerHTML = `
      <div class="dev-head">
        <div><div class="eyebrow">${esc(L.section)}</div><h1>${esc(L.title)}</h1><p class="muted" style="margin:0">${esc(L.short)}</p></div>
        <div class="chips">${L.laws.map((l) => `<span class="chip">${esc(l)}</span>`).join("")}</div>
      </div>
      <div class="tabs" role="tablist" id="tabs">${draw()}</div>
      <div id="tabbody"></div>`;
    const tabs = document.getElementById("tabs");
    const bind = () => tabs.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => { location.hash = `#/d/${key}/${b.dataset.tab}`; }));
    bind();
    refreshNav = () => { tabs.innerHTML = draw(); bind(); };
    const body = document.getElementById("tabbody");
    if (tab === "lesson") renderLesson(body, L);
    else if (tab === "project") renderProject(body, L);
    else if (tab === "quiz") renderQuiz(body, L);
    else if (tab === "lab") {
      if (!deviceStatus(L).project) {
        body.innerHTML = `<div class="locked-box"><h2>Стенд откроется после проекта</h2>
          <p>На свободном стенде можно двигать все параметры и сразу видеть результат. Если открыть его раньше, задачи проекта легко «решить» подбором, а не расчётом. Поэтому сначала спроектируйте устройство сами.</p>
          <a class="btn" href="#/d/${key}/project">К проекту →</a></div>`;
      } else {
        try { renderLab(body, await getMeta(key)); } catch (e) { body.innerHTML = errorBox(e); }
      }
    }
  }

  // ---------- урок ----------
  function renderLesson(body, L) {
    const st = deviceStatus(L);
    body.innerHTML = `<div class="lesson">
      <nav class="stepnav" aria-label="Шаги урока">
        ${L.steps.map((s, i) => `<a href="#" data-to="step-${s.id}" class="${st.steps[i] ? "done" : ""}"><b>${i + 1}</b><span>${esc(s.title)}</span></a>`).join("")}
        <a href="#" data-to="step-final"><b>∑</b><span>Всё вместе</span></a>
        <a href="#/d/${L.key}/project" class="${st.project ? "done" : ""}"><b>★</b><span>Проект</span></a>
      </nav>
      <article class="article">
        <p class="lead">${L.intro}</p>
        ${L.steps.map((s, i) => `
          <section class="step" id="step-${s.id}">
            <div class="step-no">Шаг ${i + 1} из ${L.steps.length}</div>
            <h2>${esc(s.title)}</h2>
            ${figHTML(s.html)}
            <div class="task" data-pid="${s.task.id}"></div>
          </section>`).join("")}
        <section class="step" id="step-final">
          <div class="step-no">Финал</div>
          <h2>Всё вместе</h2>
          ${figHTML(L.final_html)}
          <div class="cta"><div><b>${esc(L.project.title)}</b><span class="muted">Большая задача: конструкторские решения + расчёт по этапам + испытание модели.</span></div><a class="btn" href="#/d/${L.key}/project">Перейти к проекту →</a></div>
        </section>
      </article></div>`;
    body.querySelectorAll(".stepnav a[data-to]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); document.getElementById(a.dataset.to).scrollIntoView({ behavior: "smooth" }); }));
    mountFigs(body, L.key);
    body.querySelectorAll(".task[data-pid]").forEach((el) => mountProblem(el, L, el.dataset.pid, false));
  }

  function renderProject(body, L) {
    body.innerHTML = `<div class="project-wrap">
      <p class="muted">Проект собирает всё, что было в уроке. Конструкторские решения (поля с пометкой «ваш выбор») вы принимаете сами, а расчётные поля подтверждают, что решение работает. Этапы открываются по очереди. В конце модель соберёт устройство из ваших чисел и проверит его на соответствие техническому заданию.</p>
      <div class="task project" data-pid="${L.project.id}"></div></div>`;
    mountProblem(body.querySelector(".task"), L, L.project.id, true);
  }

  // ---------- виджет расчётной задачи ----------
  async function mountProblem(el, L, pid, isProject) {
    el.innerHTML = `<div class="loading" style="padding:16px 0">Загрузка задачи…</div>`;
    let st = pstate(pid);
    let P;
    try {
      P = await api(`/api/problem/${L.key}/${pid}`, st && st.seed ? { seed: st.seed } : {});
    } catch (e) { el.innerHTML = errorBox(e); return; }
    if (!st || st.seed !== P.seed) {
      st = { seed: P.seed, values: {}, passed: 0, att: {}, rev: {}, ok: {}, solved: false, score: 0 };
      psave(pid, st);
    }
    const calcIds = P.stages.flatMap((s) => s.fields.filter((f) => f.kind === "calc").map((f) => f.id));
    const maxScore = calcIds.length * 3;
    const save = () => psave(pid, st);
    const scoreNow = () => calcIds.reduce((a, id) => a + (st.rev[id] ? 0 : st.ok[id] ? Math.max(1, 3 - (st.att[id] || 0)) : 0), 0);

    function fieldHTML(f, si) {
      const v = st.values[f.id] != null ? st.values[f.id] : "";
      const range = f.kind === "design" && (f.lo != null || f.hi != null) ? `${f.lo != null ? fmt(f.lo, 2).replace(/,?0+$/, "") : "…"} – ${f.hi != null ? fmt(f.hi, 2).replace(/,?0+$/, "") : "…"}` : "";
      return `<div class="field ${f.kind}" data-f="${f.id}">
        <label for="f_${pid}_${f.id}">${esc(f.label)}${f.kind === "design" ? ` <span class="tag">ваш выбор</span>` : ""}</label>
        <div class="inp"><input id="f_${pid}_${f.id}" inputmode="decimal" autocomplete="off" value="${esc(v)}" data-si="${si}" placeholder="${f.kind === "design" ? esc(range) : "ответ"}"><span class="u">${esc(f.unit)}</span></div>
        ${f.kind === "design" && (range || f.note) ? `<div class="note">${range ? "Допустимо: " + esc(range) + (f.unit ? " " + esc(f.unit) : "") + ". " : ""}${esc(f.note || "")}</div>` : ""}
        <div class="msg" aria-live="polite"></div></div>`;
    }

    function render() {
      const solvedNote = st.solved ? `<div class="solved">${isProject ? "Проект сдан" : "Задача решена"}: ${st.score} из ${st.max || maxScore} баллов.</div>` : "";
      el.innerHTML = `
        <div class="task-head"><span class="lvl">${isProject ? "Проект" : "Задача"} · ${levelName(P.level)}</span><h3>${esc(P.title)}</h3></div>
        <p class="story">${esc(P.story)}</p>
        ${P.given && P.given.length ? `<table class="given"><caption>Дано</caption><tbody>${P.given.map((g) => `<tr><th>${esc(g.label)}</th><td>${esc(g.value)}${g.unit ? " " + esc(g.unit) : ""}</td></tr>`).join("")}</tbody></table>` : ""}
        <div class="stages">${P.stages.map((s, si) => {
          const locked = si > st.passed, done = si < st.passed;
          return `<div class="stg ${locked ? "locked" : ""} ${done ? "done" : ""}" data-si="${si}">
            ${P.stages.length > 1 ? `<div class="stg-h"><b>Этап ${si + 1}.</b> ${esc(s.title)}${done ? ' <span class="badge-done">✓</span>' : ""}${locked ? ' <span class="muted">· откроется после этапа ' + si + "</span>" : ""}</div>` : ""}
            ${s.text ? `<p class="stg-t">${esc(s.text)}</p>` : ""}
            <div class="fields">${s.fields.map((f) => fieldHTML(f, si)).join("")}</div>
            <ul class="crit cons" hidden></ul>
            <div class="sol" hidden></div>
            <div class="stg-act"><button class="btn chk" type="button" ${locked ? "disabled" : ""} ${done ? "hidden" : ""}>Проверить</button><button class="btn ghost reveal" type="button" hidden>Показать решение</button><span class="stg-res"></span></div>
          </div>`;
        }).join("")}</div>
        <div class="asm"></div>
        ${solvedNote}
        <div class="task-foot"><span class="muted">Баллы: ${scoreNow()} / ${maxScore}. Ответ принимается с точностью около 2%. Десятичный разделитель — запятая или точка.</span>
          <button class="btn ghost newc" type="button">Новое условие</button></div>`;
      el.querySelectorAll(".stg").forEach((box) => wireStage(box, +box.dataset.si));
      el.querySelector(".newc").addEventListener("click", async () => {
        if (st.passed && !confirm("Начать заново с новыми числами? Текущий прогресс по этой задаче сбросится.")) return;
        store.del("prob:" + pid);
        await mountProblem(el, L, pid, isProject);
        refreshNav && refreshNav();
      });
      if (isProject && st.passed >= P.stages.length) showAssemble();
    }

    function wireStage(box, si) {
      const S = P.stages[si];
      box.querySelectorAll("input").forEach((inp) => {
        const fid = inp.closest(".field").dataset.f, f = S.fields.find((x) => x.id === fid);
        inp.addEventListener("input", () => {
          st.values[fid] = inp.value.trim();
          inp.closest(".field").classList.remove("good", "bad");
          if (si < st.passed) {
            // изменили уже принятый этап — следующие этапы нужно пересчитать
            const later = P.stages.slice(si).flatMap((s) => s.fields.map((x) => x.id));
            later.forEach((id) => delete st.ok[id]);
            st.passed = si; st.solved = false;
            save(); render();
            const again = el.querySelector(`#f_${CSS.escape(pid)}_${CSS.escape(fid)}`);
            if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
            return;
          }
          if (f.kind === "calc") delete st.ok[fid];
          save();
        });
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") box.querySelector(".chk").click(); });
      });
      const btn = box.querySelector(".chk"), rv = box.querySelector(".reveal");
      const markOk = () => S.fields.forEach((f) => { if (st.ok[f.id]) box.querySelector(`[data-f="${f.id}"]`).classList.add("good"); });
      markOk();
      const needReveal = () => S.fields.some((f) => f.kind === "calc" && !st.ok[f.id] && (st.att[f.id] || 0) >= 3);
      rv.hidden = !needReveal() || si !== st.passed;
      btn.addEventListener("click", () => check(box, si));
      rv.addEventListener("click", () => reveal(box, si));
    }

    async function check(box, si, silent) {
      const S = P.stages[si], res = box.querySelector(".stg-res");
      res.textContent = "Проверяю…";
      let r;
      try { r = await api(`/api/problem/${L.key}/${pid}/check`, { seed: st.seed, stage: si, values: st.values }); }
      catch (e) { res.innerHTML = errorBox(e); return; }
      r.items.forEach((it) => {
        const fb = box.querySelector(`[data-f="${it.id}"]`), f = S.fields.find((x) => x.id === it.id);
        if (!fb) return;
        const raw = (st.values[it.id] || "").trim();
        fb.classList.toggle("good", it.ok); fb.classList.toggle("bad", !it.ok && raw !== "");
        if (it.ok) st.ok[it.id] = true; else delete st.ok[it.id];
        if (f.kind === "calc" && !it.ok && raw !== "" && !silent) st.att[it.id] = (st.att[it.id] || 0) + 1;
        const n = st.att[it.id] || 0;
        let m = it.ok ? (f.kind === "calc" ? (st.rev[it.id] ? "Верно (решение было показано)" : "Верно") : "Принято") : raw === "" ? "Заполните поле" : esc(it.msg);
        if (!it.ok && f.kind === "calc" && raw !== "") m += `. Попытка ${n}.` + (it.hint && n >= 1 ? ` <span class="hint-i">Подсказка: ${esc(it.hint)}</span>` : "");
        fb.querySelector(".msg").innerHTML = m;
      });
      const cons = box.querySelector(".cons");
      if (r.constraints && r.constraints.length) {
        cons.hidden = false;
        cons.innerHTML = r.constraints.map((c) => `<li class="${c.ok ? "ok" : ""}"><span class="ic">${c.ok ? "✓" : "✕"}</span><span>${esc(c.label)}${!c.ok && c.msg ? `<span class="val">${esc(c.msg)}</span>` : ""}</span></li>`).join("");
      } else cons.hidden = true;
      const allFields = r.items.every((i) => i.ok);
      if (r.passed) {
        st.passed = Math.max(st.passed, si + 1);
        res.innerHTML = `<span class="badge-done">Этап принят</span>`;
        if (st.passed >= P.stages.length && !isProject) finish();
        save();
        setTimeout(() => { render(); const nx = el.querySelector(`.stg[data-si="${si + 1}"]`); if (nx) nx.scrollIntoView({ behavior: "smooth", block: "center" }); }, 500);
        return;
      }
      res.innerHTML = allFields ? `<span class="bad-t">Расчёт верный, но требования ТЗ не выполнены — измените конструкторское решение.</span>` : `<span class="bad-t">Есть ошибки</span>`;
      box.querySelector(".reveal").hidden = !S.fields.some((f) => f.kind === "calc" && !st.ok[f.id] && (st.att[f.id] || 0) >= 3);
      save();
    }

    async function reveal(box, si) {
      const S = P.stages[si];
      const missing = S.fields.filter((f) => f.kind === "design" && !(st.values[f.id] || "").trim());
      if (missing.length) { box.querySelector(".stg-res").innerHTML = `<span class="bad-t">Сначала заполните поля «ваш выбор» — решение зависит от них.</span>`; return; }
      let r;
      try { r = await api(`/api/problem/${L.key}/${pid}/solution`, { seed: st.seed, stage: si, values: st.values }); }
      catch (e) { box.querySelector(".stg-res").innerHTML = errorBox(e); return; }
      const sol = box.querySelector(".sol");
      sol.hidden = false;
      sol.innerHTML = `<b>Решение</b>` + r.fields.filter((f) => !st.ok[f.id]).map((f) => `<div class="formula">${esc(f.formula)} = ${esc(f.value)} ${esc(f.unit)}</div>`).join("") + `<p class="muted" style="margin:6px 0 0">За показанные поля баллы не начисляются. Разберите формулу и впишите ответ.</p>`;
      r.fields.forEach((f) => { if (!st.ok[f.id]) st.rev[f.id] = true; });
      box.querySelector(".reveal").hidden = true;
      save();
    }

    function finish() {
      st.solved = true; st.score = scoreNow(); st.max = maxScore;
      save();
      refreshNav && refreshNav();
      document.querySelectorAll(`.stepnav a[data-to="step-${(L.steps.find((s) => s.task.id === pid) || {}).id}"]`).forEach((a) => a.classList.add("done"));
    }

    function showAssemble() {
      const box = el.querySelector(".asm");
      box.innerHTML = `<div class="asm-box"><h3>Все этапы рассчитаны</h3><p class="muted">Модель соберёт устройство из ваших чисел и проверит его по техническому заданию.</p>
        <button class="btn" type="button" id="asm_${pid}">Собрать и испытать</button><div class="asm-out"></div></div>`;
      const go = async () => {
        const out = box.querySelector(".asm-out");
        out.innerHTML = `<div class="loading" style="padding:10px 0">Сборка…</div>`;
        let r;
        try { r = await api(`/api/problem/${L.key}/${pid}/assemble`, { seed: st.seed, values: st.values }); }
        catch (e) { out.innerHTML = errorBox(e); return; }
        if (!r.ok) { out.innerHTML = `<div class="err">${esc(r.message)}</div>`; return; }
        out.innerHTML = `<div class="stage" style="margin-top:14px"><canvas aria-label="Испытание вашей конструкции"></canvas></div>
          <ul class="crit">${r.criteria.map((c) => `<li class="${c.ok ? "ok" : ""}"><span class="ic">${c.ok ? "✓" : "✕"}</span><span>${esc(c.label)}<span class="val">получилось: ${esc(c.value)}</span></span></li>`).join("")}</ul>
          ${r.solved ? `<div class="solved">Испытание пройдено. Проект сдан на ${scoreNow()} из ${maxScore} баллов. Свободный стенд открыт.</div>` : `<div class="hint">Модель не прошла испытание. Вернитесь к конструкторским решениям и измените их.</div>`}`;
        addScene(out.querySelector("canvas"), L.key, { p: r.params, r: r.result });
        if (r.solved && !st.solved) finish();
      };
      box.querySelector("button").addEventListener("click", go);
      if (st.solved) go();
    }

    render();
  }

  function renderQuiz(body, meta) {
    body.innerHTML = `<form class="quiz" id="quizf">${meta.quiz.map((q, i) => `
      <div class="q"><fieldset><legend>${i + 1}. ${esc(q.text)}</legend>
      ${q.options.map((o, j) => `<label data-q="${i}" data-o="${j}"><input type="radio" name="q${i}" value="${j}"> <span>${esc(o)}</span></label>`).join("")}
      <div class="exp" hidden></div></fieldset></div>`).join("")}
      <div style="display:flex;gap:16px;align-items:center"><button class="btn" type="submit">Проверить</button><span id="qres"></span></div></form>`;
    const f = document.getElementById("quizf");
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const answers = meta.quiz.map((_, i) => { const c = f.querySelector(`input[name=q${i}]:checked`); return c ? +c.value : null; });
      try {
        const res = await api("/api/quiz/" + meta.key, { answers });
        res.details.forEach((d, i) => {
          f.querySelectorAll(`label[data-q="${i}"]`).forEach((l) => { l.classList.remove("right", "wrong"); const o = +l.dataset.o; if (o === d.answer) l.classList.add("right"); else if (o === answers[i]) l.classList.add("wrong"); });
          const ex = f.querySelectorAll(".exp")[i]; ex.hidden = false; ex.textContent = (d.ok ? "Верно. " : "Неверно. ") + d.explain;
        });
        document.getElementById("qres").innerHTML = `<span class="score">${res.score}/${res.total}</span>`;
        markQuiz(meta.key, res.score, res.total); refreshNav && refreshNav();
      } catch (err) { document.getElementById("qres").innerHTML = errorBox(err); }
    });
  }

  function renderLab(body, meta, taskId) {
    const task = meta.tasks.find((t) => t.id === taskId) || null;
    const values = {};
    meta.params.forEach((p) => (values[p.key] = p.default));
    if (task) { Object.assign(values, task.start || {}, task.fixed); }
    const D = window.DRAW[meta.key] || {};
    body.innerHTML = `<div class="lab">
      <div>
        <div class="stage"><canvas id="labcanvas" aria-label="Модель устройства"></canvas>
          <div class="stage-bar"><button type="button" id="pause">Пауза</button>
            <label>Скорость <select id="spd"><option value="0.25">×0.25</option><option value="0.5">×0.5</option><option value="1" selected>×1</option><option value="2">×2</option></select></label>
            ${D.controls ? D.controls() : ""}<span style="margin-left:auto;opacity:.7">${esc(D.caption || "")}</span></div></div>
        <div class="outputs" id="outs"></div>
      </div>
      <div>
        <div class="panel">
          <h3>Свободный стенд</h3>
          <p class="story" style="margin:0">Проект решён, поэтому стенд открыт. Меняйте любые параметры, ищите предельные режимы и сравнивайте их со своим проектом.</p>
        </div>
        <div class="panel"><h3>Параметры <button type="button" class="btn ghost" id="reset" style="padding:4px 10px;font-size:13px">Сброс</button></h3><div id="ctrls"></div></div>
      </div></div>`;
    const ctrls = document.getElementById("ctrls");
    ctrls.innerHTML = meta.params.map((p) => {
      const locked = task && p.key in task.fixed;
      return `<div class="ctrl ${locked ? "locked" : ""}" title="${esc(p.hint || "")}">
        <label for="r_${p.key}">${esc(p.label)}</label>
        <div class="num"><input type="number" id="n_${p.key}" min="${p.min}" max="${p.max}" step="${p.step}" value="${values[p.key]}" ${locked ? "disabled" : ""} aria-label="${esc(p.label)}"><span>${esc(p.unit)}</span></div>
        <input type="range" id="r_${p.key}" min="${p.min}" max="${p.max}" step="${p.step}" value="${values[p.key]}" ${locked ? "disabled" : ""}></div>`;
    }).join("");
    const data = { p: null, r: null };
    addScene(document.getElementById("labcanvas"), meta.key, data);
    let seq = 0, timer = null;
    async function run() {
      const my = ++seq;
      try {
        const res = await api("/api/simulate/" + meta.key, { params: values, task: task ? task.id : null });
        if (my !== seq) return;
        data.p = res.params; data.r = res.result;
        renderOutputs(meta, res.result);
      } catch (e) { document.getElementById("outs").innerHTML = errorBox(e); }
    }
    const schedule = () => { clearTimeout(timer); timer = setTimeout(run, 40); };
    meta.params.forEach((p) => {
      const r = document.getElementById("r_" + p.key), n = document.getElementById("n_" + p.key);
      const dec = decimals(p.step);
      r.addEventListener("input", () => { values[p.key] = +r.value; n.value = (+r.value).toFixed(dec); schedule(); });
      n.addEventListener("change", () => { let v = Math.min(p.max, Math.max(p.min, +n.value || p.min)); values[p.key] = v; n.value = v; r.value = v; schedule(); });
    });
    document.getElementById("reset").addEventListener("click", () => {
      meta.params.forEach((p) => { if (task && p.key in task.fixed) return; const v = task && task.start && p.key in task.start ? task.start[p.key] : p.default; values[p.key] = v; document.getElementById("r_" + p.key).value = v; document.getElementById("n_" + p.key).value = v; });
      schedule();
    });
    const pb = document.getElementById("pause");
    pb.textContent = paused ? "Пуск" : "Пауза";
    pb.addEventListener("click", () => { paused = !paused; pb.textContent = paused ? "Пуск" : "Пауза"; });
    const spd = document.getElementById("spd"); spd.value = String(speed);
    spd.addEventListener("change", () => (speed = +spd.value));
    if (D.bind) D.bind(body, data);
    run();
  }

  function renderOutputs(meta, r) {
    document.getElementById("outs").innerHTML = meta.outputs.map((o) => {
      let v = r[o.key], unit = o.unit;
      if (unit === "" && typeof v === "number" && v <= 1 && /КПД/.test(o.label)) { v = v * 100; unit = "%"; return `<div class="out"><div class="l">${esc(o.label)}</div><div class="v">${fmt(v, 1)}<small>${unit}</small></div></div>`; }
      return `<div class="out"><div class="l">${esc(o.label)}</div><div class="v">${fmt(v, o.digits)}<small>${esc(unit)}</small></div></div>`;
    }).join("");
  }

  // ---------- прогресс ----------
  async function renderProgress() {
    let list, lessons;
    try { list = await getDevices(); lessons = await Promise.all(list.map((d) => getLesson(d.key))); } catch (e) { app.innerHTML = errorBox(e); return; }
    let steps = 0, stepsTot = 0, pts = 0, ptsTot = 0, pj = 0;
    const rows = lessons.map((L) => {
      const s = deviceStatus(L);
      steps += s.nSteps; stepsTot += L.steps.length;
      const stepPts = L.steps.reduce((a, x) => { const st = pstate(x.task.id); return a + (st && st.solved ? st.score : 0); }, 0);
      const stepMax = L.steps.reduce((a, x) => { const st = pstate(x.task.id); return a + (st && st.max ? st.max : 0); }, 0);
      pts += stepPts + (s.project ? s.project.score : 0); ptsTot += stepMax + (s.project ? s.project.max : 0);
      if (s.project) pj++;
      return `<tr><td><a href="#/d/${L.key}">${esc(L.title)}</a></td><td>${s.nSteps} / ${L.steps.length}${stepMax ? ` <span class="muted">(${stepPts}/${stepMax} б.)</span>` : ""}</td>
        <td>${s.project ? `<span class="badge-done">сдан</span> ${s.project.score}/${s.project.max} б.` : "—"}</td><td>${s.quiz ? s.quiz.score + " / " + s.quiz.total : "—"}</td></tr>`;
    }).join("");
    app.innerHTML = `<div class="eyebrow">Мой прогресс</div><h1>Шагов: ${steps} из ${stepsTot} · проектов: ${pj} из ${lessons.length}</h1>
      <p class="muted">Набрано ${pts} баллов из ${ptsTot} возможных по решённым задачам. За каждое расчётное поле — 3 балла, минус 1 за каждую неверную попытку (минимум 1). Если открыть решение — 0. Прогресс хранится в этом браузере.</p>
      <div style="overflow-x:auto"><table class="table"><thead><tr><th>Устройство</th><th>Шаги урока</th><th>Проект</th><th>Лучший тест</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p style="margin-top:16px"><button class="btn ghost" id="clr">Сбросить весь прогресс</button></p>`;
    document.getElementById("clr").addEventListener("click", () => {
      if (!confirm("Сбросить прогресс по всем устройствам?")) return;
      lessons.forEach((L) => { L.steps.forEach((s) => store.del("prob:" + s.task.id)); store.del("prob:" + L.project.id); });
      store.set("progress", {}); renderProgress();
    });
  }

  function renderAbout() {
    app.innerHTML = `<div class="about"><div class="eyebrow">О проекте</div><h1>ТехЛаб</h1>
      <p>Учебная платформа для школьников 8–11 классов. Каждое устройство разбирается как интерактивная статья: от одного закона физики к работающему механизму. Ученик не просто смотрит анимацию — на каждом шаге он решает задачу, а в конце проектирует собственное устройство по техническому заданию.</p>
      <h2>Как устроен урок</h2>
      <ol><li><b>Шаги.</b> Каждый шаг — одна идея и живая схема, в которой можно менять параметры и наблюдать закон.</li>
      <li><b>Задача шага.</b> Расчётная задача с личными числами ученика. Ответ проверяет сервер.</li>
      <li><b>Всё вместе.</b> Полная модель механизма, где все законы работают одновременно.</li>
      <li><b>Проект.</b> Техническое задание с ограничениями. Ученик принимает конструкторские решения и подтверждает каждое расчётом. Модель собирает устройство из его чисел и испытывает его.</li></ol>
      <h2>Почему ответ нельзя подобрать</h2>
      <ul><li>Числа в условиях случайные и «некруглые» — у каждого ученика свои, списать ответ у соседа не выйдет.</li>
      <li>Правильные ответы хранятся и проверяются только на сервере, в браузер они не попадают.</li>
      <li>Ползунки есть только в демонстрационных схемах, и их шаг нарочно грубый. В задачах и проектах числа вводятся вручную.</li>
      <li>Этапы проекта открываются по очереди: нельзя перейти к следующему, не рассчитав предыдущий. Если изменить конструкторское решение, последующие этапы нужно пересчитать.</li>
      <li>Неверные попытки снижают баллы, а показ решения обнуляет баллы за поле.</li>
      <li>Свободный стенд со всеми ползунками открывается только после сдачи проекта.</li></ul>
      <h2>Устройство платформы</h2>
      <ul><li><b>Ядро на Python</b> (<code>physics/</code>): модели устройств и уроки — шаги, задачи с генераторами условий, проекты.</li>
      <li><b>Сервер Flask</b> (<code>app.py</code>): выдаёт условия, проверяет ответы, собирает и испытывает проекты.</li>
      <li><b>Веб-интерфейс</b> (<code>frontend/</code>): интерактивные схемы на Canvas и формы задач.</li>
      <li><b>Автотесты</b> (<code>tests/</code>): для сотен случайных условий проверяют, что задачи решаемы, а проекты выполнимы.</li></ul>
      <h2>Раздел «Механика и МКТ»</h2>
      <ul><li>Гидравлический пресс — давление, закон Паскаля, золотое правило механики, рычаг.</li><li>Полиспаст — блоки, выигрыш в силе, КПД, прочность каната.</li><li>Коробка передач — момент, мощность, тяговая сила, сопротивление движению.</li><li>ДВС — кривошип, МКТ, адиабатное сжатие и детонация, цикл Отто.</li><li>Шестерённый насос — объём за оборот, утечки через щель, гидравлическая мощность.</li><li>Штанговый насос — станок-качалка, клапаны, закон Архимеда, закон Гука.</li></ul>
      <p class="muted">Модели упрощены для школьного уровня, а коэффициенты подобраны так, чтобы порядок величин был реалистичным.</p></div>`;
  }

  // ---------- маршрутизация ----------
  function route() {
    setActiveNav();
    refreshNav = null;
    const h = (location.hash || "#/").slice(1).split("/").filter(Boolean);
    window.scrollTo(0, 0);
    if (h[0] === "d" && h[1]) renderDevice(h[1], h[2]);
    else if (h[0] === "progress") renderProgress();
    else if (h[0] === "about") renderAbout();
    else renderHome();
  }
  window.addEventListener("hashchange", route);
  route();
})();
