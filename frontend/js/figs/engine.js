/* Схемы урока «ДВС». */
(function () {
  const B = BP, K = FIGKIT, f = K.f, kB = 1.380649e-23;

  function heatColor(T, a = 0.3) {
    const h = B.clamp((T - 250) / 2600, 0, 1);
    return `rgba(${Math.round(60 + 195 * h)},${Math.round(130 + 30 * h)},${Math.round(210 - 160 * h)},${a})`;
  }
  // молекулы в прямоугольнике; скорость ∝ √T
  function molecules(ctx, s, x, y, w, h, T, n, dt, onHit) {
    if (!s.mol || s.mol.length !== n) { s.mol = []; for (let i = 0; i < n; i++) s.mol.push({ x: Math.random(), y: Math.random(), a: Math.random() * 6.283 }); }
    const sp = Math.sqrt(T / 300) * 0.35 * (dt || 0);
    s.mol.forEach((m) => {
      m.x += Math.cos(m.a) * sp; m.y += Math.sin(m.a) * sp * (w / Math.max(h, 20));
      if (m.x < 0) { m.x = -m.x; m.a = Math.PI - m.a; onHit && onHit("l", m); } if (m.x > 1) { m.x = 2 - m.x; m.a = Math.PI - m.a; onHit && onHit("r", m); }
      if (m.y < 0) { m.y = -m.y; m.a = -m.a; onHit && onHit("t", m); } if (m.y > 1) { m.y = 2 - m.y; m.a = -m.a; onHit && onHit("b", m); }
      B.circle(ctx, x + 4 + m.x * (w - 8), y + 4 + m.y * (h - 8), 2.6, { fill: "#DDEEFF", stroke: null });
    });
  }

  FIG["engine.crank"] = {
    w: 800, h: 420,
    caption: "Поверните коленвал. Точка на графике справа показывает положение поршня.",
    controls: [
      { k: "a", label: "Угол поворота коленвала", unit: "°", min: 0, max: 360, step: 5, value: 60 },
      { k: "S", label: "Ход поршня S", unit: "мм", min: 60, max: 100, step: 5, value: 80 },
      { k: "D", label: "Диаметр D", unit: "мм", min: 60, max: 100, step: 5, value: 80 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      const th = v.a * Math.PI / 180, cr = v.S * 0.75, rod = 150, cx = 200, crankY = 340;
      const bore = v.D * 1.3, top = crankY - cr - rod - 60;
      const pin = [cx + cr * Math.sin(th), crankY - cr * Math.cos(th)];
      const py = pin[1] - Math.sqrt(rod * rod - (pin[0] - cx) ** 2);
      const tdc = crankY - cr - rod, bdc = crankY + cr - rod;
      ctx.fillStyle = "rgba(63,167,214,0.18)"; ctx.fillRect(cx - bore / 2, top, bore, py - 24 - top);
      ctx.fillStyle = "rgba(255,138,61,0.16)"; ctx.fillRect(cx - bore / 2, tdc - 24, bore, bdc - tdc);
      B.line(ctx, [[cx - bore / 2 - 6, top], [cx - bore / 2 - 6, bdc + 20]], B.wire, 3);
      B.line(ctx, [[cx + bore / 2 + 6, top], [cx + bore / 2 + 6, bdc + 20]], B.wire, 3);
      B.line(ctx, [[cx - bore / 2 - 6, top], [cx + bore / 2 + 6, top]], B.wire, 3);
      B.rect(ctx, cx - bore / 2, py - 24, bore, 30, { fill: B.steel, stroke: null });
      B.line(ctx, [[cx, py - 6], pin], B.wire, 7);
      B.circle(ctx, cx, crankY, cr + 12, { fill: "rgba(156,201,255,0.05)" });
      B.line(ctx, [[cx, crankY], pin], B.accent, 9);
      B.circle(ctx, cx, crankY, 6, { fill: B.bg }); B.circle(ctx, pin[0], pin[1], 5, { fill: B.bg });
      [[tdc - 24, "ВМТ"], [bdc - 24, "НМТ"]].forEach(([y, n]) => { B.line(ctx, [[cx + bore / 2 + 14, y], [cx + bore / 2 + 50, y]], B.dim, 1.5, [4, 3]); B.text(ctx, n, cx + bore / 2 + 56, y + 4, { size: 12, mono: true, color: B.dim }); });
      B.text(ctx, "S", cx - bore / 2 - 30, (tdc + bdc) / 2 - 20, { mono: true, weight: 700, color: B.accent });
      // график положения поршня
      const ox = 430, oy = 330, gw = 340, gh = 200;
      K.axes(ctx, ox, oy, gw, gh, "угол, °", "ход от ВМТ");
      const pos = (deg) => { const a = deg * Math.PI / 180, x = cr * Math.sin(a), y = -cr * Math.cos(a); return (crankY + y - Math.sqrt(rod * rod - x * x) - tdc) / (2 * cr); };
      const pts = []; for (let d = 0; d <= 360; d += 5) pts.push([ox + d / 360 * gw, oy - pos(d) * gh]);
      B.line(ctx, pts, B.water, 2.5);
      B.circle(ctx, ox + v.a / 360 * gw, oy - pos(v.a) * gh, 7, { fill: B.accent, stroke: null });
      const Vh = Math.PI * (v.D / 10) ** 2 / 4 * v.S / 10;
      K.readout(ctx, 430, 30, [["V_h = πD²/4·S", f(Vh, 0) + " см³", B.accent], ["4 цилиндра", f(Vh * 4 / 1000, 2) + " л"]], { w: 340 });
      B.end(ctx);
    },
  };

  FIG["engine.gas"] = {
    w: 800, h: 400,
    caption: "Каждая вспышка на стенке — удар молекулы. Удары складываются в давление.",
    controls: [
      { k: "T", label: "Температура T", unit: "К", min: 100, max: 3000, step: 100, value: 300 },
      { k: "N", label: "Число молекул (концентрация)", unit: "", min: 20, max: 160, step: 20, value: 60 },
    ],
    draw(ctx, W, H, t, v, s, dt) {
      B.begin(ctx, W, H, this.w, this.h);
      const x = 60, y = 50, w = 380, h = 300;
      ctx.fillStyle = heatColor(v.T, 0.22); ctx.fillRect(x, y, w, h);
      B.rect(ctx, x, y, w, h, { lw: 3 });
      s.hits = s.hits || [];
      s.rate = s.rate || 0;
      let cnt = 0;
      molecules(ctx, s, x, y, w, h, v.T, v.N, dt, (side, m) => {
        cnt++;
        const px = side === "l" ? x : side === "r" ? x + w : x + 4 + m.x * (w - 8);
        const py = side === "t" ? y : side === "b" ? y + h : y + 4 + m.y * (h - 8);
        s.hits.push({ x: px, y: py, life: 1 });
      });
      s.rate = s.rate * 0.97 + (dt ? cnt / dt : 0) * 0.03;
      s.hits = s.hits.filter((p) => (p.life -= (dt || 0) * 3) > 0);
      s.hits.forEach((p) => B.circle(ctx, p.x, p.y, 6 * p.life + 1, { fill: `rgba(255,138,61,${p.life})`, stroke: null }));
      const vr = Math.sqrt(3 * 8.314 * v.T / 0.029), E = 1.5 * kB * v.T;
      const prel = v.N * v.T / (60 * 300);
      K.readout(ctx, 480, 60, [
        ["v = √(3RT/M)", f(vr, 0) + " м/с", B.water],
        ["E = 3/2·kT", f(E * 1e21, 2) + "·10⁻²¹ Дж"],
        ["ударов в секунду", f(s.rate, 0)],
        ["p = nkT (отн.)", f(prel, 2) + " p₀", B.accent],
      ], { w: 290, title: "ВОЗДУХ, M = 0,029 кг/моль" });
      B.text(ctx, "p₀ — давление при 300 К и 60 молекулах", 480, 210, { size: 12, color: B.dim });
      B.end(ctx);
    },
  };

  FIG["engine.compress"] = {
    w: 800, h: 420,
    caption: "Сжимайте газ ползунком. Когда T₂ выше предела детонации, смесь вспыхивает сама.",
    controls: [
      { k: "e", label: "Степень сжатия ε", unit: "", min: 1, max: 14, step: 0.5, value: 8 },
      { k: "oct", label: "Октановое число", unit: "", min: 80, max: 100, step: 1, value: 95 },
    ],
    draw(ctx, W, H, t, v, s, dt) {
      B.begin(ctx, W, H, this.w, this.h);
      const T1 = 300, T = T1 * v.e ** 0.4, p = 0.1 * v.e ** 1.4, Tk = 700 + 4 * (v.oct - 80), knock = T > Tk;
      const x = 80, w = 170, top = 50, full = 300, gh = full / v.e;
      ctx.fillStyle = knock && Math.sin(t * 30) > 0 ? "rgba(255,107,90,0.5)" : heatColor(T, 0.3);
      ctx.fillRect(x, top, w, gh);
      B.line(ctx, [[x - 4, top - 4], [x - 4, top + full + 40]], B.wire, 3);
      B.line(ctx, [[x + w + 4, top - 4], [x + w + 4, top + full + 40]], B.wire, 3);
      B.line(ctx, [[x - 4, top - 4], [x + w + 4, top - 4]], B.wire, 3);
      molecules(ctx, s, x, top, w, gh, T, 40, dt);
      B.rect(ctx, x, top + gh, w, 26, { fill: B.steel, stroke: null });
      B.line(ctx, [[x + w / 2, top + gh + 26], [x + w / 2, top + gh + 80]], B.steel, 8);
      // график T(ε)
      const ox = 340, oy = 360, gw = 240, gh2 = 290, Tmax = 1000;
      K.axes(ctx, ox, oy, gw, gh2, "ε", "T₂, К");
      const X = (e) => ox + (e - 1) / 13 * gw, Y = (TT) => oy - (TT - 250) / (Tmax - 250) * gh2;
      const pts = []; for (let e = 1; e <= 14; e += 0.25) pts.push([X(e), Y(T1 * e ** 0.4)]);
      B.line(ctx, pts, B.accent, 2.5);
      B.line(ctx, [[ox, Y(Tk)], [ox + gw, Y(Tk)]], B.bad, 1.5, [6, 4]);
      B.text(ctx, "предел детонации", ox + gw, Y(Tk) - 6, { size: 11, align: "right", color: B.bad });
      B.circle(ctx, X(v.e), Y(T), 7, { fill: knock ? B.bad : B.accent, stroke: null });
      K.readout(ctx, 600, 50, [
        ["T₂", f(T, 0) + " К", knock ? B.bad : B.accent],
        ["p₂", f(p, 2) + " МПа"],
        ["T дет.", f(Tk, 0) + " К", B.bad],
      ], { w: 185, title: "T₁ = 300 К, p₁ = 0,1 МПа" });
      B.text(ctx, "T₂ = T₁·ε^0,4", 600, 180, { mono: true, size: 12, color: B.dim });
      B.text(ctx, "p₂ = p₁·ε^1,4", 600, 198, { mono: true, size: 12, color: B.dim });
      if (knock) B.text(ctx, "ДЕТОНАЦИЯ", 600, 236, { weight: 800, size: 18, color: B.bad });
      B.end(ctx);
    },
  };

  FIG["engine.otto"] = {
    w: 800, h: 420,
    caption: "Площадь петли — работа за цикл. Точка обходит цикл: 1→2 сжатие, 2→3 вспышка, 3→4 расширение.",
    controls: [
      { k: "e", label: "Степень сжатия ε", unit: "", min: 4, max: 14, step: 1, value: 9 },
      { k: "Q", label: "Теплота вспышки Q", unit: "Дж", min: 200, max: 1200, step: 100, value: 700 },
    ],
    draw(ctx, W, H, t, v) {
      B.begin(ctx, W, H, this.w, this.h);
      const g = 1.4, V1 = 500e-6, Vc = V1 / v.e, p1 = 0.1e6, T1 = 300;
      const m = p1 * V1 / (287 * T1), T2 = T1 * v.e ** 0.4, p2 = p1 * v.e ** g;
      const T3 = T2 + v.Q / (m * 718), p3 = p2 * T3 / T2, p4 = p3 / v.e ** g;
      const eta = 1 - v.e ** (1 - g), Wc = eta * v.Q;
      const ox = 80, oy = 370, gw = 420, gh = 320, pm = 16e6;
      K.axes(ctx, ox, oy, gw, gh, "V", "p");
      const X = (V) => ox + V / (V1 * 1.08) * gw, Y = (p) => oy - Math.min(p, pm) / pm * gh;
      const comp = [], exp = [];
      for (let j = 0; j <= 40; j++) { const V = Vc + (V1 - Vc) * j / 40; comp.push([X(V), Y(p1 * (V1 / V) ** g)]); exp.push([X(V), Y(p4 * (V1 / V) ** g)]); }
      ctx.fillStyle = "rgba(255,138,61,0.18)"; ctx.beginPath();
      exp.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); [...comp].reverse().forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill();
      B.line(ctx, comp, B.water, 2.5); B.line(ctx, exp, B.accent, 2.5);
      B.line(ctx, [[X(Vc), Y(p2)], [X(Vc), Y(p3)]], B.gas, 2.5); B.line(ctx, [[X(V1), Y(p4)], [X(V1), Y(p1)]], B.dim, 2.5);
      [["1", V1, p1, 8, 16], ["2", Vc, p2, -18, 4], ["3", Vc, p3, -18, 4], ["4", V1, p4, 8, -4]].forEach(([n, V, p, dx, dy]) => B.text(ctx, n, X(V) + dx, Y(p) + dy, { mono: true, weight: 700 }));
      // бегущая точка
      const u = (t * 0.25) % 1; let pt;
      if (u < 0.35) { const V = V1 - (V1 - Vc) * (u / 0.35); pt = [X(V), Y(p1 * (V1 / V) ** g)]; }
      else if (u < 0.45) { const k = (u - 0.35) / 0.1; pt = [X(Vc), Y(p2 + (p3 - p2) * k)]; }
      else if (u < 0.85) { const V = Vc + (V1 - Vc) * ((u - 0.45) / 0.4); pt = [X(V), Y(p4 * (V1 / V) ** g)]; }
      else { const k = (u - 0.85) / 0.15; pt = [X(V1), Y(p4 + (p1 - p4) * k)]; }
      B.circle(ctx, pt[0], pt[1], 7, { fill: B.gas, stroke: null });
      if (p3 > pm) B.text(ctx, "p₃ за пределом графика", ox + 10, oy - gh + 16, { size: 12, color: B.dim });
      K.readout(ctx, 540, 60, [
        ["η = 1 − ε^−0,4", f(eta * 100, 1) + " %", B.accent],
        ["W = η·Q", f(Wc, 0) + " Дж", B.accent],
        ["p₃", f(p3 / 1e6, 1) + " МПа"],
        ["T₃", f(T3, 0) + " К"],
      ], { w: 230, title: "ЦИКЛ ОТТО" });
      B.end(ctx);
    },
  };

  FIG["engine.full"] = { full: "engine", caption: "Четыре такта, молекулы газа и pV-диаграмма — всё синхронно." };
})();
