/* Схемы урока «Шестерённый насос». */
(function () {
  const B = BP, K = FIGKIT, f = K.f;
  const OIL = "rgba(232,178,58,0.35)";

  // корпус с двумя шестернями и «карманами» масла между зубьями
  function pump(ctx, cx, cy, z, mod, ang, s, dt, u) {
    const r = mod * (z + 2) / 2, d = r * 1.86;
    const x1 = cx - d / 2, x2 = cx + d / 2;
    // корпус
    ctx.fillStyle = "rgba(156,201,255,0.06)";
    ctx.beginPath(); ctx.arc(x1, cy, r + 8, Math.PI / 2, Math.PI * 1.5); ctx.arc(x2, cy, r + 8, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = B.wire; ctx.lineWidth = 3; ctx.stroke();
    // каналы: снизу всасывание, сверху нагнетание
    ctx.fillStyle = OIL; ctx.fillRect(cx - 26, cy + r * 0.8, 52, r * 0.2 + 68); ctx.fillRect(cx - 26, cy - r - 68, 52, r * 0.2 + 68);
    B.text(ctx, "всасывание", cx + 36, cy + r + 50, { size: 12, color: B.dim });
    B.text(ctx, "нагнетание", cx + 36, cy - r - 46, { size: 12, color: B.accent });
    B.arrow(ctx, cx, cy + r + 60, cx, cy + r + 20, B.oil, 3, 10);
    B.arrow(ctx, cx, cy - r - 20, cx, cy - r - 60, B.accent, 3, 10);
    // масло в карманах: левая шестерня по часовой (вниз→наружу→вверх), правая против
    for (let k = 0; k < z; k++) {
      const a = ang + (k + 0.5) * 2 * Math.PI / z;
      const ca = Math.cos(a);
      if (ca < -0.25) B.circle(ctx, x1 + (r - mod) * Math.cos(a), cy + (r - mod) * Math.sin(a), mod * 0.8, { fill: B.oil, stroke: null });
      const b = -ang + Math.PI + Math.PI / z + (k + 0.5) * 2 * Math.PI / z;
      if (Math.cos(b) > 0.25) B.circle(ctx, x2 + (r - mod) * Math.cos(b), cy + (r - mod) * Math.sin(b), mod * 0.8, { fill: B.oil, stroke: null });
    }
    B.gear(ctx, x1, cy, r, z, ang, { depth: 2 / (z + 2) * 1.1 });
    B.gear(ctx, x2, cy, r, z, -ang + Math.PI + Math.PI / z, { depth: 2 / (z + 2) * 1.1, stroke: B.accent });
    // кавитация
    if (u > 8) {
      s.bub = s.bub || [];
      if (Math.random() < (u - 8) * 0.6) s.bub.push({ x: cx + (Math.random() - 0.5) * 40, y: cy + r * 0.6, l: 1 });
      s.bub = s.bub.filter((b) => (b.l -= (dt || 0) * 1.2) > 0);
      s.bub.forEach((b) => { b.y -= (dt || 0) * 20; B.circle(ctx, b.x, b.y, 3 + 4 * (1 - b.l), { stroke: "#FFFFFF", lw: 1.2 }); });
    }
    return r;
  }

  FIG["gear_pump.mesh"] = {
    w: 800, h: 420,
    caption: "Масло переносится в «карманах» между зубьями по наружной стороне корпуса. В зацеплении зубья выдавливают его в нагнетание.",
    controls: [
      { k: "z", label: "Число зубьев z", unit: "", min: 8, max: 18, step: 1, value: 10 },
      { k: "m", label: "Модуль m", unit: "мм", min: 2, max: 6, step: 0.5, value: 4 },
      { k: "n", label: "Частота вращения n", unit: "об/мин", min: 500, max: 4000, step: 250, value: 1500 },
    ],
    draw(ctx, W, H, t, v, s, dt) {
      B.begin(ctx, W, H, this.w, this.h);
      const Da = v.m * (v.z + 2), u = Math.PI * Da / 1000 * v.n / 60;
      s.a = (s.a || 0) + (dt || 0) * v.n / 60 * 2 * Math.PI * 0.05;
      const sc = 120 / Da * 2; // масштаб под холст
      pump(ctx, 260, 210, v.z, v.m * Math.min(sc, 3.2), s.a, s, dt, u);
      K.readout(ctx, 520, 70, [
        ["d = m·z", f(v.m * v.z, 1) + " мм"],
        ["D = m·(z+2)", f(Da, 1) + " мм"],
        ["u = πDn/60", f(u, 2) + " м/с", u > 8 ? B.bad : B.ok],
      ], { w: 250, title: "ШЕСТЕРНЯ" });
      B.text(ctx, u > 8 ? "u > 8 м/с: кавитация," : "u ≤ 8 м/с: масло успевает", 520, 190, { size: 13, color: u > 8 ? B.bad : B.dim });
      B.text(ctx, u > 8 ? "в масле появляются пузыри пара" : "заполнить впадины зубьев", 520, 208, { size: 13, color: u > 8 ? B.bad : B.dim });
      B.text(ctx, "Анимация замедлена в 20 раз", 520, 380, { size: 11, color: B.dim });
      B.end(ctx);
    },
  };

  FIG["gear_pump.volume"] = {
    w: 800, h: 420,
    caption: "За один оборот насос выталкивает объём q = 2π·m²·z·b. Ведро показывает, сколько масла набежит за 10 секунд.",
    controls: [
      { k: "m", label: "Модуль m", unit: "мм", min: 2, max: 5, step: 0.5, value: 3 },
      { k: "z", label: "Число зубьев z", unit: "", min: 8, max: 18, step: 1, value: 12 },
      { k: "b", label: "Ширина b", unit: "мм", min: 10, max: 60, step: 5, value: 30 },
      { k: "n", label: "Частота n", unit: "об/мин", min: 500, max: 3000, step: 250, value: 1500 },
    ],
    draw(ctx, W, H, t, v, s, dt) {
      B.begin(ctx, W, H, this.w, this.h);
      const q = 2 * Math.PI * (v.m / 10) ** 2 * v.z * v.b / 10, Q = q * v.n / 1000;
      // объёмный «брусок» за оборот
      const bx = 70, by = 90;
      const ww = 40 + v.z * 6, hh = v.m * 14, dd = v.b * 1.5;
      ctx.fillStyle = OIL; ctx.fillRect(bx, by + 40, ww, hh);
      ctx.beginPath(); ctx.moveTo(bx, by + 40); ctx.lineTo(bx + dd * 0.5, by + 40 - dd * 0.4); ctx.lineTo(bx + ww + dd * 0.5, by + 40 - dd * 0.4); ctx.lineTo(bx + ww, by + 40); ctx.closePath();
      ctx.fillStyle = "rgba(232,178,58,0.5)"; ctx.fill();
      ctx.beginPath(); ctx.moveTo(bx + ww, by + 40); ctx.lineTo(bx + ww + dd * 0.5, by + 40 - dd * 0.4); ctx.lineTo(bx + ww + dd * 0.5, by + 40 - dd * 0.4 + hh); ctx.lineTo(bx + ww, by + 40 + hh); ctx.closePath();
      ctx.fillStyle = "rgba(232,178,58,0.22)"; ctx.fill();
      B.text(ctx, "объём за 1 оборот", bx, by + 60 + hh, { size: 12, color: B.dim });
      B.text(ctx, "q = 2π·m²·z·b", bx, by + 80 + hh, { size: 13, mono: true, color: B.dim });
      // ведро 10 л
      s.vol = ((s.vol || 0) + (dt || 0) * Q / 60) % (Q / 6 + 1e-9);
      const cap = Math.max(10, Math.ceil(Q / 6 / 5) * 5);
      const ex = 400, ey = 340, ew = 130, eh = 200;
      const lvl = s.vol / cap;
      ctx.fillStyle = OIL; ctx.fillRect(ex + 4, ey - eh * lvl, ew - 8, eh * lvl);
      B.line(ctx, [[ex, ey - eh], [ex, ey], [ex + ew, ey], [ex + ew, ey - eh]], B.wire, 3);
      B.line(ctx, [[ex + ew / 2, 70], [ex + ew / 2, ey - eh * lvl]], B.oil, 4);
      B.text(ctx, `${f(s.vol, 1)} л из ${f(Q / 6, 1)} л за 10 с`, ex + ew / 2, ey + 22, { align: "center", size: 12, mono: true });
      B.text(ctx, `шкала: ${cap} л`, ex + ew / 2, ey - eh - 8, { align: "center", size: 11, color: B.dim });
      K.readout(ctx, 570, 90, [["q", f(q, 1) + " см³"], ["Q = q·n", f(Q, 1) + " л/мин", B.accent]], { w: 210, title: "ПОДАЧА" });
      B.end(ctx);
    },
  };

  FIG["gear_pump.leak"] = {
    w: 800, h: 420,
    caption: "Торцевой зазор под увеличением. В щели скорость масла распределена по параболе: у стенок ноль, в середине максимум.",
    controls: [
      { k: "s", label: "Зазор s", unit: "мм", min: 0.01, max: 0.08, step: 0.01, value: 0.03 },
      { k: "p", label: "Перепад давления p", unit: "МПа", min: 2, max: 25, step: 1, value: 12 },
    ],
    draw(ctx, W, H, t, v, s, dt) {
      B.begin(ctx, W, H, this.w, this.h);
      const gap = v.s * 2500, x0 = 60, x1 = 460, yc = 200;
      const top = yc - gap / 2, bot = yc + gap / 2;
      ctx.fillStyle = "rgba(184,199,217,0.25)"; ctx.fillRect(x0, top - 60, x1 - x0, 60); ctx.fillRect(x0, bot, x1 - x0, 60);
      B.line(ctx, [[x0, top], [x1, top]], B.steel, 2); B.line(ctx, [[x0, bot], [x1, bot]], B.steel, 2);
      B.text(ctx, "шестерня", x0 + 8, top - 40, { size: 12, color: B.dim }); B.text(ctx, "крышка корпуса", x0 + 8, bot + 44, { size: 12, color: B.dim });
      ctx.fillStyle = OIL; ctx.fillRect(x0, top, x1 - x0, gap);
      B.text(ctx, `p = ${f(v.p, 0)} МПа`, x0 - 4, yc - gap / 2 - 70, { size: 12, color: B.accent });
      B.text(ctx, "0", x1 - 10, yc - gap / 2 - 70, { size: 12, color: B.dim });
      // профиль Пуазейля
      const vmax = v.p * v.s * v.s * 1e4 * 0.6;
      const pts = [];
      for (let k = 0; k <= 20; k++) { const yy = top + gap * k / 20, e = (yy - yc) / (gap / 2); pts.push([140 + vmax * (1 - e * e), yy]); }
      B.line(ctx, [[140, top], [140, bot]], B.dim, 1.5); B.line(ctx, pts, B.accent, 2.5);
      for (let k = 2; k < 20; k += 3) { const [px, py] = pts[k]; if (px - 140 > 8) B.arrow(ctx, 140, py, px, py, B.accent, 1.5, 6); }
      // частицы
      s.pp = s.pp || Array.from({ length: 40 }, () => ({ x: Math.random(), e: Math.random() * 2 - 1 }));
      s.pp.forEach((q) => { q.x += (dt || 0) * vmax * (1 - q.e * q.e) / 400; if (q.x > 1) q.x -= 1; B.circle(ctx, 200 + q.x * (x1 - 200), yc + q.e * gap / 2 * 0.9, 2, { fill: "#FFF1C9", stroke: null }); });
      const base = 0.03 ** 3 * 12, rel = v.s ** 3 * v.p / base;
      K.readout(ctx, 510, 90, [["s³ (отн.)", f((v.s / 0.03) ** 3, 2)], ["p (отн.)", f(v.p / 12, 2)], ["Q_ут ∝ s³·p", "×" + f(rel, 2), rel > 1 ? B.bad : B.ok]], { w: 260, title: "УТЕЧКИ (база: 0,03 мм, 12 МПа)" });
      B.text(ctx, "Зазор вдвое больше —", 510, 220, { size: 13, color: B.dim });
      B.text(ctx, "утечки в 8 раз больше", 510, 238, { size: 13, color: B.dim });
      B.end(ctx);
    },
  };

  FIG["gear_pump.power"] = {
    w: 800, h: 400,
    caption: "Двигатель тратит мощность на всю теоретическую подачу и на трение. Полезная мощность — только то, что ушло в напорную линию.",
    controls: [
      { k: "Q", label: "Теоретическая подача Q_т", unit: "л/мин", min: 10, max: 80, step: 5, value: 40 },
      { k: "p", label: "Давление p", unit: "МПа", min: 2, max: 25, step: 1, value: 14 },
      { k: "ev", label: "Объёмный КПД", unit: "%", min: 70, max: 98, step: 2, value: 90 },
    ],
    draw(ctx, W, H, t, v, s, dt) {
      B.begin(ctx, W, H, this.w, this.h);
      const Nd = v.p * v.Q / 60 / 0.9, Nu = v.p * v.Q * v.ev / 100 / 60;
      s.a = (s.a || 0) + (dt || 0) * 4;
      B.rect(ctx, 40, 130, 130, 90, { fill: "rgba(156,201,255,0.08)" }); B.text(ctx, "электро-", 105, 170, { align: "center", size: 13 }); B.text(ctx, "двигатель", 105, 188, { align: "center", size: 13 });
      B.line(ctx, [[170, 175], [230, 175]], B.steel, 6);
      B.gear(ctx, 260, 175, 32, 10, s.a, {}); B.gear(ctx, 318, 175, 32, 10, -s.a + Math.PI / 10, { stroke: B.accent });
      B.line(ctx, [[290, 140], [290, 70], [470, 70]], B.oil, 8);
      // манометр
      const gx = 380, gy = 70;
      B.circle(ctx, gx, gy - 34, 26, { fill: B.bg }); const ga = Math.PI * 0.75 + v.p / 25 * Math.PI * 1.5;
      B.line(ctx, [[gx, gy - 34], [gx + 20 * Math.cos(ga), gy - 34 + 20 * Math.sin(ga)]], B.accent, 2.5);
      B.text(ctx, `${f(v.p, 0)} МПа`, gx + 34, gy - 30, { size: 12, mono: true });
      // поток энергии
      K.bar(ctx, 40, 280, 420, Nd / 40, B.wire, `Мощность привода ${f(Nd, 2)} кВт`);
      K.bar(ctx, 40, 320, 420, Nu / 40, B.ok, `Полезная p·Q ${f(Nu, 2)} кВт`);
      K.bar(ctx, 40, 360, 420, (Nd - Nu) / 40, B.bad, `Потери (утечки + трение) ${f(Nd - Nu, 2)} кВт`);
      B.text(ctx, "N = p·Q/60 (кВт, МПа, л/мин)", 500, 108, { size: 12, mono: true, color: B.dim });
      K.readout(ctx, 500, 120, [["η_м", "0,90"], ["η_v", f(v.ev, 0) + " %"], ["η = N/N_пр", f(Nu / Nd * 100, 0) + " %", B.accent]], { w: 270, title: "ЭНЕРГИЯ" });
      B.end(ctx);
    },
  };

  FIG["gear_pump.full"] = { full: "gear_pump", caption: "Насос целиком: зацепление, подача, утечки и мощность." };
})();
