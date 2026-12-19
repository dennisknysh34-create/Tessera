// =========================================================================
// ИЗОМЕТРИЧЕСКАЯ ЗАСТАВА «ПОСЛЕДНЯЯ ГРАНЬ» (DARK FANTASY VECTOR DIORAMA)
// Предрендер статики в offscreen-кэш + дешёвый живой слой (костёр, дым, маяк)
// =========================================================================

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createIsoProjector(w, h) {
  const cx = w * 0.50;
  const cy = h * 0.70;
  const u = Math.min(w / 13.4, h / 8.6);
  const iso = (gx, gy, gz = 0) => ({
    x: cx + (gx - gy) * u,
    y: cy + (gx + gy) * u * 0.5 - gz * u * 0.82
  });
  return { cx, cy, u, iso };
}

function poly(ctx, pts, fill, stroke = null, lw = 1.4) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
    else ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

// Объёмный изометрический параллелепипед с 3 гранями, тенью и кладкой/фахверком
function drawIsoBox(ctx, iso, x0, y0, z0, sx, sy, sz, style = {}) {
  const ink = style.ink || "#08060c";
  const topCol = style.top || "#342a3a";
  const leftCol = style.left || "#262030";   // прохладная лунная сторона (+Y face)
  const rightCol = style.right || "#3b2922"; // тёплая сторона к костру (+X face)
  const lw = style.lw || 1.3;

  // Падающая тень на землю
  if (style.shadow !== false && z0 <= 0.05) {
    const sh = [
      iso(x0, y0 + sy, 0),
      iso(x0 + sx, y0 + sy, 0),
      iso(x0 + sx + sz * 0.42, y0 + sy + sz * 0.22, 0),
      iso(x0 + sz * 0.42, y0 + sy + sz * 0.22, 0)
    ];
    poly(ctx, sh, "rgba(0, 0, 0, 0.46)");
  }

  const p000 = iso(x0, y0, z0);
  const p100 = iso(x0 + sx, y0, z0);
  const p010 = iso(x0, y0 + sy, z0);
  const p110 = iso(x0 + sx, y0 + sy, z0);
  const p001 = iso(x0, y0, z0 + sz);
  const p101 = iso(x0 + sx, y0, z0 + sz);
  const p011 = iso(x0, y0 + sy, z0 + sz);
  const p111 = iso(x0 + sx, y0 + sy, z0 + sz);

  // Левая видимая стена (y = y0 + sy, смотрит влево-вниз)
  poly(ctx, [p010, p110, p111, p011], leftCol, ink, lw);
  // Правая видимая стена (x = x0 + sx, смотрит вправо-вниз)
  poly(ctx, [p110, p100, p101, p111], rightCol, ink, lw);
  // Верхняя грань
  if (!style.noTop) {
    poly(ctx, [p001, p101, p111, p011], topCol, ink, lw);
  }

  // Детализация: фахверковые балки или каменная кладка
  if (style.timber) {
    ctx.strokeStyle = style.timberCol || "#140c08";
    ctx.lineWidth = 1.6;
    const drawTimberFace = (a0, b0, a1, b1) => {
      // Вертикальные стойки и перекладина
      ctx.beginPath();
      ctx.moveTo((a0.x + b0.x) * 0.5, (a0.y + b0.y) * 0.5);
      ctx.lineTo((a1.x + b1.x) * 0.5, (a1.y + b1.y) * 0.5);
      ctx.moveTo((a0.x + a1.x) * 0.5, (a0.y + a1.y) * 0.5);
      ctx.lineTo((b0.x + b1.x) * 0.5, (b0.y + b1.y) * 0.5);
      // Диагональный раскос
      ctx.moveTo(a0.x, a0.y);
      ctx.lineTo((a1.x + b1.x) * 0.5, (a1.y + b1.y) * 0.5);
      ctx.stroke();
    };
    drawTimberFace(p010, p110, p011, p111);
    drawTimberFace(p110, p100, p111, p101);
  } else if (style.masonry) {
    ctx.strokeStyle = "rgba(0, 0, 0, 0.36)";
    ctx.lineWidth = 0.9;
    const courses = Math.max(2, Math.round(sz * 2.5));
    for (let c = 1; c < courses; c++) {
      const f = c / courses;
      const lA = iso(x0, y0 + sy, z0 + sz * f);
      const lB = iso(x0 + sx, y0 + sy, z0 + sz * f);
      const rB = iso(x0 + sx, y0, z0 + sz * f);
      ctx.beginPath();
      ctx.moveTo(lA.x, lA.y); ctx.lineTo(lB.x, lB.y); ctx.lineTo(rB.x, rB.y);
      ctx.stroke();
    }
  }

  // Тонкий контровой блик по центральному вертикальному ребру
  ctx.strokeStyle = "rgba(255, 232, 185, 0.16)";
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(p110.x, p110.y); ctx.lineTo(p111.x, p111.y); ctx.stroke();
}

// Двускатная изометрическая крыша с черепицей, коньком и свесами
function drawIsoRoof(ctx, iso, x0, y0, z0, sx, sy, roofH, opts = {}) {
  const ov = opts.overhang || 0.14;
  const rx0 = x0 - ov, ry0 = y0 - ov, rsx = sx + ov * 2, rsy = sy + ov * 2;
  const ink = "#07050a";
  const ridgeAlongX = opts.ridgeAlongX !== false;

  const slopeFront = opts.slopeFront || "#32222c";
  const slopeBack = opts.slopeBack || "#1e1622";
  const gableCol = opts.gable || "#2a1d19";

  if (ridgeAlongX) {
    const midY = ry0 + rsy * 0.5;
    const e00 = iso(rx0, ry0, z0);
    const e10 = iso(rx0 + rsx, ry0, z0);
    const e01 = iso(rx0, ry0 + rsy, z0);
    const e11 = iso(rx0 + rsx, ry0 + rsy, z0);
    const r0 = iso(rx0, midY, z0 + roofH);
    const r1 = iso(rx0 + rsx, midY, z0 + roofH);

    // Задний скат (слегка виден сверху)
    poly(ctx, [e00, e10, r1, r0], slopeBack, ink, 1.3);
    // Передний видимый скат (смотрит на зрителя)
    poly(ctx, [e01, e11, r1, r0], slopeFront, ink, 1.4);
    // Правый фронтон-треугольник
    poly(ctx, [e11, e10, r1], gableCol, ink, 1.3);

    // Черепица на переднем скате
    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.lineWidth = 1;
    for (let s = 1; s <= 3; s++) {
      const f = s / 4;
      const a = iso(rx0, ry0 + rsy - (rsy * 0.5) * f, z0 + roofH * f);
      const b = iso(rx0 + rsx, ry0 + rsy - (rsy * 0.5) * f, z0 + roofH * f);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    // Золотистый или лунный блик на коньке
    ctx.strokeStyle = opts.ridgeGlow || "rgba(255, 224, 165, 0.32)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(r0.x, r0.y); ctx.lineTo(r1.x, r1.y); ctx.stroke();
  } else {
    const midX = rx0 + rsx * 0.5;
    const e00 = iso(rx0, ry0, z0);
    const e10 = iso(rx0 + rsx, ry0, z0);
    const e01 = iso(rx0, ry0 + rsy, z0);
    const e11 = iso(rx0 + rsx, ry0 + rsy, z0);
    const r0 = iso(midX, ry0, z0 + roofH);
    const r1 = iso(midX, ry0 + rsy, z0 + roofH);

    poly(ctx, [e00, e01, r1, r0], slopeBack, ink, 1.3);
    poly(ctx, [e10, e11, r1, r0], slopeFront, ink, 1.4);
    poly(ctx, [e01, e11, r1], gableCol, ink, 1.3);

    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.lineWidth = 1;
    for (let s = 1; s <= 3; s++) {
      const f = s / 4;
      const a = iso(rx0 + rsx - (rsx * 0.5) * f, ry0, z0 + roofH * f);
      const b = iso(rx0 + rsx - (rsx * 0.5) * f, ry0 + rsy, z0 + roofH * f);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.strokeStyle = opts.ridgeGlow || "rgba(255, 224, 165, 0.32)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(r0.x, r0.y); ctx.lineTo(r1.x, r1.y); ctx.stroke();
  }
}

// Светящееся готическое окно на стене в изометрии
function drawIsoWindow(ctx, iso, face, x, y, z, wSpan, hSpan, glowCol = "#ffbe4f") {
  let pts;
  if (face === "left") {
    pts = [
      iso(x, y, z),
      iso(x + wSpan, y, z),
      iso(x + wSpan, y, z + hSpan),
      iso(x + wSpan * 0.5, y, z + hSpan + 0.12),
      iso(x, y, z + hSpan)
    ];
  } else {
    pts = [
      iso(x, y, z),
      iso(x, y + wSpan, z),
      iso(x, y + wSpan, z + hSpan),
      iso(x, y + wSpan * 0.5, z + hSpan + 0.12),
      iso(x, y, z + hSpan)
    ];
  }

  // Тёплый ореол вокруг окна (радиальный градиент, без shadowBlur)
  const mid = {
    x: (pts[0].x + pts[2].x) * 0.5,
    y: (pts[0].y + pts[2].y) * 0.5
  };
  const g = ctx.createRadialGradient(mid.x, mid.y, 1, mid.x, mid.y, 24);
  g.addColorStop(0, `${glowCol}66`);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(mid.x, mid.y, 24, 0, Math.PI * 2); ctx.fill();

  poly(ctx, pts, glowCol, "#0c0705", 1.3);
  // Свинцовый переплёт рамы
  ctx.strokeStyle = "rgba(18, 10, 6, 0.72)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo((pts[0].x + pts[1].x) * 0.5, (pts[0].y + pts[1].y) * 0.5);
  ctx.lineTo(pts[3].x, pts[3].y);
  ctx.moveTo((pts[0].x + pts[4].x) * 0.5, (pts[0].y + pts[4].y) * 0.5);
  ctx.lineTo((pts[1].x + pts[2].x) * 0.5, (pts[1].y + pts[2].y) * 0.5);
  ctx.stroke();
}

// Изометрический шпиль / пирамида для Башни и Обелиска
function drawIsoSpire(ctx, iso, cx, cy, z0, r, h, colLeft, colRight) {
  const ink = "#07050a";
  const tip = iso(cx, cy, z0 + h);
  const pS = iso(cx + r, cy + r, z0);
  const pW = iso(cx - r, cy + r, z0);
  const pE = iso(cx + r, cy - r, z0);
  poly(ctx, [pW, pS, tip], colLeft, ink, 1.3);
  poly(ctx, [pS, pE, tip], colRight, ink, 1.3);
}

// Силуэт готической ели на фоне
function drawPine(ctx, x, y, h, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + h * 0.28, y - h * 0.45);
  ctx.lineTo(x + h * 0.14, y - h * 0.48);
  ctx.lineTo(x + h * 0.36, y);
  ctx.lineTo(x - h * 0.36, y);
  ctx.lineTo(x - h * 0.14, y - h * 0.48);
  ctx.lineTo(x - h * 0.28, y - h * 0.45);
  ctx.closePath();
  ctx.fill();
}

// =========================================================================
// ОСНОВНОЙ РЕНДЕР СТАТИЧЕСКОЙ ИЗОМЕТРИЧЕСКОЙ ДИОРАМЫ ЗАСТАВЫ
// =========================================================================
export function renderIsoHubCanvas(w, h, dpr, buildings) {
  const off = document.createElement("canvas");
  off.width = Math.round(w * dpr);
  off.height = Math.round(h * dpr);
  const ctx = off.getContext("2d");
  ctx.scale(dpr, dpr);

  const { u, iso } = createIsoProjector(w, h);
  const rng = mulberry32(9001);
  const b = { tavern: 0, forge: 0, shrine: 0, guild: 0, tower: 0, ...buildings };

  // 1. НОЧНОЕ ГОТИЧЕСКОЕ НЕБО, ЛУНА И ТУМАННЫЕ ГОРЫ
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#05060f");
  sky.addColorStop(0.36, "#12152b");
  sky.addColorStop(0.72, "#241d2e");
  sky.addColorStop(1, "#0b080e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Звёздное небо
  for (let i = 0; i < 64; i++) {
    ctx.fillStyle = rng() > 0.78 ? "rgba(255,236,190,0.88)" : "rgba(195,220,255,0.45)";
    ctx.beginPath();
    ctx.arc(rng() * w, rng() * h * 0.46, 0.6 + rng() * 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Луна и мягкие ночные облака
  const mx = w * 0.19, my = h * 0.20;
  const mGlow = ctx.createRadialGradient(mx, my, 8, mx, my, 82);
  mGlow.addColorStop(0, "rgba(235, 232, 210, 0.34)");
  mGlow.addColorStop(0.5, "rgba(110, 145, 210, 0.10)");
  mGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = mGlow;
  ctx.beginPath(); ctx.arc(mx, my, 82, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f4ebd2";
  ctx.beginPath(); ctx.arc(mx, my, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#111428";
  ctx.beginPath(); ctx.arc(mx + 6, my - 4, 15, 0, Math.PI * 2); ctx.fill();

  // Дальние горные хребты и сосновый бор
  ctx.fillStyle = "#0c0e1c";
  ctx.beginPath();
  ctx.moveTo(0, h * 0.56);
  ctx.lineTo(w * 0.12, h * 0.30); ctx.lineTo(w * 0.28, h * 0.42);
  ctx.lineTo(w * 0.48, h * 0.24); ctx.lineTo(w * 0.68, h * 0.39);
  ctx.lineTo(w * 0.86, h * 0.26); ctx.lineTo(w, h * 0.44);
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
  ctx.fill();

  // Ряд тёмных готических елей вокруг террасы
  for (let i = 0; i < 16; i++) {
    const px = (i / 15) * w + (rng() - 0.5) * 14;
    const py = h * (0.42 + rng() * 0.12);
    drawPine(ctx, px, py, 20 + rng() * 24, i % 2 ? "#090b15" : "#0e1221");
  }

  // 2. ИЗОМЕТРИЧЕСКАЯ КАМЕННАЯ ПЛАТФОРМА ЗАСТАВЫ (3D-ОБРЫВ + МОЩЁНАЯ ПЛОЩАДЬ)
  const R = 4.6;
  const tN = iso(-R, -R, 0);
  const tE = iso(R, -R, 0);
  const tS = iso(R, R, 0);
  const tW = iso(-R, R, 0);
  const bW = iso(-R, R, -1.6);
  const bS = iso(R, R, -1.6);
  const bE = iso(R, -R, -1.6);

  // Каменный цоколь обрыва
  poly(ctx, [tW, tS, bS, bW], "#12101a", "#050408", 1.5);
  poly(ctx, [tS, tE, bE, bS], "#1c1518", "#050408", 1.5);

  // Верхняя плоскость площади с тёплым градиентом от центрального костра
  const firePt = iso(0, 0, 0);
  const plazaGrad = ctx.createRadialGradient(firePt.x, firePt.y, 6, firePt.x, firePt.y, u * 5.2);
  plazaGrad.addColorStop(0, "#472c18");
  plazaGrad.addColorStop(0.32, "#281e24");
  plazaGrad.addColorStop(0.75, "#191824");
  plazaGrad.addColorStop(1, "#10101a");
  poly(ctx, [tN, tE, tS, tW], plazaGrad, "#09070d", 1.8);

  // Изометрическая брусчатка на всей площади
  ctx.lineWidth = 0.85;
  for (let gx = -4; gx < 4; gx++) {
    for (let gy = -4; gy < 4; gy++) {
      const p0 = iso(gx, gy, 0);
      const p1 = iso(gx + 1, gy, 0);
      const p2 = iso(gx + 1, gy + 1, 0);
      const p3 = iso(gx, gy + 1, 0);
      const v = rng();
      const tint = v > 0.68 ? "rgba(255,228,185,0.045)" : v < 0.28 ? "rgba(0,0,0,0.22)" : "rgba(0,0,0,0.06)";
      poly(ctx, [p0, p1, p2, p3], tint, "rgba(0,0,0,0.34)", 0.85);
    }
  }

  // Задняя крепостная стена с зубцами по краям (-R)
  for (let i = -4.2; i <= 3.6; i += 1.3) {
    drawIsoBox(ctx, iso, i, -4.55, 0, 1.15, 0.35, 0.55, {
      top: "#2e2c3b", left: "#1c1c28", right: "#26212c", shadow: false, lw: 1.0
    });
    drawIsoBox(ctx, iso, -4.55, i, 0, 0.35, 1.15, 0.55, {
      top: "#2e2c3b", left: "#1a1a26", right: "#241f2a", shadow: false, lw: 1.0
    });
  }

  // Каменная дорожка-крест к центру площади
  ctx.strokeStyle = "rgba(224, 180, 96, 0.14)";
  ctx.lineWidth = 1.2;
  const ringPts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    ringPts.push(iso(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0.01));
  }
  poly(ctx, ringPts, "rgba(255, 178, 72, 0.09)", "rgba(224, 180, 96, 0.28)", 1.2);

  // =========================================================================
  // 3. ПЯТЬ ИЗОМЕТРИЧЕСКИХ СТРОЕНИЙ (СТРОГО ОТ ЗАДНЕГО ПЛАНА К ПЕРЕДНЕМУ!)
  // =========================================================================

  // --- [1] ТАВЕРНА «ПОСЛЕДНЯЯ ГРАНЬ» (центр-зад: x=-3.6..-1.1, y=-3.6..-1.5) ---
  {
    const lv = b.tavern;
    const x0 = -3.45, y0 = -3.45, sx = 2.45, sy = 1.95;
    if (lv === 0) {
      // Полуразрушенный каменный фундамент и обломанные балки
      drawIsoBox(ctx, iso, x0, y0, 0, sx, sy, 0.95, {
        top: "#211816", left: "#241c24", right: "#33221c", masonry: true
      });
      // Обломанные стропила крыши
      ctx.strokeStyle = "#4d3220"; ctx.lineWidth = 2.0;
      for (let rx = 0.2; rx <= sx - 0.2; rx += 0.65) {
        const a = iso(x0 + rx, y0 + sy, 0.95);
        const top = iso(x0 + rx, y0 + sy * 0.5, 1.55 + (rx % 0.4));
        const bPt = iso(x0 + rx, y0, 0.95);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(top.x, top.y); ctx.lineTo(bPt.x, bPt.y); ctx.stroke();
      }
      // Тёмный дверной проём
      drawIsoWindow(ctx, iso, "left", x0 + 0.95, y0 + sy + 0.01, 0.02, 0.52, 0.68, "#452312");
    } else {
      const h1 = 1.15 + (lv >= 2 ? 0.65 : 0);
      // Нижний каменный этаж
      drawIsoBox(ctx, iso, x0, y0, 0, sx, sy, 0.95, {
        top: "#2c2220", left: "#282332", right: "#3e2a20", masonry: true
      });
      // Верхний фахверковый этаж (с ур. 2+)
      if (lv >= 2) {
        drawIsoBox(ctx, iso, x0 - 0.06, y0 - 0.06, 0.95, sx + 0.12, sy + 0.12, h1 - 0.95, {
          top: "#3a2920", left: "#423232", right: "#5c3d2a", timber: true
        });
      }
      // Высокая островерхая черепичная крыша
      const roofCol = lv >= 4 ? "#4a1b2a" : lv >= 3 ? "#3e222e" : "#2f222c";
      drawIsoRoof(ctx, iso, x0 - (lv >= 2 ? 0.06 : 0), y0 - (lv >= 2 ? 0.06 : 0), h1, sx + (lv >= 2 ? 0.12 : 0), sy + (lv >= 2 ? 0.12 : 0), 0.95 + lv * 0.08, {
        slopeFront: roofCol, slopeBack: "#1a131f", gable: "#3e2a22",
        ridgeGlow: lv >= 3 ? "rgba(255, 215, 110, 0.65)" : "rgba(255, 224, 170, 0.25)"
      });
      // Каменная труба камина (с ур. 2+)
      if (lv >= 2) {
        drawIsoBox(ctx, iso, x0 + 0.25, y0 + 0.2, h1 + 0.35, 0.42, 0.42, 0.95, {
          top: "#1e1a22", left: "#2c2632", right: "#3d2f2a", shadow: false, masonry: true
        });
      }
      // Тёплая дверь и светящиеся окна
      drawIsoWindow(ctx, iso, "left", x0 + 0.95, y0 + sy + 0.01, 0.04, 0.52, 0.72, "#ffae42");
      drawIsoWindow(ctx, iso, "left", x0 + 0.25, y0 + sy + 0.01, 0.34, 0.42, 0.42, "#ffcb66");
      drawIsoWindow(ctx, iso, "left", x0 + 1.72, y0 + sy + 0.01, 0.34, 0.42, 0.42, "#ffcb66");
      if (lv >= 2) {
        drawIsoWindow(ctx, iso, "left", x0 + 0.45, y0 + sy + 0.07, 1.12, 0.44, 0.44, "#ffe082");
        drawIsoWindow(ctx, iso, "left", x0 + 1.48, y0 + sy + 0.07, 1.12, 0.44, 0.44, "#ffe082");
      }
      // Золотая вывеска на кронштейне (ур. 3+)
      if (lv >= 3) {
        const sA = iso(x0 + sx, y0 + sy, 0.9);
        const sB = iso(x0 + sx + 0.55, y0 + sy, 0.9);
        ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(sA.x, sA.y); ctx.lineTo(sB.x, sB.y); ctx.stroke();
        ctx.fillStyle = "#f59e0b"; ctx.fillRect(sB.x - 5, sB.y + 1, 9, 8);
      }
      // Алые знамёна Зала Героев (ур. 4)
      if (lv >= 4) {
        const b1 = iso(x0 + 0.15, y0 + sy + 0.08, 1.0);
        const b2 = iso(x0 + sx - 0.15, y0 + sy + 0.08, 1.0);
        [b1, b2].forEach((bp) => {
          ctx.fillStyle = "#b91c1c"; ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(bp.x - 4, bp.y); ctx.lineTo(bp.x + 4, bp.y); ctx.lineTo(bp.x + 4, bp.y + 16); ctx.lineTo(bp.x, bp.y + 12); ctx.lineTo(bp.x - 4, bp.y + 16); ctx.closePath();
          ctx.fill(); ctx.stroke();
        });
      }
    }
  }

  // --- [2] КУЗНИЦА МАСТЕРА (слева: x=-4.1..-2.4, y=-0.5..1.2) ---
  {
    const lv = b.forge;
    const x0 = -4.05, y0 = -0.45, sx = 1.65, sy = 1.55;
    if (lv === 0) {
      // Холодный каменный фундамент и пустая наковальня
      drawIsoBox(ctx, iso, x0, y0, 0, sx, sy, 0.38, {
        top: "#221e28", left: "#181620", right: "#261e20", masonry: true
      });
      drawIsoBox(ctx, iso, x0 + 0.55, y0 + 0.55, 0.38, 0.45, 0.35, 0.30, {
        top: "#4e5664", left: "#2a2f38", right: "#3a404c", shadow: false
      });
    } else {
      const fh = 0.95 + (lv >= 2 ? 0.30 : 0);
      drawIsoBox(ctx, iso, x0, y0, 0, sx, sy, fh, {
        top: "#281e1c", left: "#221c24", right: "#3a231c", masonry: true
      });
      drawIsoRoof(ctx, iso, x0, y0, fh, sx, sy, 0.65, {
        ridgeAlongX: false,
        slopeFront: lv >= 3 ? "#4a2216" : "#34201c",
        slopeBack: "#1c1210",
        gable: "#2e1a16",
        ridgeGlow: lv >= 3 ? "rgba(255, 130, 48, 0.65)" : "rgba(255, 160, 80, 0.25)"
      });
      // Массивная труба горна
      drawIsoBox(ctx, iso, x0 + 0.15, y0 + 0.15, fh + 0.15, 0.48, 0.48, 0.95 + lv * 0.18, {
        top: "#181212", left: "#241d22", right: "#38241e", shadow: false, masonry: true
      });
      // Пылающий проём горна на правой стене (смотрит на площадь!)
      drawIsoWindow(ctx, iso, "right", x0 + sx + 0.01, y0 + 0.35, 0.06, 0.78, 0.62, lv >= 3 ? "#ff5210" : "#ff8c28");
      // Тигли с расплавленным металлом (ур. 3+)
      if (lv >= 3) {
        drawIsoBox(ctx, iso, x0 + sx + 0.15, y0 + 0.9, 0, 0.45, 0.45, 0.36, {
          top: "#ff6e20", left: "#2a1b16", right: "#3d251d"
        });
      }
    }
  }

  // --- [3] СТОРОЖЕВАЯ БАШНЯ (справа на утесе: x=0.9..2.2, y=-4.1..-2.8) ---
  {
    const lv = b.tower;
    const x0 = 0.95, y0 = -4.0, sz = 1.28;
    if (lv === 0) {
      // Обломанное основание старой башни
      drawIsoBox(ctx, iso, x0, y0, 0, sz, sz, 0.65, {
        top: "#22202c", left: "#1a1926", right: "#29232c", masonry: true
      });
    } else {
      const th = lv === 1 ? 1.85 : lv === 2 ? 2.55 : 3.05;
      drawIsoBox(ctx, iso, x0, y0, 0, sz, sz, th, {
        top: "#2b283a", left: "#1e1e30", right: "#302738", masonry: true
      });
      // Зубчатый парапет (ур. 1+)
      const cap = 0.12;
      drawIsoBox(ctx, iso, x0 - cap, y0 - cap, th, sz + cap * 2, sz + cap * 2, 0.28, {
        top: "#36304a", left: "#242238", right: "#382c42", shadow: false
      });
      // Узкие бойницы / фиолетовый витраж
      drawIsoWindow(ctx, iso, "left", x0 + 0.42, y0 + sz + 0.01, th * 0.55, 0.36, 0.58, lv >= 2 ? "#c084fc" : "#f59e0b");
      // Готический шпиль (ур. 2+)
      if (lv >= 2) {
        drawIsoSpire(ctx, iso, x0 + sz * 0.5, y0 + sz * 0.5, th + 0.28, sz * 0.66, 1.15, "#231a3d", "#3c2860");
      }
    }
  }

  // --- [4] КОСТЁР В ЦЕНТРЕ ПЛОЩАДИ (каменное кольцо + дрова) ---
  {
    const fp = iso(0, 0, 0);
    // Каменный венец очага
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const sp = iso(Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0.02);
      ctx.fillStyle = i % 2 ? "#3b3438" : "#282328";
      ctx.strokeStyle = "#08060a"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 4.5, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Поленья крест-накрест
    ctx.strokeStyle = "#4d2a14"; ctx.lineWidth = 3.2; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(fp.x - 8, fp.y + 3); ctx.lineTo(fp.x + 8, fp.y - 3);
    ctx.moveTo(fp.x - 7, fp.y - 3); ctx.lineTo(fp.x + 7, fp.y + 3);
    ctx.stroke();
  }

  // --- [5] СВЯТИЛИЩЕ ФОКУСА (передний край слева: x=-1.6..-0.6, y=1.5..2.5) ---
  {
    const lv = b.shrine;
    const x0 = -1.65, y0 = 1.55;
    // Каменный постамент
    drawIsoBox(ctx, iso, x0, y0, 0, 1.15, 1.15, 0.26, {
      top: "#223042", left: "#151e2c", right: "#1f2a3a", masonry: true
    });
    if (lv >= 2) {
      // Светящийся рунный круг на плитах вокруг обелиска
      const cPts = [];
      for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI * 2) / 14;
        cPts.push(iso(x0 + 0.58 + Math.cos(a) * 0.85, y0 + 0.58 + Math.sin(a) * 0.85, 0.02));
      }
      poly(ctx, cPts, "rgba(56, 189, 248, 0.14)", "rgba(104, 224, 255, 0.55)", 1.3);
    }
    if (lv >= 1) {
      // Резной обелиск Фокуса
      const oh = 0.95 + lv * 0.25;
      drawIsoBox(ctx, iso, x0 + 0.35, y0 + 0.35, 0.26, 0.45, 0.45, oh, {
        top: "#38bdf8", left: "#14263a", right: "#1d3852", shadow: false
      });
      drawIsoSpire(ctx, iso, x0 + 0.58, y0 + 0.58, 0.26 + oh, 0.23, 0.42, "#38bdf8", "#7dd3fc");
      // Светящаяся руна на грани
      const rA = iso(x0 + 0.58, y0 + 0.81, 0.42);
      const rB = iso(x0 + 0.58, y0 + 0.81, 0.26 + oh - 0.12);
      ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(rA.x, rA.y); ctx.lineTo(rB.x, rB.y); ctx.stroke();
    }
    if (lv >= 3) {
      // Боковые кристаллы-сателлиты
      drawIsoSpire(ctx, iso, x0 + 0.15, y0 + 0.20, 0.26, 0.14, 0.58, "#0ea5e9", "#67e8f9");
      drawIsoSpire(ctx, iso, x0 + 1.00, y0 + 0.98, 0.26, 0.14, 0.58, "#0ea5e9", "#67e8f9");
    }
  }

  // --- [6] ГИЛЬДИЯ АВАНТЮРИСТОВ (справа-спереди: x=1.6..3.2, y=-1.3..0.2) ---
  {
    const lv = b.guild;
    const x0 = 1.65, y0 = -1.25, sx = 1.55, sy = 1.45;
    if (lv === 0) {
      // Доска объявлений / одинокий указатель на площади
      const p0 = iso(x0 + 0.7, y0 + 0.7, 0);
      const p1 = iso(x0 + 0.7, y0 + 0.7, 1.05);
      ctx.strokeStyle = "#6e4c32"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      ctx.fillStyle = "#4d3320"; ctx.strokeStyle = "#08060a"; ctx.lineWidth = 1.2;
      ctx.fillRect(p1.x - 10, p1.y, 20, 12); ctx.strokeRect(p1.x - 10, p1.y, 20, 12);
      ctx.fillStyle = "#e8d6b0"; ctx.fillRect(p1.x - 6, p1.y + 3, 5, 6); ctx.fillRect(p1.x + 1, p1.y + 4, 5, 5);
    } else {
      const gh = 0.95 + lv * 0.20;
      drawIsoBox(ctx, iso, x0, y0, 0, sx, sy, gh, {
        top: "#2f222a", left: "#2c2232", right: "#462b24", timber: lv >= 2, masonry: lv < 2
      });
      drawIsoRoof(ctx, iso, x0, y0, gh, sx, sy, 0.72, {
        ridgeAlongX: true,
        slopeFront: lv >= 3 ? "#6b1824" : "#4a1b24",
        slopeBack: "#240e16",
        gable: "#38221e",
        ridgeGlow: lv >= 3 ? "rgba(250, 204, 21, 0.72)" : "rgba(248, 113, 113, 0.35)"
      });
      drawIsoWindow(ctx, iso, "left", x0 + 0.45, y0 + sy + 0.01, 0.14, 0.56, 0.60, "#fde047");
      // Алый флаг Гильдии на крыше
      const fBase = iso(x0 + sx * 0.5, y0 + sy * 0.5, gh + 0.68);
      const fTop = iso(x0 + sx * 0.5, y0 + sy * 0.5, gh + 1.42);
      ctx.strokeStyle = "#e2b258"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(fBase.x, fBase.y); ctx.lineTo(fTop.x, fTop.y); ctx.stroke();
      ctx.fillStyle = "#dc2626"; ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(fTop.x, fTop.y); ctx.lineTo(fTop.x + 16, fTop.y + 4); ctx.lineTo(fTop.x, fTop.y + 9);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }

  // Мягкая готическая виньетка по краям экрана
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.62)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  return off;
}

// =========================================================================
// ЖИВОЙ СЛОЙ ПОВЕРХ КЭША ЗАСТАВЫ (ОГОНЬ, ДЫМ ТРУБ, ЛЕВИТАЦИЯ КРИСТАЛЛА, МАЯК)
// =========================================================================
export function drawIsoHubLive(ctx, w, h, t, buildings) {
  const { iso } = createIsoProjector(w, h);
  const b = { tavern: 0, forge: 0, shrine: 0, guild: 0, tower: 0, ...buildings };

  // 1. Живое пламя центрального костра + мягкое пульсирующее освещение площади
  const fp = iso(0, 0, 0.05);
  const flk = 0.88 + Math.sin(t * 9.5) * 0.10 + Math.sin(t * 17) * 0.05;
  const fg = ctx.createRadialGradient(fp.x, fp.y - 4, 2, fp.x, fp.y - 4, 54 * flk);
  fg.addColorStop(0, "rgba(255, 190, 72, 0.42)");
  fg.addColorStop(0.5, "rgba(234, 88, 12, 0.14)");
  fg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.arc(fp.x, fp.y - 4, 54 * flk, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = "#ff7a18";
  ctx.beginPath();
  ctx.moveTo(fp.x - 7, fp.y + 2);
  ctx.quadraticCurveTo(fp.x + Math.sin(t * 12) * 2.5, fp.y - 16 * flk, fp.x + 7, fp.y + 2);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = "#ffe985";
  ctx.beginPath();
  ctx.moveTo(fp.x - 3.5, fp.y + 1);
  ctx.quadraticCurveTo(fp.x - Math.sin(t * 14) * 1.5, fp.y - 9 * flk, fp.x + 3.5, fp.y + 1);
  ctx.closePath(); ctx.fill();

  // 2. Дым из трубы Таверны (ур. 2+) и Кузницы (ур. 1+)
  const drawSmoke = (originPt, tint) => {
    for (let i = 0; i < 4; i++) {
      const cyc = (t * 0.45 + i * 0.25) % 1;
      const sx = originPt.x + Math.sin(t * 1.6 + i * 2) * (5 + cyc * 10) + cyc * 8;
      const sy = originPt.y - cyc * 28;
      const r = 3 + cyc * 7;
      ctx.fillStyle = `rgba(${tint}, ${(1 - cyc) * 0.24})`;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
  };
  if (b.tavern >= 2) {
    drawSmoke(iso(-3.0, -3.0, 3.15), "210, 200, 215");
  }
  if (b.forge >= 1) {
    const fh = 0.95 + (b.forge >= 2 ? 0.30 : 0);
    drawSmoke(iso(-3.66, -0.06, fh + 1.15 + b.forge * 0.18), "255, 160, 110");
  }

  // 3. Парящий кристалл над Святилищем Фокуса (ур. 2+)
  if (b.shrine >= 2) {
    const oh = 0.95 + b.shrine * 0.25;
    const cp = iso(-1.07, 2.13, 0.85 + oh + Math.sin(t * 2.8) * 0.14);
    const cg = ctx.createRadialGradient(cp.x, cp.y, 1, cp.x, cp.y, 20);
    cg.addColorStop(0, "rgba(104, 232, 255, 0.72)");
    cg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cp.x, cp.y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.moveTo(cp.x, cp.y - 6); ctx.lineTo(cp.x + 4, cp.y); ctx.lineTo(cp.x, cp.y + 6); ctx.lineTo(cp.x - 4, cp.y);
    ctx.closePath(); ctx.fill();
  }

  // 4. Астральный Маяк Сторожевой Башни (ур. 3)
  if (b.tower >= 3) {
    const bp = iso(1.59, -3.36, 4.55 + Math.sin(t * 2.4) * 0.08);
    const pulse = 0.85 + Math.sin(t * 3.5) * 0.15;
    const bg = ctx.createRadialGradient(bp.x, bp.y, 2, bp.x, bp.y, 44 * pulse);
    bg.addColorStop(0, "rgba(232, 140, 255, 0.88)");
    bg.addColorStop(0.45, "rgba(104, 224, 255, 0.30)");
    bg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bp.x, bp.y, 44 * pulse, 0, Math.PI * 2); ctx.fill();

    // Лучи звезды маяка
    ctx.save();
    ctx.translate(bp.x, bp.y);
    ctx.rotate(t * 0.55);
    ctx.strokeStyle = "rgba(245, 220, 255, 0.7)";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.moveTo(0, -14); ctx.lineTo(0, 14); ctx.stroke();
    ctx.restore();
  }
}
