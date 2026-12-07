/* Схемы урока «Штанговый насос». */
(function () {
  const B = BP, K = FIGKIT, f = K.f, G = 9.81;
  const OILC = "rgba(232,178,58,0.32)";

  FIG["rod_pump.unit"] = {
    w: 800, h: 420,
    caption: "Кривошип вращается равномерно, балансир качается, а головка тянет канат и штанги вверх-вниз на ход S.",
    controls: [
      { k: "S", label: "Ход головки S", unit: "м", min: 1, max: 5, step: 0.5, value: 3 },
      { k: "n", label: "Качаний в минуту n", unit: "1/мин", min: 2, max: 12, step: 1, value: 6 },
    ],
    draw(ctx, W, H, t, v, s, dt) {
      B.begin(ctx, W, H, this.w, this.h);
      s.a = (s.a || 0) + (dt || 0) * v.n / 60 * 2 * Math.PI * 2; // ускорено вдвое
      const px = 260, py = 150, L1 = 150, L2 = 130;     // опора балансира, плечи
      const amp = 0.08 + v.S * 0.045;                  // угловая амплитуда
      const phi = amp * Math.sin(s.a);
      const hx = px - L1 * Math.cos(phi), hy = py - L1 * Math.sin(phi);
      const tx = px + L2 * Math.cos(phi), ty = py + L2 * Math.sin(phi);
      const cx = 430, cy = 320, cr = 44, cp = [cx + cr * Math.cos(s.a), cy + cr * Math.sin(s.a)];
      // рама
      B.line(ctx, [[px - 40, 370], [px, py], [px + 40, 370]], B.dim, 4);
      B.line(ctx, [[60, 370], [520, 370]], B.dim, 2);
      B.rect(ctx, cx - 20, cy, 40, 50, { fill: "rgba(156,201,255,0.08)" });
      // балансир и головка
      B.line(ctx, [[hx, hy], [tx, ty]], B.wire, 10);
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(-phi);
      ctx.beginPath(); ctx.arc(0, 0, 36, Math.PI * 0.5, Math.PI * 1.5); ctx.closePath(); ctx.fillStyle = "rgba(255,138,61,0.25)"; ctx.fill(); ctx.strokeStyle = B.accent; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      // шатун и кривошип
      B.line(ctx, [[tx, ty], cp], B.steel, 5);
      B.circle(ctx, cx, cy, cr + 8, { stroke: B.dim, lw: 1.5 }); B.line(ctx, [[cx, cy], cp], B.accent, 8);
      B.circle(ctx, cx, cy, 6, { fill: B.bg }); B.circle(ctx, px, py, 7, { fill: B.bg });
      // канат и устье
      const rx = hx - 36, ry = hy + 30;
      B.line(ctx, [[rx, hy], [rx, ry + 40]], B.steel, 2);
      const top = 220 - 120 * phi / amp * 0.5;
      B.rect(ctx, rx - 10, 330, 20, 40, { fill: "rgba(156,201,255,0.1)" });
      B.line(ctx, [[rx, ry + 40], [rx, 370]], B.steel, 3);
      B.text(ctx, "устье", rx + 14, 360, { size: 11, color: B.dim });
      // график хода головки
      const ox = 560, oy = 300, gw = 210, gh = 140;
      K.axes(ctx, ox, oy, gw, gh, "t", "x");
      const pts = []; for (let k = 0; k <= 60; k++) pts.push([ox + k / 60 * gw, oy - gh / 2 - gh * 0.42 * Math.sin(k / 60 * 4 * Math.PI)]);
      B.line(ctx, pts, B.water, 2);
      const u = (s.a / (4 * Math.PI)) % 1;
      B.circle(ctx, ox + u * gw, oy - gh / 2 - gh * 0.42 * Math.sin(u * 4 * Math.PI), 6, { fill: B.accent, stroke: null });
      K.readout(ctx, 560, 40, [["T = 60/n", f(60 / v.n, 1) + " с"], ["v = 2Sn/60", f(2 * v.S * v.n / 60, 2) + " м/с", B.accent], ["за сутки", f(v.n * 1440, 0) + " кач."]], { w: 210 });
      B.text(ctx, "Анимация ускорена вдвое", 60, 400, { size: 11, color: B.dim });
      void top;
      B.end(ctx);
    },
  };

  FIG["rod_pump.valves"] = {
    w: 800, h: 440,
    caption: "Ход вверх: нагнетательный клапан на плунжере закрыт, всасывающий открыт — цилиндр заполняется. Ход вниз — наоборот.",
    controls: [
      { k: "D", label: "Диаметр плунжера D", unit: "мм", min: 28, max: 95, step: 1, value: 44 },
      { k: "S", label: "Ход плунжера S", unit: "м", min: 1, max: 4, step: 0.5, value: 2.5 },
      { k: "a", label: "Наполнение α", unit: "", min: 0.4, max: 1, step: 0.05, value: 0.8 },
    ],
    draw(ctx, W, H, t, v, s, dt) {
      B.begin(ctx, W, H, this.w, this.h);
      s.a = (s.a || 0) + (dt || 0) * 1.4;
      const ph = s.a % (2 * Math.PI), up = ph < Math.PI, k = up ? ph / Math.PI : 1 - (ph - Math.PI) / Math.PI;
      const cx = 220, w = 50 + v.D * 0.9, top = 60, bot = 380, sv = bot - 20, strokePx = 70 + v.S * 40;
      const plY = sv - 40 - strokePx * k;
      // трубы и жидкость над плунжером
      ctx.fillStyle = OILC; ctx.fillRect(cx - w / 2, top, w, plY - top);
      // под плунжером: жидкость с газом
      const fill = up ? k * v.a / Math.max(k, 1e-3) : v.a;
      ctx.fillStyle = OILC; ctx.fillRect(cx - w / 2, plY + 30 + (sv - plY - 30) * (1 - Math.min(1, fill)), w, (sv - plY - 30) * Math.min(1, fill));
      if (v.a < 1 && sv - plY > 60) { for (let j = 0; j < 8; j++) B.circle(ctx, cx - w / 2 + 10 + (j * 37) % (w - 20), plY + 40 + ((j * 23 + t * 30) % Math.max(10, (sv - plY - 40) * (1 - v.a))), 3, { stroke: "#FFFFFF", lw: 1 }); }
      B.line(ctx, [[cx - w / 2 - 4, top], [cx - w / 2 - 4, bot]], B.wire, 3); B.line(ctx, [[cx + w / 2 + 4, top], [cx + w / 2 + 4, bot]], B.wire, 3);
      // плунжер с клапаном
      B.rect(ctx, cx - w / 2 + 2, plY, w - 4, 30, { fill: B.steel, stroke: null });
      B.line(ctx, [[cx, plY], [cx, top - 20]], B.steel, 5);
      B.circle(ctx, cx, plY + 15 + (up ? 0 : -10), 8, { fill: up ? B.bad : B.ok, stroke: null });
      // всасывающий клапан
      B.line(ctx, [[cx - w / 2, sv], [cx - 14, sv]], B.wire, 4); B.line(ctx, [[cx + 14, sv], [cx + w / 2, sv]], B.wire, 4);
      B.circle(ctx, cx, sv - (up ? 12 : 0), 10, { fill: up ? B.ok : B.bad, stroke: null });
      if (up) B.arrow(ctx, cx, bot + 30, cx, sv + 4, B.oil, 3, 9);
      B.text(ctx, "нагнетательный", cx + w / 2 + 14, plY + 20, { size: 12, color: up ? B.bad : B.ok });
      B.text(ctx, "всасывающий", cx + w / 2 + 14, sv, { size: 12, color: up ? B.ok : B.bad });
      B.text(ctx, up ? "ХОД ВВЕРХ" : "ХОД ВНИЗ", cx, 40, { align: "center", weight: 800, color: B.accent });
      const A = Math.PI * (v.D / 10) ** 2 / 4, V = A * v.S * 100 / 1000;
      K.readout(ctx, 500, 70, [["A = πD²/4", f(A, 2) + " см²"], ["V = A·S", f(V, 2) + " л"], ["V·α", f(V * v.a, 2) + " л", B.accent]], { w: 260, title: "ЗА ОДИН ХОД" });
      B.text(ctx, "зелёный — открыт, красный — закрыт", 500, 200, { size: 12, color: B.dim });
      B.end(ctx);
    },
  };

  FIG["rod_pump.loads"] = {
    w: 800, h: 420,
    caption: "На ходе вверх головка держит штанги (облегчённые жидкостью) и весь столб жидкости над плунжером.",
    controls: [
      { k: "L", label: "Глубина подвески L", unit: "м", min: 500, max: 2500, step: 100, value: 1500 },
      { k: "d", label: "Диаметр штанг d", unit: "мм", min: 16, max: 25, step: 1, value: 22 },
      { k: "D", label: "Диаметр плунжера D", unit: "мм", min: 28, max: 95, step: 1, value: 44 },
      { k: "rho", label: "Плотность жидкости", unit: "кг/м³", min: 800, max: 1200, step: 50, value: 950 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      const As = Math.PI * (v.d / 1000) ** 2 / 4, Ap = Math.PI * (v.D / 1000) ** 2 / 4;
      const Pr = 7850 * As * v.L * G / 1e3, Pb = Pr * (1 - v.rho / 7850), Pf = v.rho * G * v.L * (Ap - As) / 1e3;
      const depth = 60 + v.L / 2500 * 300;
      ctx.fillStyle = OILC; ctx.fillRect(110, 60, 60, depth - 60);
      B.line(ctx, [[106, 40], [106, depth + 30]], B.wire, 2); B.line(ctx, [[174, 40], [174, depth + 30]], B.wire, 2);
      B.line(ctx, [[140, 30], [140, depth]], B.steel, 2 + v.d / 8);
      B.rect(ctx, 114, depth, 52, 18, { fill: B.steel, stroke: null });
      B.text(ctx, `L = ${f(v.L, 0)} м`, 186, depth + 12, { size: 12, mono: true });
      B.arrow(ctx, 140, 60, 140, 20, B.accent, 3, 10);
      const sc = 380 / 120;
      K.bar(ctx, 270, 100, 380, Pr / 120, B.steel, `Штанги в воздухе ${f(Pr, 1)} кН`);
      K.bar(ctx, 270, 160, 380, Pb / 120, B.wire, `Штанги в жидкости ${f(Pb, 1)} кН`);
      K.bar(ctx, 270, 220, 380, Pf / 120, B.oil, `Столб жидкости ${f(Pf, 1)} кН`);
      K.bar(ctx, 270, 280, 380, (Pb + Pf) / 120, B.accent, `Ход вверх: P_max ≈ ${f(Pb + Pf, 1)} кН`);
      K.bar(ctx, 270, 340, 380, Pb / 120, B.water, `Ход вниз: P_min ≈ ${f(Pb, 1)} кН`);
      B.text(ctx, "шкала 0–120 кН, без динамики", 270, 380, { size: 11, color: B.dim });
      void sc;
      B.end(ctx);
    },
  };

  FIG["rod_pump.hooke"] = {
    w: 800, h: 420,
    caption: "Динамограмма — нагрузка на головку в зависимости от её хода. Пока штанги растягиваются, плунжер стоит — ход «съедается».",
    controls: [
      { k: "Pf", label: "Нагрузка от жидкости P_ж", unit: "кН", min: 5, max: 40, step: 1, value: 18 },
      { k: "L", label: "Длина колонны L", unit: "м", min: 500, max: 2500, step: 100, value: 1500 },
      { k: "d", label: "Диаметр штанг d", unit: "мм", min: 16, max: 25, step: 1, value: 22 },
      { k: "S", label: "Ход головки S", unit: "м", min: 1.5, max: 4, step: 0.5, value: 3 },
    ],
    draw(ctx, W, H, t, v, s, dt) {
      B.begin(ctx, W, H, this.w, this.h);
      const E = 2.1e11, As = Math.PI * (v.d / 1000) ** 2 / 4, At = 11.7e-4;
      const lam = v.Pf * 1e3 * v.L / E * (1 / As + 1 / At), Sp = Math.max(0, v.S - lam);
      const P0 = 20; // вес штанг в жидкости, условно
      const ox = 80, oy = 340, gw = 440, gh = 260, Smax = 4.2, Pmax = 70;
      K.axes(ctx, ox, oy, gw, gh, "ход, м", "P, кН");
      const X = (x) => ox + x / Smax * gw, Y = (P) => oy - P / Pmax * gh;
      const poly = [[0, P0], [lam, P0 + v.Pf], [v.S, P0 + v.Pf], [v.S - lam, P0], [0, P0]];
      ctx.fillStyle = "rgba(255,138,61,0.15)"; ctx.beginPath(); poly.forEach(([x, P], i) => (i ? ctx.lineTo(X(x), Y(P)) : ctx.moveTo(X(x), Y(P)))); ctx.fill();
      B.line(ctx, poly.map(([x, P]) => [X(x), Y(P)]), B.accent, 2.5);
      B.line(ctx, [[X(0), Y(P0 + v.Pf) - 18], [X(lam), Y(P0 + v.Pf) - 18]], B.bad, 2);
      B.text(ctx, "λ", X(lam / 2), Y(P0 + v.Pf) - 24, { align: "center", mono: true, weight: 700, color: B.bad });
      B.line(ctx, [[X(lam), Y(P0) + 22], [X(v.S), Y(P0) + 22]], B.ok, 2);
      B.text(ctx, "S_пл", X((lam + v.S) / 2), Y(P0) + 38, { align: "center", mono: true, weight: 700, color: B.ok });
      [0, 1, 2, 3, 4].forEach((x) => B.text(ctx, String(x), X(x), oy + 18, { size: 11, mono: true, align: "center", color: B.dim }));
      // точка по циклу
      const u = ((t * 0.2) % 1) * 4, seg = Math.floor(u), q = u - seg;
      const a = poly[seg], b = poly[seg + 1];
      B.circle(ctx, X(B.lerp(a[0], b[0], q)), Y(B.lerp(a[1], b[1], q)), 7, { fill: B.gas, stroke: null });
      K.readout(ctx, 550, 60, [["λ = P·L/E·(1/A_шт+1/A_тр)", ""], ["λ", f(lam, 3) + " м", B.bad], ["S_пл = S − λ", f(Sp, 2) + " м", B.ok], ["потеря хода", f(lam / v.S * 100, 0) + " %"]], { w: 230, title: "ЗАКОН ГУКА" });
      B.text(ctx, "A_тр = 11,7 см²; вес штанг условно 20 кН", 550, 200, { size: 11, color: B.dim });
      B.end(ctx);
    },
  };

  FIG["rod_pump.full"] = { full: "rod_pump", caption: "Станок-качалка, насос в скважине и динамограмма вместе." };
})();
