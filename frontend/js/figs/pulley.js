/* Схемы урока «Полиспаст». */
(function () {
  const B = BP, K = FIGKIT, f = K.f, G = 9.81;

  function beam(ctx, x1, x2, y) {
    B.rect(ctx, x1, y - 16, x2 - x1, 16, { fill: "rgba(156,201,255,0.18)" });
    for (let x = x1 + 8; x < x2; x += 22) B.line(ctx, [[x, y - 16], [x + 10, y - 28]], B.dim, 1.4);
  }
  function load(ctx, cx, y, m, label) {
    const w = 60 + Math.min(m / 2000, 1) * 50;
    B.rect(ctx, cx - w / 2, y, w, 50, { fill: "rgba(156,201,255,0.2)" });
    B.text(ctx, label || `${f(m, 0)} кг`, cx, y + 31, { align: "center", mono: true, weight: 700, size: 13 });
  }
  function sheave(ctx, x, y, r, a) {
    B.circle(ctx, x, y, r, { fill: B.bg, lw: 2.5 });
    B.circle(ctx, x, y, 4, { fill: B.wire, stroke: null });
    B.line(ctx, [[x, y], [x + r * 0.8 * Math.cos(a), y + r * 0.8 * Math.sin(a)]], B.dim, 1.5);
  }
  // метки на канате, которые показывают, сколько каната вытянуто
  function marks(ctx, x, y1, y2, off) {
    for (let y = y1 + ((off % 30) + 30) % 30; y < y2; y += 30) B.line(ctx, [[x - 4, y], [x + 4, y]], B.ink, 2);
  }

  FIG["pulley.fixed"] = {
    w: 800, h: 400,
    caption: "Неподвижный блок меняет направление силы, но не её величину.",
    controls: [
      { k: "m", label: "Масса груза", unit: "кг", min: 5, max: 50, step: 5, value: 20 },
      { k: "x", label: "Вытянуть канат", unit: "м", min: 0, max: 2, step: 0.1, value: 0.6 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      beam(ctx, 140, 420, 50);
      const cx = 280, cy = 90, r = 36, px = 100;
      B.line(ctx, [[cx, 50], [cx, cy]], B.steel, 4);
      const ly = 300 - v.x * px, hy = 220 + v.x * px;
      B.line(ctx, [[cx - r, cy], [cx - r, ly]], B.oil, 3);
      B.line(ctx, [[cx + r, cy], [cx + r, hy]], B.oil, 3);
      ctx.strokeStyle = B.oil; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.stroke();
      sheave(ctx, cx, cy, r - 3, v.x * 3);
      marks(ctx, cx + r, cy + 10, hy, v.x * px);
      load(ctx, cx - r, ly, v.m);
      B.arrow(ctx, cx + r, hy, cx + r, hy + 50, B.accent, 4, 12);
      B.text(ctx, "F", cx + r + 10, hy + 40, { weight: 700, color: B.accent });
      B.line(ctx, [[cx - r - 50, 300], [cx - r + 50, 300]], B.dim, 1, [4, 4]);
      B.text(ctx, "старт", cx - r - 50, 296, { size: 11, color: B.dim });
      K.readout(ctx, 520, 90, [
        ["F = m·g", f(v.m * G, 0) + " Н", B.accent],
        ["подъём груза h", f(v.x, 1) + " м"],
        ["вытянуто каната", f(v.x, 1) + " м"],
        ["работа F·L", f(v.m * G * v.x, 0) + " Дж"],
      ], { title: "НЕПОДВИЖНЫЙ БЛОК" });
      B.end(ctx);
    },
  };

  FIG["pulley.movable"] = {
    w: 800, h: 400,
    caption: "Две ветви каната делят вес пополам, но канат приходится тянуть вдвое дальше.",
    controls: [
      { k: "m", label: "Масса груза", unit: "кг", min: 10, max: 200, step: 10, value: 80 },
      { k: "x", label: "Вытянуть канат", unit: "м", min: 0, max: 2, step: 0.1, value: 0.8 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      beam(ctx, 120, 460, 50);
      const px = 80, h = v.x / 2;
      const cx = 260, r = 34, cy = 250 - h * px;
      const fx = 400, fy = 90, fr = 30;
      B.line(ctx, [[cx - r, 50], [cx - r, cy]], B.oil, 3);
      B.line(ctx, [[cx + r, cy], [cx + r, fy]], B.oil, 3);
      ctx.strokeStyle = B.oil; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc((cx + r + fx + fr) / 2, fy, (fx + fr - cx - r) / 2, Math.PI, 0); ctx.stroke();
      const hx = fx + fr, hy = fy + 120 + v.x * px * 0.6;
      B.line(ctx, [[hx, fy], [hx, hy]], B.oil, 3);
      marks(ctx, hx, fy + 10, hy, v.x * px * 0.6);
      sheave(ctx, cx, cy, r - 3, -v.x * 2);
      sheave(ctx, (cx + r + fx + fr) / 2, fy, (fx + fr - cx - r) / 2 - 3, v.x * 2);
      B.line(ctx, [[(cx + r + fx + fr) / 2, 50], [(cx + r + fx + fr) / 2, fy]], B.steel, 4);
      B.line(ctx, [[cx, cy], [cx, cy + 40]], B.steel, 3);
      load(ctx, cx, cy + 40, v.m);
      B.arrow(ctx, hx, hy, hx, hy + 46, B.accent, 4, 12);
      B.text(ctx, "T", cx - r - 18, 150, { mono: true, color: B.oil, weight: 700 });
      B.text(ctx, "T", cx + r + 6, 150, { mono: true, color: B.oil, weight: 700 });
      K.readout(ctx, 530, 120, [
        ["F = m·g/2", f(v.m * G / 2, 0) + " Н", B.accent],
        ["подъём груза h", f(h, 2) + " м"],
        ["вытянуто L = 2h", f(v.x, 2) + " м"],
        ["F·L = m·g·h", f(v.m * G * h, 0) + " Дж", B.ok],
      ], { title: "ПОДВИЖНЫЙ БЛОК" });
      B.end(ctx);
    },
  };

  FIG["pulley.tackle"] = {
    w: 800, h: 420,
    caption: "Каждая ветвь, на которой висит нижняя обойма, несёт k-ю часть веса.",
    controls: [
      { k: "k", label: "Число ветвей k", unit: "", min: 1, max: 8, step: 1, value: 4 },
      { k: "m", label: "Масса груза", unit: "кг", min: 100, max: 2000, step: 100, value: 600 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      beam(ctx, 100, 460, 40);
      const k = Math.round(v.k), ph = (t * 0.15) % 2, u = ph < 1 ? ph : 2 - ph;
      const span = 90, topY = 80, botY = 260 - u * span, cx = 280;
      const gap = Math.min(36, 240 / k);
      const xs = []; for (let i = 0; i < k; i++) xs.push(cx - (k - 1) * gap / 2 + i * gap);
      xs.forEach((x) => B.line(ctx, [[x, topY], [x, botY]], B.oil, 2.5));
      // свободный конец
      const ex = xs[k - 1] + 60;
      B.line(ctx, [[xs[k - 1], topY], [ex, topY], [ex, 360]], B.oil, 2.5);
      marks(ctx, ex, topY + 10, 360, -u * span * k);
      B.rect(ctx, xs[0] - 14, topY - 14, xs[k - 1] - xs[0] + 28, 22, { fill: "rgba(156,201,255,0.14)" });
      B.line(ctx, [[cx, 40], [cx, topY - 14]], B.steel, 4);
      if (k > 1) B.rect(ctx, xs[0] - 14, botY - 6, xs[k - 1] - xs[0] + 28, 22, { fill: "rgba(156,201,255,0.14)" });
      else B.circle(ctx, xs[0], botY + 4, 6, { fill: B.steel, stroke: null });
      B.line(ctx, [[cx, botY + 16], [cx, botY + 36]], B.steel, 4);
      load(ctx, cx, botY + 36, v.m);
      xs.forEach((x, i) => B.text(ctx, String(i + 1), x, (topY + botY) / 2, { size: 11, mono: true, align: "center", color: B.ink }));
      B.arrow(ctx, ex, 360, ex, 395, B.accent, 4, 12);
      const F = v.m * G / k;
      K.readout(ctx, 520, 80, [
        ["F = m·g/k", f(F, 0) + " Н", B.accent],
        ["выигрыш", f(k, 0) + " раз"],
        ["груз поднят на", f(u, 2) + " м"],
        ["вытянуто L = k·h", f(k * u, 2) + " м"],
      ], { title: `ПОЛИСПАСТ ${k}:1` });
      B.end(ctx);
    },
  };

  FIG["pulley.eff"] = {
    w: 800, h: 400,
    caption: "Серая линия — идеальный полиспаст, оранжевая — с трением. Точка — выбранное k.",
    controls: [
      { k: "eta", label: "КПД одного блока η", unit: "", min: 0.85, max: 0.99, step: 0.01, value: 0.94 },
      { k: "k", label: "Число ветвей k", unit: "", min: 1, max: 12, step: 1, value: 6 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      const ox = 70, oy = 340, w = 420, h = 280, kmax = 12;
      K.axes(ctx, ox, oy, w, h, "k", "F / mg");
      const X = (k) => ox + (k - 1) / (kmax - 1) * w, Y = (r) => oy - r * h;
      const es = (k) => v.eta === 1 ? 1 : (1 - v.eta ** k) / (k * (1 - v.eta));
      for (let r = 0.25; r <= 1; r += 0.25) { B.line(ctx, [[ox, Y(r)], [ox + w, Y(r)]], "rgba(156,201,255,0.1)", 1); B.text(ctx, f(r, 2), ox - 8, Y(r) + 4, { size: 11, align: "right", mono: true, color: B.dim }); }
      for (let k = 1; k <= kmax; k++) B.text(ctx, String(k), X(k), oy + 18, { size: 11, align: "center", mono: true, color: B.dim });
      const ideal = [], real = [];
      for (let k = 1; k <= kmax; k += 0.1) { ideal.push([X(k), Y(1 / k)]); real.push([X(k), Y(1 / (k * es(k)))]); }
      B.line(ctx, ideal, B.dim, 2, [5, 5]);
      B.line(ctx, real, B.accent, 3);
      const k = Math.round(v.k), e = es(k);
      B.circle(ctx, X(k), Y(1 / (k * e)), 7, { fill: B.accent, stroke: B.ink });
      K.readout(ctx, 540, 80, [
        ["η_п", f(e, 3), B.accent],
        ["F/mg идеал", f(1 / k, 3)],
        ["F/mg реально", f(1 / (k * e), 3), B.accent],
        ["реальный выигрыш", f(k * e, 2) + " раз"],
      ], { title: `k = ${k}` });
      B.end(ctx);
    },
  };

  FIG["pulley.full"] = { full: "pulley", caption: "Полиспаст с лебёдкой. Метки на канате показывают, что свободный конец движется в k раз быстрее груза." };
})();
