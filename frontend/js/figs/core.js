/* Интерактивные схемы уроков. Каждая схема регистрируется в FIG[имя]:
 *   w, h       — логический размер холста;
 *   controls   — ползунки и переключатели под схемой;
 *   draw(ctx, W, H, t, v, s, dt) — кадр анимации (v — значения ползунков, s — состояние схемы).
 * Схемы — это «пособие для исследования». Значения ползунков нарочно грубые,
 * а числа в задачах случайные и «некруглые»: подобрать ответ ползунком нельзя. */
window.FIG = {};
window.FIGKIT = {
  // панель показаний справа или в любом месте холста
  readout(ctx, x, y, rows, { w = 230, title = null } = {}) {
    const B = BP, lh = 24;
    const h = rows.length * lh + (title ? 28 : 10) + 4;
    ctx.fillStyle = "rgba(9,22,38,0.82)"; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "rgba(156,201,255,0.28)"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    let yy = y + 20;
    if (title) { B.text(ctx, title, x + 12, yy, { size: 12, color: B.dim, weight: 700 }); yy += 24; }
    rows.forEach(([k, v, c]) => {
      B.text(ctx, k, x + 12, yy, { size: 13, color: B.dim, mono: true });
      B.text(ctx, v, x + w - 12, yy, { size: 14, color: c || B.ink, mono: true, weight: 700, align: "right" });
      yy += lh;
    });
    return h;
  },
  // горизонтальная полоска-шкала
  bar(ctx, x, y, w, frac, color, label) {
    const B = BP;
    ctx.fillStyle = "rgba(156,201,255,0.1)"; ctx.fillRect(x, y, w, 10);
    ctx.fillStyle = color; ctx.fillRect(x, y, w * B.clamp(frac, 0, 1), 10);
    if (label) B.text(ctx, label, x, y - 6, { size: 12, color: B.dim, mono: true });
  },
  // оси графика
  axes(ctx, ox, oy, w, h, xl, yl) {
    const B = BP;
    B.line(ctx, [[ox, oy - h], [ox, oy], [ox + w, oy]], B.dim, 1.5);
    B.text(ctx, yl, ox + 6, oy - h + 4, { size: 12, mono: true, color: B.dim });
    B.text(ctx, xl, ox + w, oy + 18, { size: 12, mono: true, color: B.dim, align: "right" });
  },
  // пружинка/канат-зигзаг
  hatch(ctx, x1, y, x2) {
    const B = BP;
    B.line(ctx, [[x1, y], [x2, y]], B.wire, 2);
    for (let x = x1; x < x2; x += 14) B.line(ctx, [[x, y], [x + 8, y - 8]], B.dim, 1.2);
  },
  f: (v, d) => BP.fmt(v, d),
};
