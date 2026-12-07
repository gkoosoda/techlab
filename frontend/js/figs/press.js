/* Схемы урока «Гидравлический пресс». */
(function () {
  const B = BP, K = FIGKIT, f = K.f;
  const OIL = "rgba(232,178,58,0.32)";

  // ---------------- 1. давление в цилиндре
  FIG["press.pressure"] = {
    w: 800, h: 400,
    caption: "Жидкость давит на стенки и дно одинаково во все стороны. Длина оранжевых стрелок — давление.",
    controls: [
      { k: "F", label: "Сила на поршень F", unit: "Н", min: 50, max: 1000, step: 50, value: 300 },
      { k: "d", label: "Диаметр поршня d", unit: "см", min: 1, max: 6, step: 0.5, value: 3 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      const A = Math.PI * v.d * v.d / 4, p = v.F / (A * 1e-4) / 1e6;
      const cw = 60 + v.d * 34, cx = 270, top = 90, bot = 330;
      const py = top + 20+ 6 * Math.sin(t * 2)* 0 ;
      ctx.fillStyle = OIL; ctx.fillRect(cx - cw / 2, py + 22, cw, bot - py - 22);
      B.line(ctx, [[cx - cw / 2, top - 20], [cx - cw / 2, bot], [cx + cw / 2, bot], [cx + cw / 2, top - 20]], B.wire, 3);
      B.rect(ctx, cx - cw / 2 + 3, py, cw - 6, 22, { fill: B.steel, stroke: null });
      B.line(ctx, [[cx, py], [cx, py - 40]], B.steel, 6);
      const fl = 20 + v.F / 1000 * 50;
      B.arrow(ctx, cx, py - 40 - fl, cx, py - 44, B.ink, 4, 12);
      B.text(ctx, `F = ${f(v.F, 0)} Н`, cx + 14, py - 50, { mono: true, size: 13, weight: 700 });
      // стрелки давления
      const L = B.clamp(10 + Math.log10(1 + p * 10) * 22, 8, 70);
      for (let y = py + 50; y < bot - 10; y += 46) {
        B.arrow(ctx, cx - cw / 2 + 4, y, cx - cw / 2 - L, y, B.accent, 2.5, 8);
        B.arrow(ctx, cx + cw / 2 - 4, y, cx + cw / 2 + L, y, B.accent, 2.5, 8);
      }
      for (let x = cx - cw / 2 + 24; x < cx + cw / 2 - 10; x += 36) B.arrow(ctx, x, bot - 4, x, bot + L * 0.8, B.accent, 2.5, 8);
      // «молекулы»
      for (let i = 0; i < 26; i++) {
        const x = cx - cw / 2 + 10 + ((i * 53 + Math.sin(t * 3 + i) * 6) % (cw - 50));
        const y = py + 36 + ((i * 37 + Math.cos(t * 2.4 + i * 2) * 6) % (bot - py - 50));
        B.circle(ctx, x, y, 2.2, { fill: "rgba(255,230,170,0.7)", stroke: null });
      }
      K.readout(ctx, 530, 110, [
        ["A = πd²/4", f(A, 2) + " см²"],
        ["p = F/A", f(p, 2) + " МПа", B.accent],
        ["", "≈ " + f(p * 9.87, 0) + " атм"],
      ], { title: "ПОКАЗАНИЯ" });
      B.text(ctx, "Уменьшите d вдвое —", 530, 250, { size: 13, color: B.dim });
      B.text(ctx, "давление вырастет вчетверо", 530, 270, { size: 13, color: B.dim });
      B.end(ctx);
    },
  };

  // ---------------- 2. закон Паскаля
  FIG["press.pascal"] = {
    w: 800, h: 400,
    caption: "Давление под обоими поршнями одинаковое, а силы относятся как площади.",
    controls: [
      { k: "F1", label: "Сила F₁", unit: "Н", min: 50, max: 500, step: 50, value: 200 },
      { k: "d1", label: "Диаметр d₁", unit: "см", min: 1, max: 4, step: 0.5, value: 2 },
      { k: "d2", label: "Диаметр d₂", unit: "см", min: 2, max: 20, step: 1, value: 8 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      const g = (v.d2 / v.d1) ** 2, F2 = v.F1 * g, p = v.F1 / (Math.PI * v.d1 ** 2 / 4 * 1e-4) / 1e6;
      const w1 = 18 + v.d1 * 12, w2 = 30 + v.d2 * 13, x1 = 120, x2 = 360, bot = 330, lvl = 170;
      ctx.fillStyle = OIL;
      ctx.fillRect(x1 - w1 / 2, lvl, w1, bot - lvl); ctx.fillRect(x2 - w2 / 2, lvl, w2, bot - lvl);
      ctx.fillRect(x1 - w1 / 2, bot - 26, x2 - x1, 26);
      B.line(ctx, [[x1 - w1 / 2, 90], [x1 - w1 / 2, bot], [x2 + w2 / 2, bot], [x2 + w2 / 2, 90]], B.wire, 3);
      B.line(ctx, [[x1 + w1 / 2, 90], [x1 + w1 / 2, bot - 26], [x2 - w2 / 2, bot - 26], [x2 - w2 / 2, 90]], B.wire, 3);
      B.rect(ctx, x1 - w1 / 2 + 2, lvl - 18, w1 - 4, 18, { fill: B.steel, stroke: null });
      B.rect(ctx, x2 - w2 / 2 + 2, lvl - 18, w2 - 4, 18, { fill: B.steel, stroke: null });
      B.arrow(ctx, x1, lvl - 80, x1, lvl - 22, B.ink, 4, 12);
      const L2 = B.clamp(30 + Math.log10(g) * 45, 30, 130);
      B.arrow(ctx, x2, lvl - 22, x2, lvl - 22 - L2, B.ok, 6, 14);
      B.text(ctx, `F₁ = ${f(v.F1, 0)} Н`, x1 - 40, lvl - 90, { mono: true, weight: 700, size: 13 });
      B.text(ctx, `F₂ = ${f(F2 / 1000, 2)} кН`, x2 + 14, lvl - 40 - L2 / 2, { mono: true, weight: 700, size: 13, color: B.ok });
      // точки давления в трубе
      for (let i = 0; i < 8; i++) {
        const xx = x1 + (x2 - x1) * ((i / 8 + t * 0.05) % 1);
        B.circle(ctx, xx, bot - 13, 3, { fill: B.accent, stroke: null });
      }
      B.text(ctx, `p = ${f(p, 2)} МПа везде`, (x1 + x2) / 2, bot + 30, { align: "center", mono: true, color: B.accent, weight: 700 });
      K.readout(ctx, 540, 100, [
        ["d₂/d₁", f(v.d2 / v.d1, 2)],
        ["(d₂/d₁)²", f(g, 1), B.accent],
        ["F₂", f(F2, 0) + " Н", B.ok],
      ], { title: "ВЫИГРЫШ В СИЛЕ" });
      B.end(ctx);
    },
  };

  // ---------------- 3. золотое правило
  FIG["press.stroke"] = {
    w: 800, h: 400,
    caption: "Окрашенный объём масла перетекает из малого цилиндра в большой: A₁h₁ = A₂h₂.",
    controls: [
      { k: "h1", label: "Ход малого поршня h₁", unit: "см", min: 2, max: 20, step: 2, value: 12 },
      { k: "r", label: "Отношение диаметров d₂/d₁", unit: "", min: 1, max: 6, step: 0.5, value: 3 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      const g = v.r * v.r, h2 = v.h1 / g;
      const ph = (t * 0.35) % 1, u = ph < 0.5 ? ph * 2 : 2 - ph * 2;           // 0..1..0
      const w1 = 40, w2 = 40 * v.r, x1 = 130, x2 = 330 + w2 / 2 - 20, bot = 340, base = 150, px = 10;
      const d1 = v.h1 * px * u, d2 = h2 * px * u;
      ctx.fillStyle = OIL;
      ctx.fillRect(x1 - w1 / 2, base + d1, w1, bot - base - d1);
      ctx.fillRect(x2 - w2 / 2, base - d2, w2, bot - base + d2);
      ctx.fillRect(x1, bot - 24, x2 - x1, 24);
      // перетёкший объём
      ctx.fillStyle = "rgba(255,138,61,0.55)";
      ctx.fillRect(x1 - w1 / 2, base, w1, d1); ctx.fillRect(x2 - w2 / 2, base - d2, w2, d2);
      B.line(ctx, [[x1 - w1 / 2, 60], [x1 - w1 / 2, bot], [x2 + w2 / 2, bot], [x2 + w2 / 2, 60]], B.wire, 3);
      B.line(ctx, [[x1 + w1 / 2, 60], [x1 + w1 / 2, bot - 24], [x2 - w2 / 2, bot - 24], [x2 - w2 / 2, 60]], B.wire, 3);
      B.rect(ctx, x1 - w1 / 2 + 2, base + d1 - 14, w1 - 4, 14, { fill: B.steel, stroke: null });
      B.rect(ctx, x2 - w2 / 2 + 2, base - d2 - 14, w2 - 4, 14, { fill: B.steel, stroke: null });
      B.line(ctx, [[x1 - w1 / 2 - 14, base], [x1 - w1 / 2 - 14, base + v.h1 * px]], B.dim, 1.5, [4, 4]);
      B.text(ctx, "h₁", x1 - w1 / 2 - 34, base + v.h1 * px / 2, { mono: true, color: B.dim });
      const F1 = 100, F2 = F1 * g;
      K.readout(ctx, 540, 90, [
        ["h₂ = h₁/(d₂/d₁)²", f(h2 * 10, 1) + " мм", B.accent],
        ["F₁ (пример)", f(F1, 0) + " Н"],
        ["F₂", f(F2, 0) + " Н"],
        ["A₁ = F₁·h₁", f(F1 * v.h1 / 100, 1) + " Дж"],
        ["A₂ = F₂·h₂", f(F2 * h2 / 100, 1) + " Дж", B.ok],
      ], { title: "ЗА ОДИН ХОД" });
      B.end(ctx);
    },
  };

  // ---------------- 4. рычаг и клапаны
  FIG["press.lever"] = {
    w: 800, h: 420,
    caption: "Рукоятка — рычаг. Клапаны открываются по очереди: масло идёт только к большому поршню.",
    controls: [
      { k: "L", label: "Длинное плечо L", unit: "см", min: 10, max: 60, step: 5, value: 40 },
      { k: "l", label: "Короткое плечо l", unit: "см", min: 2, max: 10, step: 1, value: 5 },
      { k: "F", label: "Сила руки", unit: "Н", min: 100, max: 400, step: 50, value: 200 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      const k = v.L / v.l;
      const ph = (t * 0.45) % 1, down = ph < 0.5, u = down ? ph * 2 : 2 - ph * 2;
      const ang = -0.28 + u * 0.4;
      const pivX = 330, pivY = 150, sc = 4.2;
      const shortX = pivX + v.l * sc * 2 * Math.cos(ang), shortY = pivY + v.l * sc * 2 * Math.sin(ang);
      const longX = pivX - v.L * sc * Math.cos(ang), longY = pivY - v.L * sc * Math.sin(ang);
      // корпус
      const pcx = pivX + v.l * sc * 2, cylTop = 190;
      const pistY = cylTop + 20 + u * 40;
      B.line(ctx, [[pcx - 16, cylTop], [pcx - 16, 330], [pcx + 16, 330], [pcx + 16, cylTop]], B.wire, 3);
      ctx.fillStyle = OIL; ctx.fillRect(pcx - 14, pistY, 28, 330 - pistY);
      B.rect(ctx, pcx - 14, pistY - 12, 28, 12, { fill: B.steel, stroke: null });
      B.line(ctx, [[pcx, pistY - 12], [shortX, shortY]], B.steel, 5);
      // рычаг
      B.line(ctx, [[longX, longY], [shortX, shortY]], B.accent, 7);
      B.circle(ctx, pivX, pivY, 7, { fill: B.bg });
      B.line(ctx, [[pivX, pivY], [pivX - 12, 330], [pivX + 12, 330], [pivX, pivY]], B.dim, 2);
      B.arrow(ctx, longX, longY - 60, longX, longY - 10, B.ink, 3, 10);
      B.text(ctx, `${f(v.F, 0)} Н`, longX + 8, longY - 40, { mono: true, size: 13 });
      // бак и клапаны
      const tankX = pcx - 130;
      ctx.fillStyle = OIL; ctx.fillRect(tankX - 40, 300, 60, 40);
      B.rect(ctx, tankX - 40, 280, 60, 60, { fill: null });
      B.text(ctx, "бак", tankX - 10, 274, { size: 12, align: "center", color: B.dim });
      B.line(ctx, [[tankX + 20, 320], [pcx - 16, 320]], B.wire, 2);
      const outX = pcx + 120;
      B.line(ctx, [[pcx + 16, 320], [outX, 320]], B.wire, 2);
      const inOpen = !down, outOpen = down;
      B.circle(ctx, (tankX + 20 + pcx - 16) / 2, 320 - (inOpen ? 8 : 0), 7, { fill: inOpen ? B.ok : B.bad, stroke: null });
      B.circle(ctx, (pcx + 16 + outX) / 2, 320 - (outOpen ? 8 : 0), 7, { fill: outOpen ? B.ok : B.bad, stroke: null });
      B.text(ctx, "впускной", (tankX + 20 + pcx - 16) / 2, 350, { size: 12, align: "center", color: inOpen ? B.ok : B.dim });
      B.text(ctx, "нагнетательный", (pcx + 16 + outX) / 2, 350, { size: 12, align: "center", color: outOpen ? B.ok : B.dim });
      B.arrow(ctx, outX - 10, 320, outX + 30, 320, outOpen ? B.oil : B.dim, 3, 9);
      B.text(ctx, "к большому поршню", outX + 36, 324, { size: 12, color: B.dim });
      B.text(ctx, down ? "Ход вниз: масло под давлением уходит к большому поршню" : "Ход вверх: малый цилиндр засасывает масло из бака",
        30, 395, { size: 14, weight: 700, color: down ? B.oil : B.water });
      K.readout(ctx, 540, 40, [
        ["k = L/l", f(k, 1), B.accent],
        ["F₁ = F·k", f(v.F * k, 0) + " Н"],
      ], { title: "РЫЧАГ" });
      B.end(ctx);
    },
  };

  FIG["press.full"] = { full: "press", params: { d2: 12 }, caption: "Собранный домкрат: рычаг, малый поршень, клапаны, большой поршень." };
})();
