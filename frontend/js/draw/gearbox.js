/* Коробка передач: пара шестерён выбранной передачи и тяговая диаграмма. */
DRAW.gearbox = {
  caption: "Тяговая диаграмма: сила на колёсах для каждой передачи",
  gear: 0,
  controls() { return `<label>Передача <select id="gsel">${[1, 2, 3, 4, 5].map((g) => `<option value="${g - 1}">${g}-я</option>`).join("")}</select></label>`; },
  bind(root) { const sel = root.querySelector("#gsel"); sel.value = String(this.gear); sel.addEventListener("change", () => (this.gear = +sel.value)); },
  draw(ctx, W, H, t, p, r, s) {
    const B = BP; B.begin(ctx, W, H);
    const g = this.gear, gi = r.gears[g];
    const ratio = gi.i;
    // шестерни: ведущая (двигатель) и ведомая
    const rd = 70 / Math.sqrt(ratio) , rv = rd * ratio;
    const scale = Math.min(1, 120 / (rd + rv));
    const R1 = rd * scale * 1.4, R2 = rv * scale * 1.4;
    const cx1 = 70 + R1, cy = 250, cx2 = cx1 + R1 + R2 - 4;
    const z1 = Math.max(8, Math.round(R1 / 4)), z2 = Math.max(8, Math.round(z1 * ratio));
    s.a = (s.a || 0) + 0.04;
    const a1 = s.a, a2 = -a1 / ratio + Math.PI / z2;
    B.gear(ctx, cx1, cy, R1, z1, a1, { stroke: B.accent });
    B.gear(ctx, cx2, cy, R2, z2, a2);
    B.text(ctx, "от двигателя", cx1, cy + R1 + 24, { align: "center", size: 12, color: B.accent, mono: true });
    B.text(ctx, "к колёсам", cx2, cy + R2 + 24, { align: "center", size: 12, color: B.dim, mono: true });
    B.text(ctx, `${g + 1}-я передача · i = ${B.fmt(ratio, 2)}`, 40, 50, { weight: 700, size: 18 });
    B.text(ctx, `общая i·i₀ = ${B.fmt(ratio * p.i0, 2)}`, 40, 74, { size: 13, mono: true, color: B.dim });
    B.label(ctx, `v max ${B.fmt(gi.v_kmh, 0)} км/ч`, 40, 440);
    B.label(ctx, `F = ${B.fmt(gi.F_kN, 2)} кН`, 40, 470, B.accent);
    // тяговая диаграмма
    const ox = 440, oy = 430, w = 340, h = 360;
    const vmax = 260;
    const fmax = Math.max(...r.gears.map((x) => x.F_kN), r.F_grip_kN, 2) * 1.1;
    B.line(ctx, [[ox, oy - h], [ox, oy], [ox + w, oy]], B.dim, 1.5);
    B.text(ctx, "F, кН", ox - 6, oy - h - 8, { size: 12, mono: true, color: B.dim });
    B.text(ctx, "v, км/ч", ox + w, oy + 30, { size: 12, mono: true, color: B.dim, align: "right" });
    for (let v = 0; v <= vmax; v += 50) { const x = ox + v / vmax * w; B.text(ctx, String(v), x, oy + 16, { size: 11, mono: true, color: B.dim, align: "center" }); }
    for (let f = 0; f <= fmax; f += Math.ceil(fmax / 5)) { const y = oy - f / fmax * h; B.text(ctx, String(f), ox - 8, y + 4, { size: 11, mono: true, color: B.dim, align: "right" }); B.line(ctx, [[ox, y], [ox + w, y]], "rgba(156,201,255,0.08)", 1); }
    // предел сцепления
    const yg = oy - r.F_grip_kN / fmax * h;
    B.line(ctx, [[ox, yg], [ox + w, yg]], B.bad, 1.5, [6, 5]);
    B.text(ctx, "предел сцепления", ox + w - 4, yg - 6, { size: 11, color: B.bad, align: "right", mono: true });
    // сопротивление
    B.line(ctx, r.curve.map((c) => [ox + c.v / vmax * w, oy - c.R / fmax * h]).filter(([x, y]) => y > oy - h), B.water, 2);
    // кривые передач: при постоянном моменте сила постоянна до v_max передачи, далее ограничение мощностью
    const Pw = p.P * 0.9;                       // кВт на колёсах
    r.gears.forEach((gr, j) => {
      const x2 = ox + Math.min(gr.v_kmh, vmax) / vmax * w;
      const pts = [];
      const vs = Math.min(gr.v_kmh, vmax);
      for (let v = 0; v <= vs; v += 2) { const fpow = v > 1 ? Pw / (v / 3.6) : 1e9; pts.push([ox + v / vmax * w, oy - Math.min(gr.F_kN, fpow) / fmax * h]); }
      B.line(ctx, pts, j === g ? B.accent : B.wire, j === g ? 3.5 : 1.8);
      B.text(ctx, String(j + 1), Math.min(x2, ox + w) + 4, pts[pts.length - 1][1] - 4, { size: 12, mono: true, weight: 700, color: j === g ? B.accent : B.wire });
    });
    B.end(ctx);
  },
};
