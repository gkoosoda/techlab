/* Штанговый насос: станок-качалка, колонна штанг, клапаны и динамограмма. */
DRAW.rod_pump = {
  caption: "Ход вверх: всасывающий клапан открыт, плунжер поднимает жидкость",
  draw(ctx, W, H, t, p, r, s) {
    const B = BP; B.begin(ctx, W, H);
    const w = t * 2 * Math.PI * (p.n / 60) * 0.6;      // замедленная анимация
    const ang = w % (2 * Math.PI);
    const x = (1 - Math.cos(ang)) / 2;                 // положение устьевого штока 0..1
    const up = ang < Math.PI;
    const lamN = B.clamp(r.lambda / Math.max(p.S, 0.1), 0, 0.95);
    // плунжер отстаёт на величину растяжения
    let xp;
    if (up) xp = B.clamp((x - lamN) / (1 - lamN), 0, 1) * (1 - lamN);
    else xp = B.clamp(x, 0, 1 - lamN);
    // земля
    const ground = 200;
    ctx.fillStyle = "rgba(156,201,255,0.06)"; ctx.fillRect(0, ground, 500, 300);
    B.line(ctx, [[0, ground], [500, ground]], B.dim, 2);
    // станок-качалка
    const pivX = 250, pivY = 80, beamL = 150, beamR = 170;
    const tilt = (x - 0.5) * 0.42;
    const hx = pivX + beamR * Math.cos(-tilt), hy = pivY + beamR * Math.sin(-tilt);
    const bx = pivX - beamL * Math.cos(-tilt), by = pivY - beamL * Math.sin(-tilt);
    B.line(ctx, [[pivX - 30, ground], [pivX, pivY], [pivX + 30, ground]], B.steel, 5);
    B.line(ctx, [[bx, by], [hx, hy]], B.wire, 9);
    // головка балансира
    ctx.strokeStyle = B.wire; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(hx - 8, hy, 34, -0.9 - tilt, 0.9 - tilt); ctx.stroke();
    // кривошип и шатун
    const crX = 120, crY = 160, crR = 34;
    const cpx = crX + crR * Math.cos(ang + Math.PI / 2), cpy = crY + crR * Math.sin(ang + Math.PI / 2);
    B.rect(ctx, crX - 40, crY + 10, 80, ground - crY - 10, { fill: "rgba(156,201,255,0.1)" });
    B.circle(ctx, crX, crY, crR + 10, { fill: "rgba(156,201,255,0.08)" });
    B.line(ctx, [[crX, crY], [cpx, cpy]], B.accent, 7);
    B.line(ctx, [[cpx, cpy], [bx, by]], B.steel, 4);
    B.text(ctx, "станок-качалка", 40, 30, { size: 13, mono: true, color: B.dim });
    // устье и скважина
    const wx = 475, wellTop = ground, wellBot = 490;
    const rodTop = hy + 34;
    B.line(ctx, [[hx + 24, hy], [wx, rodTop], [wx, wellTop]], B.oil, 2);
    B.rect(ctx, wx - 20, wellTop, 40, wellBot - wellTop, { fill: "rgba(14,31,51,1)", lw: 2 });
    // жидкость в НКТ
    ctx.fillStyle = "rgba(232,178,58,0.25)"; ctx.fillRect(wx - 18, wellTop + 10, 36, wellBot - wellTop - 12);
    // насос
    const barTop = 380, barBot = 470;
    B.rect(ctx, wx - 16, barTop, 32, barBot - barTop, { fill: null, stroke: B.accent, lw: 2 });
    const plY = barBot - 30 - xp * (barBot - barTop - 40);
    B.line(ctx, [[wx, wellTop], [wx, plY]], B.steel, 3);
    B.rect(ctx, wx - 13, plY, 26, 24, { fill: B.steel, stroke: null });
    // клапаны: нагнетательный (в плунжере) и всасывающий (внизу)
    B.circle(ctx, wx, plY + 18, 5, { fill: up ? B.bad : B.ok, stroke: null });
    B.circle(ctx, wx, barBot - 4, 6, { fill: up ? B.ok : B.bad, stroke: null });
    // приток из пласта
    if (up) for (let j = 0; j < 4; j++) { const yy = barBot + 18 - ((t * 30 + j * 6) % 18); B.circle(ctx, wx + (j - 1.5) * 6, yy, 2, { fill: B.oil, stroke: null }); }
    B.text(ctx, up ? "ХОД ВВЕРХ" : "ХОД ВНИЗ", 265, 260, { weight: 800, size: 15, color: up ? B.ok : B.accent });
    B.text(ctx, "нагнетательный клапан", 265, 290, { size: 12, mono: true, color: up ? B.bad : B.ok });
    B.text(ctx, up ? "закрыт" : "открыт", 265, 306, { size: 12, mono: true, color: up ? B.bad : B.ok });
    B.text(ctx, "всасывающий клапан", 265, 336, { size: 12, mono: true, color: up ? B.ok : B.bad });
    B.text(ctx, up ? "открыт" : "закрыт", 265, 352, { size: 12, mono: true, color: up ? B.ok : B.bad });
    B.text(ctx, `L = ${B.fmt(p.L, 0)} м`, 265, 470, { size: 13, mono: true, color: B.dim });
    // динамограмма
    const ox = 560, oy = 300, gw = 220, gh = 200;
    const Pm = Math.max(r.P_max_kN, 1) * 1.1;
    const X = (u) => ox + u * gw, Y = (P) => oy - (P / Pm) * gh;
    B.text(ctx, "Динамограмма", ox, oy - gh - 24, { weight: 700, size: 14 });
    B.line(ctx, [[ox, oy - gh - 8], [ox, oy], [ox + gw + 8, oy]], B.dim, 1.5);
    B.text(ctx, "P, кН", ox - 4, oy - gh - 4, { size: 11, mono: true, color: B.dim, align: "right" });
    B.text(ctx, "ход S", ox + gw, oy + 16, { size: 11, mono: true, color: B.dim, align: "right" });
    const poly = [[X(0), Y(r.P_min_kN)], [X(lamN), Y(r.P_max_kN)], [X(1), Y(r.P_max_kN)], [X(1 - lamN), Y(r.P_min_kN)], [X(0), Y(r.P_min_kN)]];
    ctx.fillStyle = "rgba(255,138,61,0.14)"; ctx.beginPath(); poly.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.fill();
    B.line(ctx, poly, B.accent, 2.5);
    // текущая точка
    let Pnow;
    if (up) Pnow = x < lamN ? B.lerp(r.P_min_kN, r.P_max_kN, x / Math.max(lamN, 1e-3)) : r.P_max_kN;
    else Pnow = x > 1 - lamN ? B.lerp(r.P_min_kN, r.P_max_kN, (x - (1 - lamN)) / Math.max(lamN, 1e-3)) : r.P_min_kN;
    B.circle(ctx, X(x), Y(Pnow), 6, { fill: B.gas, stroke: null });
    B.text(ctx, `${B.fmt(r.P_max_kN, 1)}`, ox - 6, Y(r.P_max_kN) + 4, { size: 11, mono: true, align: "right" });
    B.text(ctx, `${B.fmt(r.P_min_kN, 1)}`, ox - 6, Y(r.P_min_kN) + 4, { size: 11, mono: true, align: "right" });
    B.text(ctx, `λ = ${B.fmt(r.lambda, 2)} м`, X(lamN / 2), Y(r.P_max_kN) - 10, { size: 11, mono: true, color: B.gas, align: "center" });
    B.label(ctx, `Q = ${B.fmt(r.Q, 1)} м³/сут`, 560, 360, B.oil);
    B.label(ctx, `P max = ${B.fmt(r.P_max_kN, 1)} кН`, 560, 392, B.accent);
    B.label(ctx, `σ пр = ${B.fmt(r.sigma_red, 0)} МПа`, 560, 424);
    B.label(ctx, `N = ${B.fmt(r.N_motor, 1)} кВт`, 560, 456);
    B.end(ctx);
  },
};
