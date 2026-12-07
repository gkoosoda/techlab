/* ДВС: кривошипно-шатунный механизм, молекулы газа (МКТ) и pV-диаграмма цикла Отто. */
DRAW.engine = {
  caption: "Скорость молекул ∝ √T — смотрите, как газ «разогревается» при сжатии",
  draw(ctx, W, H, t, p, r, s) {
    const B = BP; B.begin(ctx, W, H);
    const G = 1.4;
    const cyc = (t * 0.35) % 1;                  // доля цикла 0..1 (= 720°)
    const th = cyc * 4 * Math.PI;                // угол коленвала
    const stroke = 1, crank = 0.5, rod = 1.7;
    const xpos = crank * Math.cos(th) + Math.sqrt(rod * rod - (crank * Math.sin(th)) ** 2); // от оси
    const top = crank + rod, frac = (top - xpos) / stroke;                                // 0 — ВМТ, 1 — НМТ
    const Vc = r.Vc, V1 = r.V1, V = Vc + (V1 - Vc) * frac;
    const phase = Math.floor(cyc * 4);           // 0 впуск, 1 сжатие, 2 рабочий ход, 3 выпуск
    let T, P;
    const p1 = p.p1;
    if (phase === 0) { T = p.T1; P = p1; }
    else if (phase === 1) { T = p.T1 * Math.pow(V1 / V, G - 1); P = p1 * Math.pow(V1 / V, G); }
    else if (phase === 2) { T = r.T3 * Math.pow(Vc / V, G - 1); P = r.p3 * Math.pow(Vc / V, G); }
    else { T = B.lerp(r.T4, p.T1 + 300, frac < 0.5 ? 0 : 1 - frac); P = p1 * 1.05; }
    // геометрия цилиндра
    const cx = 200, cylTop = 70, bore = 90 + (p.D - 60) * 1.2;
    const headH = 40 * (1 / (p.eps - 1)) * 9;   // камера сгорания
    const cr = 75 * (p.S / 100), rodL = 165;     // кривошип и шатун в пикселях
    const crankCy = cylTop + headH + 20 + cr + rodL;
    const pinX = cx + cr * Math.sin(th), pinY = crankCy - cr * Math.cos(th);
    const pistonY = pinY - Math.sqrt(rodL * rodL - (pinX - cx) ** 2) - 20;
    B.rect(ctx, cx - bore / 2 - 8, cylTop, bore + 16, headH + 150 + 34, { fill: null, lw: 3 });
    // клапаны
    const inOpen = phase === 0, exOpen = phase === 3;
    B.line(ctx, [[cx - bore / 4, cylTop - 30], [cx - bore / 4, cylTop + (inOpen ? 12 : 0)]], inOpen ? B.water : B.dim, 4);
    B.line(ctx, [[cx + bore / 4, cylTop - 30], [cx + bore / 4, cylTop + (exOpen ? 12 : 0)]], exOpen ? B.accent : B.dim, 4);
    B.text(ctx, "впуск", cx - bore / 4, cylTop - 36, { size: 11, align: "center", color: inOpen ? B.water : B.dim, mono: true });
    B.text(ctx, "выпуск", cx + bore / 4, cylTop - 36, { size: 11, align: "center", color: exOpen ? B.accent : B.dim, mono: true });
    // газ
    const heat = B.clamp((T - 250) / 2800, 0, 1);
    ctx.fillStyle = `rgba(${Math.round(60 + 195 * heat)},${Math.round(120 + 40 * heat)},${Math.round(200 - 150 * heat)},0.25)`;
    ctx.fillRect(cx - bore / 2, cylTop, bore, pistonY - cylTop);
    // молекулы
    if (!s.mol) { s.mol = []; for (let i = 0; i < 46; i++) s.mol.push({ x: Math.random(), y: Math.random(), a: Math.random() * 6.28 }); }
    const vr = Math.sqrt(3 * 8.314 * T / 0.029);
    const spd = vr / 500 * 0.012;
    const gasH = pistonY - cylTop;
    s.mol.forEach((m) => {
      m.x += Math.cos(m.a) * spd; m.y += Math.sin(m.a) * spd * (120 / Math.max(gasH, 20));
      if (m.x < 0) { m.x = -m.x; m.a = Math.PI - m.a; } if (m.x > 1) { m.x = 2 - m.x; m.a = Math.PI - m.a; }
      if (m.y < 0) { m.y = -m.y; m.a = -m.a; } if (m.y > 1) { m.y = 2 - m.y; m.a = -m.a; }
      B.circle(ctx, cx - bore / 2 + 5 + m.x * (bore - 10), cylTop + 4 + m.y * (gasH - 8), 2.6, { fill: phase === 3 || phase === 2 ? B.gas : "#CFE6FF", stroke: null });
    });
    // искра
    if (phase === 2 && frac < 0.08) { B.circle(ctx, cx, cylTop + 6, 16, { fill: "rgba(255,210,122,0.85)", stroke: null }); }
    B.line(ctx, [[cx, cylTop - 18], [cx, cylTop + 4]], B.gas, 3);
    // поршень, шатун, кривошип
    B.rect(ctx, cx - bore / 2, pistonY, bore, 34, { fill: B.steel, stroke: null });
    B.line(ctx, [[cx, pistonY + 20], [pinX, pinY]], B.wire, 6);
    B.circle(ctx, cx, crankCy, cr + 14, { fill: "rgba(156,201,255,0.06)" });
    B.line(ctx, [[cx, crankCy], [pinX, pinY]], B.accent, 8);
    B.circle(ctx, pinX, pinY, 5, { fill: B.bg });
    const names = ["1. Впуск", "2. Сжатие", "3. Рабочий ход", "4. Выпуск"];
    B.text(ctx, names[phase], 30, 486, { weight: 700, size: 16, color: phase === 2 ? B.gas : B.ink });
    // показания МКТ
    B.label(ctx, `T = ${B.fmt(T, 0)} К`, 330, 110, heat > 0.25 ? B.gas : B.ink);
    B.label(ctx, `p = ${B.fmt(P, 2)} МПа`, 330, 140);
    B.label(ctx, `v кв = ${B.fmt(vr, 0)} м/с`, 330, 170, B.water);
    B.label(ctx, `E = ${B.fmt(1.5 * 1.380649e-23 * T * 1e21, 2)}·10⁻²¹ Дж`, 330, 200);
    if (r.knock) B.text(ctx, "ДЕТОНАЦИЯ: T₂ выше предела", 330, 240, { color: B.bad, weight: 800, size: 14 });
    // pV-диаграмма
    const ox = 545, oy = 430, w = 200, h = 290;
    const pmax = Math.max(r.p3, 1) * 1.08;
    const X = (v) => ox + (v - 0) / (V1 * 1.05) * w, Y = (pp) => oy - pp / pmax * h;
    B.line(ctx, [[ox, oy - h - 10], [ox, oy], [ox + w + 10, oy]], B.dim, 1.5);
    B.text(ctx, "p, МПа", ox - 4, oy - h - 16, { size: 12, mono: true, color: B.dim });
    B.text(ctx, "V", ox + w + 14, oy + 4, { size: 12, mono: true, color: B.dim });
    ctx.fillStyle = "rgba(255,138,61,0.14)";
    ctx.beginPath(); r.diagram.forEach((d, i) => (i ? ctx.lineTo(X(d.V), Y(d.exp)) : ctx.moveTo(X(d.V), Y(d.exp))));
    [...r.diagram].reverse().forEach((d) => ctx.lineTo(X(d.V), Y(d.comp))); ctx.closePath(); ctx.fill();
    B.line(ctx, r.diagram.map((d) => [X(d.V), Y(d.comp)]), B.water, 2);
    B.line(ctx, r.diagram.map((d) => [X(d.V), Y(d.exp)]), B.accent, 2);
    B.line(ctx, [[X(Vc), Y(r.p2)], [X(Vc), Y(r.p3)]], B.gas, 2);
    B.line(ctx, [[X(V1), Y(r.p4)], [X(V1), Y(p1)]], B.dim, 2);
    [["1", V1, p1, 12], ["2", Vc, r.p2, -14], ["3", Vc, r.p3, -14], ["4", V1, r.p4, -8]].forEach(([n, v, pp, dy]) => B.text(ctx, n, X(v) + (dy < 0 ? -12 : 6), Y(pp) + (dy > 0 ? dy : -4), { size: 12, mono: true, weight: 700 }));
    B.circle(ctx, X(V), Y(Math.min(P, pmax)), 6, { fill: B.gas, stroke: null });
    B.text(ctx, "Площадь = работа цикла", ox + w / 2, oy + 28, { size: 12, align: "center", color: B.dim });
    B.text(ctx, `η Отто = ${B.fmt(r.eta_t * 100, 1)}%`, ox + w / 2, oy + 48, { size: 13, align: "center", mono: true, weight: 700, color: B.accent });
    B.end(ctx);
  },
};
