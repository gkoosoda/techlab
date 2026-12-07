/* Шестерённый насос: две шестерни переносят жидкость во впадинах вдоль корпуса. */
DRAW.gear_pump = {
  caption: "Жидкость переносится во впадинах зубьев по краю корпуса",
  draw(ctx, W, H, t, p, r, s) {
    const B = BP; B.begin(ctx, W, H);
    const z = Math.round(p.z);
    const R = 70 + Math.min(p.m, 6) * 8;                 // радиус шестерни в пикселях
    const cx = 330, cy = 250, cx1 = cx - R * 0.92, cx2 = cx + R * 0.92;
    s.a = (s.a || 0) + 0.02 * (p.n / 1450);
    const a = s.a;
    // корпус
    ctx.strokeStyle = B.wire; ctx.lineWidth = 3; ctx.fillStyle = "rgba(232,178,58,0.18)";
    ctx.beginPath(); ctx.arc(cx1, cy, R + 6, Math.PI * 0.5, Math.PI * 1.5); ctx.arc(cx2, cy, R + 6, -Math.PI * 0.5, Math.PI * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    // каналы
    B.rect(ctx, cx - 30, cy - R - 90, 60, 84, { fill: "rgba(63,167,214,0.35)" });
    B.rect(ctx, cx - 30, cy + R + 6, 60, 84, { fill: "rgba(255,138,61,0.35)" });
    B.text(ctx, "всасывание", cx, cy - R - 98, { align: "center", color: B.water, mono: true, size: 13 });
    B.text(ctx, `нагнетание · ${B.fmt(p.p, 1)} МПа`, cx, cy + R + 112, { align: "center", color: B.accent, mono: true, size: 13 });
    B.arrow(ctx, cx, cy - R - 80, cx, cy - R - 20, B.water, 3);
    B.arrow(ctx, cx, cy + R + 20, cx, cy + R + 80, B.accent, 3);
    // шестерни (вращаются навстречу)
    B.gear(ctx, cx1, cy, R, z, a, { depth: 0.2, stroke: B.accent });
    B.gear(ctx, cx2, cy, R, z, -a + Math.PI / z, { depth: 0.2 });
    // порции жидкости во впадинах вдоль корпуса
    for (let i = 0; i < z; i++) {
      const ang1 = a + (i + 0.84) / z * Math.PI * 2;
      const ang2 = -a + Math.PI / z + (i + 0.84) / z * Math.PI * 2;
      const c1 = Math.cos(ang1), c2 = Math.cos(ang2);
      if (c1 < -0.15) B.circle(ctx, cx1 + R * 0.9 * c1, cy + R * 0.9 * Math.sin(ang1), 5, { fill: B.oil, stroke: null });
      if (c2 > 0.15) B.circle(ctx, cx2 + R * 0.9 * c2, cy + R * 0.9 * Math.sin(ang2), 5, { fill: B.oil, stroke: null });
    }
    // утечка
    const leakShare = B.clamp(r.leak / Math.max(r.Q_th, 0.01), 0, 1);
    if (leakShare > 0.01) {
      for (let j = 0; j < 3; j++) {
        const yy = cy + R * 0.6 - ((t * 40 * leakShare * 4 + j * 30) % 90) * 1.3;
        B.circle(ctx, cx2 + R + 2, yy, 2.5, { fill: B.bad, stroke: null });
      }
      B.text(ctx, `утечки ${B.fmt(leakShare * 100, 1)}%`, cx2 + R + 16, cy, { color: B.bad, mono: true, size: 12 });
    }
    B.label(ctx, `Q = ${B.fmt(r.Q, 1)} л/мин`, 610, 60, B.oil);
    B.label(ctx, `q = ${B.fmt(r.q_cm3, 1)} см³/об`, 610, 90);
    B.label(ctx, `N = ${B.fmt(r.N_in, 2)} кВт`, 610, 120, B.accent);
    B.label(ctx, `u = ${B.fmt(r.u, 1)} м/с`, 610, 150, r.u > 8 ? B.bad : B.ink);
    B.label(ctx, `z = ${z}, m = ${B.fmt(p.m, 2)} мм`, 20, 60);
    // пульсация подачи
    const ox = 560, oy = 470, w = 150, h = 40;
    B.text(ctx, "подача во времени", ox, oy - h - 10, { size: 11, mono: true, color: B.dim });
    const pts = [];
    for (let x = 0; x <= w; x += 2) { const ph = ((x / w) * 4 + a * z / (Math.PI * 2)) % 1; pts.push([ox + x, oy - h / 2 - (r.pulsation / 100) * h * (Math.abs(ph - 0.5) - 0.25) * 2]); }
    B.line(ctx, pts, B.oil, 2);
    B.text(ctx, `пульсация ${B.fmt(r.pulsation, 0)}%`, ox, oy + 18, { size: 12, mono: true, color: r.pulsation > 20 ? B.bad : B.ink });
    B.end(ctx);
  },
};
