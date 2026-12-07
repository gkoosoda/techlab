/* Схемы урока «Коробка передач». */
(function () {
  const B = BP, K = FIGKIT, f = K.f, G = 9.81;
  const RATIOS = [3.6, 2.1, 1.4, 1.0, 0.8];

  function pair(ctx, x1, y, z1, z2, a1, mod, c1, c2) {
    const r1 = z1 * mod, r2 = z2 * mod, dist = (r1 + r2) * 0.93;
    const a2 = -a1 * z1 / z2 + Math.PI + Math.PI / z2;
    B.gear(ctx, x1, y, r1, z1, a1, { stroke: c1 || B.wire });
    B.gear(ctx, x1 + dist, y, r2, z2, a2, { stroke: c2 || B.accent, fill: "rgba(255,138,61,0.08)" });
    return x1 + dist;
  }

  FIG["gearbox.pair"] = {
    w: 800, h: 400,
    caption: "Маленькая шестерня делает несколько оборотов, пока большая — один. Момент растёт во столько же раз.",
    controls: [
      { k: "z1", label: "Зубьев у ведущей z₁", unit: "", min: 10, max: 30, step: 1, value: 14 },
      { k: "z2", label: "Зубьев у ведомой z₂", unit: "", min: 10, max: 60, step: 1, value: 35 },
      { k: "M1", label: "Момент на ведущей M₁", unit: "Н·м", min: 50, max: 300, step: 25, value: 150 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      const i = v.z2 / v.z1, mod = Math.min(4.2, 300 / (v.z1 + v.z2));
      const a1 = t * 1.2;
      const x2 = pair(ctx, 150, 200, v.z1, v.z2, a1, mod);
      // счётчик оборотов
      const rev1 = a1 / (2 * Math.PI), rev2 = rev1 / i;
      B.text(ctx, `${f(rev1 % 100, 1)} об`, 150, 200 + v.z1 * mod + 34, { align: "center", mono: true, size: 13 });
      B.text(ctx, `${f(rev2 % 100, 2)} об`, x2, 200 + v.z2 * mod + 30, { align: "center", mono: true, size: 13, color: B.accent });
      K.readout(ctx, 560, 60, [
        ["i = z₂/z₁", f(i, 2), B.accent],
        ["n₂ = n₁/i", "÷ " + f(i, 2)],
        ["M₂ = M₁·i", f(v.M1 * i, 0) + " Н·м", B.ok],
      ], { w: 220, title: "ПЕРЕДАЧА" });
      B.end(ctx);
    },
  };

  FIG["gearbox.power"] = {
    w: 800, h: 400,
    caption: "Кривая — все сочетания M и n с той же мощностью. Передача сдвигает точку вдоль кривой.",
    controls: [
      { k: "M", label: "Момент M", unit: "Н·м", min: 50, max: 400, step: 25, value: 200 },
      { k: "n", label: "Обороты n", unit: "об/мин", min: 1000, max: 6000, step: 500, value: 4000 },
      { k: "i", label: "Передача i", unit: "", min: 1, max: 4, step: 0.5, value: 2.5 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      const w = 2 * Math.PI * v.n / 60, P = v.M * w;
      const ox = 70, oy = 340, gw = 400, gh = 280, Mmax = 1600, nmax = 6500;
      K.axes(ctx, ox, oy, gw, gh, "n, об/мин", "M, Н·м");
      const X = (n) => ox + n / nmax * gw, Y = (M) => oy - M / Mmax * gh;
      const pts = [];
      for (let n = 250; n <= nmax; n += 50) { const M = P / (2 * Math.PI * n / 60); if (M <= Mmax) pts.push([X(n), Y(M)]); }
      B.line(ctx, pts, B.accent, 2.5);
      [0, 400, 800, 1200, 1600].forEach((m) => B.text(ctx, String(m), ox - 8, Y(m) + 4, { size: 11, align: "right", mono: true, color: B.dim }));
      [2000, 4000].forEach((n) => B.text(ctx, String(n), X(n), oy + 18, { size: 11, align: "center", mono: true, color: B.dim }));
      const n2 = v.n / v.i, M2 = v.M * v.i;
      B.circle(ctx, X(v.n), Y(v.M), 7, { fill: B.wire, stroke: null });
      B.circle(ctx, X(n2), Y(Math.min(M2, Mmax)), 7, { fill: B.ok, stroke: null });
      B.arrow(ctx, X(v.n) - 8, Y(v.M) - 4, X(n2) + 10, Y(Math.min(M2, Mmax)) + 6, B.dim, 1.5, 8);
      B.text(ctx, "двигатель", X(v.n) + 10, Y(v.M) + 18, { size: 12, color: B.wire });
      B.text(ctx, "после передачи", X(n2) + 10, Y(Math.min(M2, Mmax)) - 10, { size: 12, color: B.ok });
      K.readout(ctx, 520, 60, [
        ["ω = 2πn/60", f(w, 0) + " рад/с"],
        ["P = M·ω", f(P / 1000, 1) + " кВт", B.accent],
        ["M₂ = M·i", f(M2, 0) + " Н·м", B.ok],
        ["n₂ = n/i", f(n2, 0) + " об/мин", B.ok],
        ["P₂", f(P / 1000, 1) + " кВт", B.accent],
      ], { w: 250, title: "МОЩНОСТЬ СОХРАНЯЕТСЯ" });
      B.end(ctx);
    },
  };

  FIG["gearbox.wheel"] = {
    w: 800, h: 400,
    caption: "Двигатель работает на 4000 об/мин с моментом 200 Н·м, i₀ = 3,9, r = 0,31 м. Переключайте передачи.",
    controls: [
      { k: "g", label: "Передача", unit: "", min: 1, max: 5, step: 1, value: 1 },
      { k: "n", label: "Обороты двигателя", unit: "об/мин", min: 1000, max: 6000, step: 500, value: 4000 },
    ],
    draw(ctx, W, H, t, v, s, dt) {
      B.begin(ctx, W, H, this.w, this.h);
      const ik = RATIOS[v.g - 1], i0 = 3.9, r = 0.31, M = 200;
      const F = M * ik * i0 * 0.9 / r, vel = 2 * Math.PI * v.n / 60 * r / (ik * i0);
      s.a = (s.a || 0) + (dt || 0) * vel / r * 0.15;
      s.e = (s.e || 0) + (dt || 0) * v.n / 600;
      // блоки трансмиссии
      const box = (x, label, c) => { B.rect(ctx, x, 120, 110, 70, { fill: "rgba(156,201,255,0.08)", stroke: c || B.wire }); B.text(ctx, label, x + 55, 160, { align: "center", size: 13, weight: 700 }); };
      box(20, "двигатель"); box(180, `КПП: ${v.g}-я`, B.accent); box(340, "главная пер.");
      B.line(ctx, [[130, 155], [180, 155]], B.steel, 5); B.line(ctx, [[290, 155], [340, 155]], B.steel, 5);
      B.line(ctx, [[450, 155], [500, 155]], B.steel, 5);
      B.text(ctx, `${f(v.n, 0)} об/мин`, 75, 110, { align: "center", mono: true, size: 12, color: B.dim });
      B.text(ctx, `i_k = ${f(ik, 2)}`, 235, 110, { align: "center", mono: true, size: 12, color: B.accent });
      B.text(ctx, `i₀ = ${f(i0, 1)}`, 395, 110, { align: "center", mono: true, size: 12, color: B.dim });
      // колесо
      const wx = 560, wy = 155, wr = 55;
      B.circle(ctx, wx, wy, wr, { fill: "rgba(23,33,44,0.9)", lw: 6 });
      for (let k = 0; k < 5; k++) { const a = s.a + k * 2 * Math.PI / 5; B.line(ctx, [[wx, wy], [wx + wr * 0.8 * Math.cos(a), wy + wr * 0.8 * Math.sin(a)]], B.dim, 3); }
      B.line(ctx, [[460, wy + wr], [720, wy + wr]], B.dim, 2);
      B.arrow(ctx, wx, wy + wr + 18, wx + 20 + F / 15000 * 160, wy + wr + 18, B.ok, 5, 12);
      K.bar(ctx, 40, 290, 300, F / 16000, B.ok, `Тяговая сила F = ${f(F, 0)} Н`);
      K.bar(ctx, 40, 340, 300, vel * 3.6 / 220, B.water, `Скорость v = ${f(vel * 3.6, 0)} км/ч`);
      B.text(ctx, "F = M·i_k·i₀·η / r", 420, 300, { mono: true, size: 14, color: B.ok });
      B.text(ctx, "v = ω·r / (i_k·i₀)", 420, 350, { mono: true, size: 14, color: B.water });
      B.end(ctx);
    },
  };

  FIG["gearbox.forces"] = {
    w: 800, h: 420,
    caption: "Синие стрелки — сопротивление, зелёная пунктирная — предел сцепления шин.",
    controls: [
      { k: "v", label: "Скорость", unit: "км/ч", min: 0, max: 200, step: 10, value: 90 },
      { k: "a", label: "Подъём", unit: "°", min: 0, max: 30, step: 2, value: 6 },
      { k: "m", label: "Масса", unit: "кг", min: 800, max: 2400, step: 100, value: 1400 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      const a = v.a * Math.PI / 180, ms = v.v / 3.6;
      const Fr = 0.015 * v.m * G * Math.cos(a), Fa = 0.5 * 1.225 * 0.7 * ms * ms, Fg = v.m * G * Math.sin(a);
      const Fgrip = 0.8 * v.m * G * Math.cos(a) * 0.6, tot = Fr + Fa + Fg;
      // наклонная дорога
      ctx.save(); ctx.translate(250, 300); ctx.rotate(-a);
      B.line(ctx, [[-240, 0], [240, 0]], B.dim, 3);
      B.rect(ctx, -70, -60, 140, 40, { fill: "rgba(156,201,255,0.16)" });
      B.rect(ctx, -40, -88, 80, 30, { fill: "rgba(156,201,255,0.1)" });
      B.circle(ctx, -42, -16, 16, { fill: B.bg, lw: 4 }); B.circle(ctx, 42, -16, 16, { fill: B.bg, lw: 4 });
      const sc = (F) => Math.min(170, F / 40);
      let y = -110;
      [[Fr, "качение"], [Fa, "воздух"], [Fg, "скатывание"]].forEach(([F, n]) => {
        if (F > 1) { B.arrow(ctx, -75, y, -75 - sc(F), y, B.water, 3, 9); B.text(ctx, n, -80 - sc(F), y - 6, { size: 11, align: "right", color: B.water }); }
        y += 22;
      });
      B.line(ctx, [[75, -80], [75 + sc(Fgrip), -80]], B.ok, 2, [5, 4]);
      B.text(ctx, "предел сцепления", 80, -88, { size: 11, color: B.ok });
      ctx.restore();
      K.readout(ctx, 520, 40, [
        ["качение f·m·g", f(Fr, 0) + " Н", B.water],
        ["воздух ½ρC_xAv²", f(Fa, 0) + " Н", B.water],
        ["скатывание mg·sinα", f(Fg, 0) + " Н", B.water],
        ["сумма", f(tot, 0) + " Н", B.accent],
        ["сцепление φ·m·g·k_в", f(Fgrip, 0) + " Н", B.ok],
      ], { w: 260, title: "СИЛЫ" });
      if (tot > Fgrip) B.text(ctx, "Колёса буксуют: сцепления не хватает", 520, 210, { color: B.bad, weight: 700, size: 13 });
      B.end(ctx);
    },
  };

  FIG["gearbox.full"] = { full: "gearbox", caption: "Тяговая диаграмма: сила на каждой передаче и кривая сопротивления движению." };
})();
