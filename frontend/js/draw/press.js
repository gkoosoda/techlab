/* Гидравлический пресс: рычаг качает малый поршень, большой поднимает груз. */
DRAW.press = {
  caption: "Масло передаёт давление от малого поршня к большому",
  draw(ctx, W, H, t, p, r, s, dt) {
    const B = BP; B.begin(ctx, W, H);
    const d1 = B.clamp(p.d1 / 6, 0.13, 1) * 46 + 10;        // ширина малого цилиндра
    const d2 = B.clamp(p.d2 / 40, 0.08, 1) * 250 + 40;      // ширина большого
    const x1 = 210, x2 = 520, base = 400;
    // цикл качка: ход вниз (половина периода) и возврат
    const period = 1.6;
    s.lift = s.lift || 0; s.prevPh = s.prevPh || 0;
    const ph = (t % period) / period;
    const down = ph < 0.5 ? ph / 0.5 : 1 - (ph - 0.5) / 0.5;    // 0..1..0
    const goingDown = ph < 0.5;
    const maxLift = 150;
    if (r.can_lift && goingDown && dt > 0) s.lift += (r.h2_mm / 10) / (p.H || 1) * maxLift * (dt / (period / 2)) ;
    if (s.lift > maxLift) s.lift = 0;
    const lift = r.can_lift ? s.lift : 0;
    // бак и трубка
    B.rect(ctx, x1 - d1 / 2 - 6, 160, d1 + 12, base - 160, { fill: null });
    B.rect(ctx, x2 - d2 / 2 - 6, 140, d2 + 12, base - 140, { fill: null });
    ctx.fillStyle = "rgba(232,178,58,0.75)";
    const pist1 = 200 + down * 60;
    ctx.fillRect(x1 - d1 / 2, pist1 + 14, d1, base - pist1 - 14);
    const pist2 = 330 - lift;
    ctx.fillRect(x2 - d2 / 2, pist2 + 18, d2, base - pist2 - 18);
    ctx.fillRect(x1, base, x2 - x1, 26);
    B.rect(ctx, x1 - d1 / 2 - 6, base, x2 - x1 + d1 / 2 + d2 / 2 + 12, 32, { fill: null });
    // клапан
    const open = goingDown;
    B.circle(ctx, (x1 + x2) / 2, base + 13, 7, { fill: open ? B.ok : B.bad, stroke: null });
    B.text(ctx, open ? "клапан открыт" : "клапан закрыт", (x1 + x2) / 2, base + 52, { size: 12, align: "center", color: B.dim, mono: true });
    // поршни
    B.rect(ctx, x1 - d1 / 2, pist1, d1, 14, { fill: B.steel, stroke: null });
    B.rect(ctx, x2 - d2 / 2, pist2, d2, 18, { fill: B.steel, stroke: null });
    // шток малого поршня и рычаг
    B.line(ctx, [[x1, pist1], [x1, pist1 - 50]], B.steel, 5);
    const px = x1 - 30, py = pist1 - 50;
    const ang = -0.35 + down * 0.5;
    const L = 40 + p.k * 14;
    B.line(ctx, [[px - 10, py], [x1 + L * Math.cos(ang), py + L * Math.sin(ang)]], B.wire, 6);
    B.circle(ctx, px - 10, py, 5, { fill: B.bg });
    const hx = x1 + L * Math.cos(ang), hy = py + L * Math.sin(ang);
    B.arrow(ctx, hx, hy - 70, hx, hy - 8, B.accent, 3);
    B.label(ctx, `F руки = ${B.fmt(p.Fh, 0)} Н`, hx + 10, hy - 50, B.accent);
    // груз
    const loadW = Math.min(d2 + 30, 220), loadH = 30 + Math.min(p.m / 60000, 1) * 50;
    B.rect(ctx, x2 - loadW / 2, pist2 - loadH, loadW, loadH, { fill: "rgba(156,201,255,0.15)" });
    B.text(ctx, `${B.fmt(p.m, 0)} кг`, x2, pist2 - loadH / 2 + 5, { align: "center", weight: 700, mono: true });
    B.arrow(ctx, x2 + loadW / 2 + 30, pist2 + 40, x2 + loadW / 2 + 30, pist2 - 40, r.can_lift ? B.ok : B.bad, 3);
    B.label(ctx, `F₂ = ${B.fmt(r.F2_kN, 1)} кН`, x2 + loadW / 2 + 42, pist2, r.can_lift ? B.ok : B.bad);
    B.label(ctx, `p = ${B.fmt(r.p_MPa, 2)} МПа`, 600, 40, B.oil);
    B.label(ctx, `выигрыш ×${B.fmt(r.gain, 0)}`, 600, 70);
    B.label(ctx, `h₂ = ${B.fmt(r.h2_mm, 2)} мм/качок`, 600, 100);
    if (!r.can_lift) B.text(ctx, "Силы не хватает: груз не поднимается", 400, 488, { align: "center", color: B.bad, weight: 700, size: 15 });
    else B.text(ctx, `${r.strokes} качков до высоты ${B.fmt(p.H, 1)} см`, 400, 488, { align: "center", color: B.ink, weight: 600, size: 15 });
    B.end(ctx);
  },
};
