/* Общие функции рисования в стиле «чертёж». Каждое устройство регистрирует DRAW[key].draw(). */
window.DRAW = {};
window.BP = {
  bg: "#0E1F33", grid: "rgba(156,201,255,0.07)", wire: "#9CC9FF", dim: "rgba(156,201,255,0.45)",
  ink: "#D8E6F5", accent: "#FF8A3D", oil: "#E8B23A", water: "#3FA7D6", steel: "#B8C7D9", ok: "#5BD18B", bad: "#FF6B5A", gas: "#FFD27A",
  // фон и масштабирование к логическому холсту w×h
  begin(ctx, W, H, w = 800, h = 500) {
    ctx.fillStyle = this.bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = this.grid; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 20) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); }
    const s = Math.min(W / w, H / h);
    ctx.save();
    ctx.translate((W - w * s) / 2, (H - h * s) / 2);
    ctx.scale(s, s);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    return s;
  },
  end(ctx) { ctx.restore(); },
  text(ctx, str, x, y, { size = 14, color = this.ink, align = "left", weight = 500, mono = false, base = "alphabetic" } = {}) {
    ctx.font = `${weight} ${size}px ${mono ? 'ui-monospace,Consolas,monospace' : 'system-ui,-apple-system,Segoe UI,Roboto,sans-serif'}`;
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(str, x, y);
  },
  arrow(ctx, x1, y1, x2, y2, color = this.accent, w = 3, head = 10) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const a = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45));
    ctx.lineTo(x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill();
  },
  rect(ctx, x, y, w, h, { fill = null, stroke = this.wire, lw = 2 } = {}) {
    if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); }
  },
  line(ctx, pts, color = this.wire, w = 2, dash = null) {
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.setLineDash(dash || []);
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.setLineDash([]);
  },
  circle(ctx, x, y, r, { fill = null, stroke = this.wire, lw = 2 } = {}) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  },
  gear(ctx, x, y, r, teeth, angle, { fill = "rgba(156,201,255,0.10)", stroke = this.wire, depth = 0.12, lw = 2 } = {}) {
    const ro = r, ri = r * (1 - depth);
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = angle + (i / teeth) * Math.PI * 2, da = Math.PI * 2 / teeth;
      const pts = [[ri, a0], [ro, a0 + da * 0.18], [ro, a0 + da * 0.5], [ri, a0 + da * 0.68]];
      pts.forEach(([rr, aa], j) => { const px = x + rr * Math.cos(aa), py = y + rr * Math.sin(aa); (i === 0 && j === 0) ? ctx.moveTo(px, py) : ctx.lineTo(px, py); });
    }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
    this.circle(ctx, x, y, r * 0.18, { stroke, lw });
    ctx.strokeStyle = stroke; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + r * 0.7 * Math.cos(angle), y + r * 0.7 * Math.sin(angle)); ctx.stroke();
  },
  label(ctx, str, x, y, color = this.ink) {
    ctx.font = "600 13px ui-monospace,Consolas,monospace";
    const w = ctx.measureText(str).width + 12;
    ctx.fillStyle = "rgba(14,31,51,0.85)"; ctx.fillRect(x - 6, y - 15, w, 21);
    ctx.strokeStyle = "rgba(156,201,255,0.35)"; ctx.lineWidth = 1; ctx.strokeRect(x - 6, y - 15, w, 21);
    this.text(ctx, str, x, y, { size: 13, color, mono: true, weight: 600 });
  },
  fmt(v, d = 1) { return (typeof v === "number" && isFinite(v)) ? v.toLocaleString("ru-RU", { maximumFractionDigits: d, minimumFractionDigits: d }) : "—"; },
  lerp(a, b, t) { return a + (b - a) * t; },
  clamp(v, a, b) { return Math.max(a, Math.min(b, v)); },
};
