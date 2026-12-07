/* Полиспаст: k ветвей держат подвижную обойму. Метки на канате показывают проигрыш в пути. */
DRAW.pulley = {
  caption: "Свободный конец каната движется в k раз быстрее груза",
  draw(ctx, W, H, t, p, r, s) {
    const B = BP; B.begin(ctx, W, H);
    const k = r.k;
    const topY = 70, cx = 330;
    const span = 130;                          // ход груза в пикселях
    const ph = (t * 0.12) % 2; const u = ph < 1 ? ph : 2 - ph; // 0..1..0
    const moveY = 330 - u * span;              // центр подвижной обоймы
    // балка
    B.rect(ctx, 120, 30, 460, 16, { fill: "rgba(156,201,255,0.18)" });
    for (let x = 130; x < 580; x += 24) B.line(ctx, [[x, 30], [x + 12, 18]], B.dim, 1.5);
    const nTop = Math.ceil(k / 2), nBot = Math.floor(k / 2);
    const rr = 22;
    // позиции ветвей
    const gap = Math.min(40, 220 / Math.max(k, 1));
    const xs = []; for (let i = 0; i < k; i++) xs.push(cx - (k - 1) * gap / 2 + i * gap);
    // ветви каната
    xs.forEach((x, i) => B.line(ctx, [[x, topY + 20], [x, moveY - 10]], B.oil, 2.5));
    // неподвижная обойма
    B.line(ctx, [[cx, 46], [cx, topY]], B.steel, 4);
    B.rect(ctx, xs[0] - 16, topY - 6, xs[k - 1] - xs[0] + 32, 30, { fill: "rgba(156,201,255,0.12)" });
    for (let i = 0; i < Math.max(nTop, 1); i++) B.circle(ctx, cx + (i - (nTop - 1) / 2) * 28, topY + 9, 12, { fill: B.bg });
    // подвижная обойма и груз
    B.rect(ctx, xs[0] - 16, moveY - 14, xs[k - 1] - xs[0] + 32, 30, { fill: "rgba(156,201,255,0.12)" });
    for (let i = 0; i < Math.max(nBot, 1) && k > 1; i++) B.circle(ctx, cx + (i - (nBot - 1) / 2) * 28, moveY + 1, 12, { fill: B.bg });
    B.line(ctx, [[cx, moveY + 16], [cx, moveY + 40]], B.steel, 4);
    const lw = 90 + Math.min(p.m / 10000, 1) * 80;
    B.rect(ctx, cx - lw / 2, moveY + 40, lw, 60, { fill: "rgba(156,201,255,0.18)" });
    B.text(ctx, `${B.fmt(p.m, 0)} кг`, cx, moveY + 76, { align: "center", weight: 700, mono: true });
    // тяговый конец
    const endX = 620;
    const lastX = k % 2 === 0 ? xs[k - 1] : xs[k - 1];
    B.line(ctx, [[lastX, topY + 9], [endX, topY + 9], [endX, 460]], B.oil, 2.5);
    B.circle(ctx, endX, topY + 9, 14, { fill: B.bg });
    // метки: на грузе и на тяговом конце
    const markLoad = moveY + 40;
    const ropeShift = u * span * k;           // сколько каната вытянуто (в пикселях)
    for (let j = 0; j < 12; j++) {
      const y = 120 + ((j * 60 + ropeShift) % 340);
      B.circle(ctx, endX, y, 4, { fill: B.accent, stroke: null });
    }
    B.arrow(ctx, endX + 30, 260, endX + 30, 330, B.accent, 3);
    B.label(ctx, `F = ${B.fmt(r.F_N, 0)} Н`, endX + 42, 300, B.accent);
    B.label(ctx, `вытянуть каната: ${B.fmt(r.rope_pull, 1)} м`, endX - 210, 440);
    B.arrow(ctx, cx - lw / 2 - 30, markLoad + 50, cx - lw / 2 - 30, markLoad - 10, B.ok, 3);
    B.label(ctx, `подъём ${B.fmt(p.h, 1)} м`, 40, markLoad + 26, B.ok);
    B.text(ctx, `Полиспаст ${k}:1 · КПД ${B.fmt(r.eta_sys * 100, 1)}% · запас прочности ${B.fmt(r.safety, 1)}`, 360, 486, { align: "center", color: r.safety >= 5 ? B.ink : B.bad, size: 13, mono: true });
    B.end(ctx);
  },
};
