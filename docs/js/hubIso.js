// =========================================================================
// ХУДОЖЕСТВЕННАЯ ИЗОМЕТРИЧЕСКАЯ ДИОРАМА ЗАСТАВЫ «ПОСЛЕДНЯЯ ГРАНЬ» (v6.0)
// Максимальная векторная детализация в духе Darkest Dungeon / Hades:
// 100% статики предрендерится в offscreen-кэш + дешёвый живой слой (0 shadowBlur)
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
  const cy = h * 0.67;
  const u = Math.min(w / 12.6, h / 8.5);
  const iso = (gx, gy, gz = 0) => ({
    x: cx + (gx - gy) * u,
    y: cy + (gx + gy) * u * 0.49 - gz * u * 0.84
  });
  return { cx, cy, u, iso };
}

function poly(ctx, pts, fill, stroke = null, lw = 1.35) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
    else ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function softGlow(ctx, x, y, r, rgbaInner, alpha = 1.0) {
  const g = ctx.createRadialGradient(x, y, 0.5, x, y, r);
  g.addColorStop(0, rgbaInner);
  g.addColorStop(0.38, rgbaInner);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Изометрический объёмный блок с 3-гранным освещением, кладкой/фахверком, карнизом и мягкой тенью
function drawIsoBlock(ctx, iso, x0, y0, z0, sx, sy, sz, st = {}) {
  const ink = st.ink || "#07050b";
  const lw = st.lw || 1.3;

  if (st.shadow !== false && z0 <= 0.12) {
    const sh = [
      iso(x0, y0 + sy, 0.01),
      iso(x0 + sx, y0 + sy, 0.01),
      iso(x0 + sx + sz * 0.50, y0 + sy + sz * 0.26, 0.01),
      iso(x0 + sz * 0.50, y0 + sy + sz * 0.26, 0.01)
    ];
    poly(ctx, sh, "rgba(0, 0, 0, 0.44)");
  }

  const p000 = iso(x0, y0, z0);
  const p100 = iso(x0 + sx, y0, z0);
  const p010 = iso(x0, y0 + sy, z0);
  const p110 = iso(x0 + sx, y0 + sy, z0);
  const p001 = iso(x0, y0, z0 + sz);
  const p101 = iso(x0 + sx, y0, z0 + sz);
  const p011 = iso(x0, y0 + sy, z0 + sz);
  const p111 = iso(x0 + sx, y0 + sy, z0 + sz);

  const gLeft = ctx.createLinearGradient(0, p011.y, 0, p110.y);
  gLeft.addColorStop(0, st.leftTop || st.left || "#342d44");
  gLeft.addColorStop(1, st.leftBot || "#15111f");

  const gRight = ctx.createLinearGradient(0, p111.y, 0, p100.y);
  gRight.addColorStop(0, st.rightTop || st.right || "#52382b");
  gRight.addColorStop(1, st.rightBot || "#211410");

  poly(ctx, [p010, p110, p111, p011], gLeft, ink, lw);
  poly(ctx, [p110, p100, p101, p111], gRight, ink, lw);
  if (!st.noTop) {
    poly(ctx, [p001, p101, p111, p011], st.top || "#3e354c", ink, lw);
  }

  // Текстура стен: фахверковые балки или резная каменная кладка с угловыми рустами
  if (st.timber) {
    ctx.strokeStyle = st.timberCol || "#190f0a";
    ctx.lineWidth = 1.85;
    const drawTimber = (a0, b0, a1, b1) => {
      const m0x = (a0.x + b0.x) * 0.5, m0y = (a0.y + b0.y) * 0.5;
      const m1x = (a1.x + b1.x) * 0.5, m1y = (a1.y + b1.y) * 0.5;
      ctx.beginPath();
      ctx.moveTo(a0.x, a0.y); ctx.lineTo(b0.x, b0.y);
      ctx.moveTo(a1.x, a1.y); ctx.lineTo(b1.x, b1.y);
      ctx.moveTo(m0x, m0y); ctx.lineTo(m1x, m1y);
      ctx.moveTo(a0.x, a0.y); ctx.lineTo(m1x, m1y);
      ctx.moveTo(b0.x, b0.y); ctx.lineTo(m1x, m1y);
      ctx.stroke();
    };
    drawTimber(p010, p110, p011, p111);
    drawTimber(p110, p100, p111, p101);
  } else if (st.masonry) {
    ctx.strokeStyle = "rgba(0, 0, 0, 0.44)";
    ctx.lineWidth = 0.9;
    const rows = Math.max(2, Math.round(sz * 3.0));
    for (let r = 1; r < rows; r++) {
      const f = r / rows;
      const a = iso(x0, y0 + sy, z0 + sz * f);
      const m = iso(x0 + sx, y0 + sy, z0 + sz * f);
      const b = iso(x0 + sx, y0, z0 + sz * f);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(m.x, m.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      // Ступенчатые вертикальные швы кирпичей/блоков
      const off = r % 2 === 0 ? 0.33 : 0.62;
      const v1a = iso(x0 + sx * off, y0 + sy, z0 + sz * ((r - 1) / rows));
      const v1b = iso(x0 + sx * off, y0 + sy, z0 + sz * f);
      const v2a = iso(x0 + sx, y0 + sy * off, z0 + sz * ((r - 1) / rows));
      const v2b = iso(x0 + sx, y0 + sy * off, z0 + sz * f);
      ctx.beginPath();
      ctx.moveTo(v1a.x, v1a.y); ctx.lineTo(v1b.x, v1b.y);
      ctx.moveTo(v2a.x, v2a.y); ctx.lineTo(v2b.x, v2b.y);
      ctx.stroke();
    }
  }

  // Контровой световой блик по ближнему ребру и верхней кромке
  ctx.strokeStyle = st.edgeRim || "rgba(255, 224, 170, 0.28)";
  ctx.lineWidth = 1.15;
  ctx.beginPath(); ctx.moveTo(p110.x, p110.y); ctx.lineTo(p111.x, p111.y); ctx.stroke();
}

// Двускатная изометрическая крыша с черепичной текстурой, коньком и свесами
function drawIsoGableRoof(ctx, iso, x0, y0, z0, sx, sy, roofH, opts = {}) {
  const ov = opts.overhang || 0.18;
  const rx0 = x0 - ov, ry0 = y0 - ov, rsx = sx + ov * 2, rsy = sy + ov * 2;
  const ink = "#07050b";
  const ridgeAlongX = opts.ridgeAlongX !== false;

  if (ridgeAlongX) {
    const midY = ry0 + rsy * 0.5;
    const e00 = iso(rx0, ry0, z0);
    const e10 = iso(rx0 + rsx, ry0, z0);
    const e01 = iso(rx0, ry0 + rsy, z0);
    const e11 = iso(rx0 + rsx, ry0 + rsy, z0);
    const r0 = iso(rx0, midY, z0 + roofH);
    const r1 = iso(rx0 + rsx, midY, z0 + roofH);

    poly(ctx, [e00, e10, r1, r0], opts.backCol || "#171120", ink, 1.3);

    const gFront = ctx.createLinearGradient(0, r0.y, 0, e11.y);
    gFront.addColorStop(0, opts.frontTop || "#542739");
    gFront.addColorStop(0.55, opts.frontMid || "#341926");
    gFront.addColorStop(1, opts.frontBot || "#180d14");
    poly(ctx, [e01, e11, r1, r0], gFront, ink, 1.5);

    poly(ctx, [e11, e10, r1], opts.gable || "#3f2b22", ink, 1.4);
    const gMid = iso(rx0 + rsx, midY, z0);
    ctx.strokeStyle = "#190e09"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(gMid.x, gMid.y); ctx.lineTo(r1.x, r1.y); ctx.stroke();

    // Черепица на переднем скате
    ctx.strokeStyle = "rgba(0, 0, 0, 0.36)"; ctx.lineWidth = 0.95;
    for (let s = 1; s <= 4; s++) {
      const f = s / 5;
      const a = iso(rx0, ry0 + rsy - (rsy * 0.5) * f, z0 + roofH * f);
      const b = iso(rx0 + rsx, ry0 + rsy - (rsy * 0.5) * f, z0 + roofH * f);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    // Резной золотой/лунный конёк
    ctx.strokeStyle = opts.ridgeCol || "rgba(255, 224, 155, 0.55)";
    ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.moveTo(r0.x, r0.y); ctx.lineTo(r1.x, r1.y); ctx.stroke();
    ctx.strokeStyle = "rgba(255, 214, 150, 0.25)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(e01.x, e01.y); ctx.lineTo(e11.x, e11.y); ctx.stroke();
  } else {
    const midX = rx0 + rsx * 0.5;
    const e00 = iso(rx0, ry0, z0);
    const e10 = iso(rx0 + rsx, ry0, z0);
    const e01 = iso(rx0, ry0 + rsy, z0);
    const e11 = iso(rx0 + rsx, ry0 + rsy, z0);
    const r0 = iso(midX, ry0, z0 + roofH);
    const r1 = iso(midX, ry0 + rsy, z0 + roofH);

    poly(ctx, [e00, e01, r1, r0], opts.backCol || "#171120", ink, 1.3);
    const gFront = ctx.createLinearGradient(0, r0.y, 0, e11.y);
    gFront.addColorStop(0, opts.frontTop || "#5c2b1e");
    gFront.addColorStop(1, opts.frontBot || "#1e100d");
    poly(ctx, [e10, e11, r1, r0], gFront, ink, 1.5);
    poly(ctx, [e01, e11, r1], opts.gable || "#2f1f1a", ink, 1.4);

    ctx.strokeStyle = "rgba(0, 0, 0, 0.36)"; ctx.lineWidth = 0.95;
    for (let s = 1; s <= 4; s++) {
      const f = s / 5;
      const a = iso(rx0 + rsx - (rsx * 0.5) * f, ry0, z0 + roofH * f);
      const b = iso(rx0 + rsx - (rsx * 0.5) * f, ry0 + rsy, z0 + roofH * f);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.strokeStyle = opts.ridgeCol || "rgba(255, 214, 145, 0.48)";
    ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.moveTo(r0.x, r0.y); ctx.lineTo(r1.x, r1.y); ctx.stroke();
  }
}

// Стрельчатое готическое окно с переплётом и разливающимся светом на брусчатку
function drawGothicWindow(ctx, iso, face, x, y, z, wSpan, hSpan, col = "#ffbe4f", spillGround = false) {
  let pts;
  if (face === "left") {
    pts = [
      iso(x, y, z), iso(x + wSpan, y, z),
      iso(x + wSpan, y, z + hSpan),
      iso(x + wSpan * 0.5, y, z + hSpan + 0.15),
      iso(x, y, z + hSpan)
    ];
  } else {
    pts = [
      iso(x, y, z), iso(x, y + wSpan, z),
      iso(x, y + wSpan, z + hSpan),
      iso(x, y + wSpan * 0.5, z + hSpan + 0.15),
      iso(x, y, z + hSpan)
    ];
  }

  const mid = { x: (pts[0].x + pts[2].x) * 0.5, y: (pts[0].y + pts[2].y) * 0.5 };
  softGlow(ctx, mid.x, mid.y, 26, col, 0.38);

  if (spillGround) {
    const gp = face === "left" ? iso(x + wSpan * 0.5, y + 0.55, 0.02) : iso(x + 0.55, y + wSpan * 0.5, 0.02);
    softGlow(ctx, gp.x, gp.y, 26, col, 0.24);
  }

  poly(ctx, pts, col, "#0b0605", 1.4);
  // Внутренняя рама + готический переплёт
  ctx.strokeStyle = "rgba(18, 9, 5, 0.78)"; ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo((pts[0].x + pts[1].x) * 0.5, (pts[0].y + pts[1].y) * 0.5); ctx.lineTo(pts[3].x, pts[3].y);
  ctx.moveTo((pts[0].x + pts[4].x) * 0.5, (pts[0].y + pts[4].y) * 0.5); ctx.lineTo((pts[1].x + pts[2].x) * 0.5, (pts[1].y + pts[2].y) * 0.5);
  ctx.stroke();
}

function drawIsoSpire(ctx, iso, cx, cy, z0, r, h, cLeft, cRight) {
  const ink = "#07050b";
  const tip = iso(cx, cy, z0 + h);
  const pS = iso(cx + r, cy + r, z0);
  const pW = iso(cx - r, cy + r, z0);
  const pE = iso(cx + r, cy - r, z0);
  poly(ctx, [pW, pS, tip], cLeft, ink, 1.4);
  poly(ctx, [pS, pE, tip], cRight, ink, 1.4);
  ctx.strokeStyle = "rgba(255, 240, 200, 0.38)"; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(pS.x, pS.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
}

function drawStreetLantern(ctx, iso, gx, gy, col = "#ffbe4f") {
  const b = iso(gx, gy, 0);
  const t = iso(gx, gy, 1.12);
  const arm = iso(gx + 0.22, gy + 0.12, 1.05);
  ctx.strokeStyle = "#16141d"; ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(t.x, t.y); ctx.lineTo(arm.x, arm.y); ctx.stroke();
  softGlow(ctx, arm.x, arm.y + 4, 24, col, 0.42);
  softGlow(ctx, b.x, b.y, 18, col, 0.20);
  ctx.fillStyle = col; ctx.strokeStyle = "#0a070c"; ctx.lineWidth = 1.0;
  ctx.fillRect(arm.x - 2.5, arm.y + 1, 5, 6);
  ctx.strokeRect(arm.x - 2.5, arm.y + 1, 5, 6);
}

function drawDetailedPine(ctx, x, y, h, darkCol, rimCol) {
  ctx.fillStyle = darkCol;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + h * 0.22, y - h * 0.64); ctx.lineTo(x + h * 0.10, y - h * 0.66);
  ctx.lineTo(x + h * 0.30, y - h * 0.34); ctx.lineTo(x + h * 0.15, y - h * 0.37);
  ctx.lineTo(x + h * 0.38, y); ctx.lineTo(x - h * 0.38, y);
  ctx.lineTo(x - h * 0.15, y - h * 0.37); ctx.lineTo(x - h * 0.30, y - h * 0.34);
  ctx.lineTo(x - h * 0.10, y - h * 0.66); ctx.lineTo(x - h * 0.22, y - h * 0.64);
  ctx.closePath(); ctx.fill();

  ctx.strokeStyle = rimCol; ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x, y - h); ctx.lineTo(x - h * 0.22, y - h * 0.64);
  ctx.moveTo(x - h * 0.10, y - h * 0.66); ctx.lineTo(x - h * 0.30, y - h * 0.34);
  ctx.stroke();
}

// =========================================================================
// ПРЕДРЕНДЕР ВЫСОКОДЕТАЛИЗИРОВАННОЙ ИЗОМЕТРИЧЕСКОЙ ЗАСТАВЫ
// =========================================================================
export function renderIsoHubCanvas(w, h, dpr, buildings) {
  const off = document.createElement("canvas");
  off.width = Math.round(w * dpr);
  off.height = Math.round(h * dpr);
  const ctx = off.getContext("2d");
  ctx.scale(dpr, dpr);

  const { u, iso } = createIsoProjector(w, h);
  const rng = mulberry32(202607);
  const b = { tavern: 0, forge: 0, shrine: 0, guild: 0, tower: 0, ...buildings };

  // 1. ЖИВОПИСНОЕ НОЧНОЕ НЕБО + МЛЕЧНЫЙ ПУТЬ + ЛУННЫЕ ЛУЧИ
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0.00, "#04050e");
  sky.addColorStop(0.26, "#10142c");
  sky.addColorStop(0.54, "#241d38");
  sky.addColorStop(0.75, "#3f242c");
  sky.addColorStop(1.00, "#09060d");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Туманная полоса звёздного неба по диагонали
  ctx.save();
  ctx.translate(w * 0.5, h * 0.20);
  ctx.rotate(-0.22);
  const neb = ctx.createLinearGradient(0, -34, 0, 34);
  neb.addColorStop(0, "rgba(130, 110, 210, 0)");
  neb.addColorStop(0.5, "rgba(140, 128, 224, 0.13)");
  neb.addColorStop(1, "rgba(130, 110, 210, 0)");
  ctx.fillStyle = neb;
  ctx.fillRect(-w * 0.7, -34, w * 1.4, 68);
  ctx.restore();

  for (let i = 0; i < 82; i++) {
    const sx = rng() * w, sy = rng() * h * 0.48;
    const bright = rng() > 0.84;
    ctx.fillStyle = bright ? "rgba(255,242,202,0.92)" : "rgba(190,218,255,0.48)";
    const r = bright ? 1.35 : 0.55 + rng() * 0.85;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    if (bright) {
      ctx.strokeStyle = "rgba(255,242,202,0.45)"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(sx - 4, sy); ctx.lineTo(sx + 4, sy); ctx.moveTo(sx, sy - 4); ctx.lineTo(sx, sy + 4); ctx.stroke();
    }
  }

  // Луна с кратерами и мягкими косыми лучами света
  const mx = w * 0.16, my = h * 0.21;
  softGlow(ctx, mx, my, 92, "rgba(232, 234, 218, 0.85)", 0.28);
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = "#e8e4ff";
  ctx.beginPath(); ctx.moveTo(mx - 12, my + 8); ctx.lineTo(mx + 22, my - 8); ctx.lineTo(mx + 145, h * 0.75); ctx.lineTo(mx + 40, h * 0.75); ctx.closePath(); ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#f7f0dc";
  ctx.beginPath(); ctx.arc(mx, my, 18.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(168, 158, 142, 0.36)";
  ctx.beginPath(); ctx.arc(mx - 6, my - 4, 4.2, 0, Math.PI * 2); ctx.arc(mx + 3, my + 6, 3.0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#10142a";
  ctx.beginPath(); ctx.arc(mx + 7.5, my - 5, 16, 0, Math.PI * 2); ctx.fill();

  // Дальние горные хребты и силуэт далёких готических руин
  ctx.fillStyle = "#12152b";
  ctx.beginPath();
  ctx.moveTo(0, h * 0.56); ctx.lineTo(w * 0.11, h * 0.26); ctx.lineTo(w * 0.26, h * 0.39);
  ctx.lineTo(w * 0.45, h * 0.19); ctx.lineTo(w * 0.64, h * 0.35); ctx.lineTo(w * 0.84, h * 0.21);
  ctx.lineTo(w, h * 0.36); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

  // Долинный туман между горами и утёсом
  const mist = ctx.createLinearGradient(0, h * 0.29, 0, h * 0.58);
  mist.addColorStop(0, "rgba(130, 148, 205, 0)");
  mist.addColorStop(0.55, "rgba(116, 136, 192, 0.20)");
  mist.addColorStop(1, "rgba(18, 14, 24, 0)");
  ctx.fillStyle = mist; ctx.fillRect(0, h * 0.29, w, h * 0.29);

  // Хвойный лес по склону за стенами
  for (let i = 0; i < 22; i++) {
    const px = (i / 21) * w + (rng() - 0.5) * 14;
    const py = h * (0.42 + rng() * 0.12);
    drawDetailedPine(ctx, px, py, 20 + rng() * 27, i % 2 ? "#090b15" : "#101526", "rgba(186, 210, 248, 0.24)");
  }

  // 2. СКУЛЬПТУРНЫЙ СКАЛИСТЫЙ УТЁС ПОД ЗАСТАВОЙ (ФАСЕТНЫЕ СКАЛЫ + КОРНИ + ВРАТА ПОДЗЕМЕЛЬЯ)
  const R = 4.70;
  const tN = iso(-R, -R, 0), tE = iso(R, -R, 0), tS = iso(R, R, 0), tW = iso(-R, R, 0);

  // Рельефный многогранный каменный обрыв слева и справа
  const cliffLeftPts = [
    tW, tS,
    iso(R, R, -2.6), iso(R * 0.45, R, -2.0), iso(0, R, -2.7), iso(-R * 0.55, R, -1.9), iso(-R, R, -2.3)
  ];
  const cliffRightPts = [
    tS, tE,
    iso(R, -R, -2.3), iso(R, -R * 0.45, -1.9), iso(R, 0.1, -2.7), iso(R, R * 0.55, -2.1), iso(R, R, -2.6)
  ];
  const gCL = ctx.createLinearGradient(tW.x, tW.y, tS.x, tS.y + 70);
  gCL.addColorStop(0, "#29263a"); gCL.addColorStop(0.55, "#171424"); gCL.addColorStop(1, "#07060c");
  const gCR = ctx.createLinearGradient(tS.x, tS.y, tE.x, tE.y + 70);
  gCR.addColorStop(0, "#38282b"); gCR.addColorStop(0.55, "#1d141a"); gCR.addColorStop(1, "#08060c");
  poly(ctx, cliffLeftPts, gCL, "#050408", 1.5);
  poly(ctx, cliffRightPts, gCR, "#050408", 1.5);

  // Скальные фасеты и свисающие тёмные лозы/плющ по краю обрыва
  for (let i = -3.4; i <= 3.2; i += 1.45) {
    const f1 = iso(i, R, 0), f2 = iso(i + 0.7, R, 0), f3 = iso(i + 0.35, R, -1.55);
    poly(ctx, [f1, f2, f3], "rgba(0,0,0,0.28)", "rgba(255,235,205,0.08)", 0.8);
    // Свисающий плющ
    ctx.strokeStyle = "rgba(44, 102, 68, 0.48)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(f1.x, f1.y); ctx.quadraticCurveTo(f1.x + 3, f1.y + 14, f1.x - 2, f1.y + 24); ctx.stroke();
  }

  // КАМЕННАЯ МОЩЁНАЯ ПЛОЩАДЬ С ОТБЛЕСКОМ ЦЕНТРАЛЬНОГО КОСТРА
  const firePt = iso(0, 0, 0);
  const plazaGrad = ctx.createRadialGradient(firePt.x, firePt.y, 4, firePt.x, firePt.y, u * 5.8);
  plazaGrad.addColorStop(0.00, "#663c1c");
  plazaGrad.addColorStop(0.28, "#382424");
  plazaGrad.addColorStop(0.64, "#211e2e");
  plazaGrad.addColorStop(1.00, "#121220");
  poly(ctx, [tN, tE, tS, tW], plazaGrad, "#09070d", 1.8);

  // Изометрическая брусчатка со скосами и мхом по краям
  for (let gx = -4; gx < 4; gx++) {
    for (let gy = -4; gy < 4; gy++) {
      const p0 = iso(gx, gy, 0), p1 = iso(gx + 1, gy, 0), p2 = iso(gx + 1, gy + 1, 0), p3 = iso(gx, gy + 1, 0);
      const dist = Math.hypot(gx + 0.5, gy + 0.5);
      const v = rng();
      let fill;
      if (dist > 3.55 && v < 0.38) fill = "rgba(42, 96, 62, 0.24)";
      else if (v > 0.66) fill = "rgba(255, 228, 185, 0.06)";
      else if (v < 0.28) fill = "rgba(0, 0, 0, 0.24)";
      else fill = "rgba(0, 0, 0, 0.06)";
      poly(ctx, [p0, p1, p2, p3], fill, "rgba(0,0,0,0.38)", 0.85);
    }
  }

  // Латунная мозаика-астролябия в центре площади вокруг костра
  const ringOuter = [], ringInner = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    ringOuter.push(iso(Math.cos(a) * 1.42, Math.sin(a) * 1.42, 0.01));
    ringInner.push(iso(Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0.01));
  }
  poly(ctx, ringOuter, "rgba(255, 184, 76, 0.08)", "rgba(226, 184, 96, 0.38)", 1.3);
  poly(ctx, ringInner, "rgba(255, 160, 56, 0.12)", "rgba(226, 184, 96, 0.28)", 1.0);
  // 4 золотых луча-дорожки от костра к зданиям
  ctx.strokeStyle = "rgba(226, 184, 96, 0.22)"; ctx.lineWidth = 1.4;
  [[-1.4, 0, -2.5, 0], [1.4, 0, 2.3, 0], [0, -1.4, 0, -2.2], [0, 1.4, 0, 2.4]].forEach(([x1, y1, x2, y2]) => {
    const a = iso(x1, y1, 0.01), bp = iso(x2, y2, 0.01);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(bp.x, bp.y); ctx.stroke();
  });

  // Задняя крепостная стена с зубцами и угловыми башенками-жаровнями
  for (let i = -4.3; i <= 3.7; i += 1.28) {
    drawIsoBlock(ctx, iso, i, -4.64, 0, 1.08, 0.34, 0.62, {
      top: "#36334a", leftTop: "#252438", rightTop: "#32283a", shadow: false, lw: 1.0
    });
    drawIsoBlock(ctx, iso, -4.64, i, 0, 0.34, 1.08, 0.62, {
      top: "#36334a", leftTop: "#232236", rightTop: "#302638", shadow: false, lw: 1.0
    });
  }

  // КАМЕННАЯ ЛЕСТНИЦА И ВРАТА В ПОДЗЕМЕЛЬЕ (передний-правый край утёса)
  for (let s = 0; s < 3; s++) {
    drawIsoBlock(ctx, iso, 0.85 + s * 0.44, 3.62, -s * 0.12, 0.42, 0.98, 0.12, {
      top: "#3a303a", leftTop: "#1f1b2a", rightTop: "#2f2228", shadow: false, lw: 0.9
    });
  }
  const gateGlowPt = iso(2.50, 4.35, -0.30);
  softGlow(ctx, gateGlowPt.x, gateGlowPt.y, 30, "#ff6824", 0.42);
  drawIsoBlock(ctx, iso, 2.08, 4.02, -0.45, 0.92, 0.58, 0.92, {
    top: "#322c3d", leftTop: "#1e1a2a", rightTop: "#322022", masonry: true, shadow: false
  });
  drawGothicWindow(ctx, iso, "left", 2.26, 4.61, -0.42, 0.54, 0.66, "#2c0907", false);

  // =========================================================================
  // 3. ПЯТЬ АРХИТЕКТУРНЫХ СТРОЕНИЙ (СОРТИРОВКА ПО ГЛУБИНЕ ОТ ЗАДНИКА К ПЕРЕДУ)
  // =========================================================================

  // --- [1] ТАВЕРНА «ПОСЛЕДНЯЯ ГРАНЬ» (задний центр) ---
  {
    const lv = b.tavern;
    const x0 = -3.45, y0 = -3.55, sx = 2.60, sy = 2.08;
    drawIsoBlock(ctx, iso, x0 - 0.12, y0 - 0.12, 0, sx + 0.24, sy + 0.24, 0.24, {
      top: "#393040", leftTop: "#262132", rightTop: "#382926", shadow: true
    });
    if (lv === 0) {
      drawIsoBlock(ctx, iso, x0, y0, 0.24, sx, sy, 0.86, {
        top: "#201715", leftTop: "#2c2534", rightTop: "#3d2820", masonry: true
      });
      ctx.strokeStyle = "#623f26"; ctx.lineWidth = 2.2;
      for (let rx = 0.2; rx <= sx - 0.2; rx += 0.56) {
        const a = iso(x0 + rx, y0 + sy, 1.10);
        const top = iso(x0 + rx, y0 + sy * 0.5, 1.70 + (rx % 0.35));
        const bPt = iso(x0 + rx, y0, 1.10);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(top.x, top.y); ctx.lineTo(bPt.x, bPt.y); ctx.stroke();
      }
      drawGothicWindow(ctx, iso, "left", x0 + 0.98, y0 + sy + 0.01, 0.26, 0.56, 0.72, "#4a2412", false);
    } else {
      const h1 = 1.04;
      const h2 = lv >= 2 ? 0.80 : 0;
      const topZ = 0.24 + h1 + h2;
      drawIsoBlock(ctx, iso, x0, y0, 0.24, sx, sy, h1, {
        top: "#312624", leftTop: "#342d42", leftBot: "#1c1726", rightTop: "#523728", rightBot: "#261711", masonry: true
      });
      // Каменное крыльцо + бочки с элем
      drawIsoBlock(ctx, iso, x0 + 0.82, y0 + sy, 0.02, 0.92, 0.48, 0.18, {
        top: "#543722", leftTop: "#321f13", rightTop: "#422919", shadow: false
      });
      if (lv >= 2) {
        drawIsoBlock(ctx, iso, x0 - 0.09, y0 - 0.09, 0.24 + h1, sx + 0.18, sy + 0.18, h2, {
          top: "#422e24", leftTop: "#584646", leftBot: "#2e232a", rightTop: "#78523a", rightBot: "#3f281b", timber: true
        });
      }
      drawIsoGableRoof(
        ctx, iso,
        x0 - (lv >= 2 ? 0.09 : 0), y0 - (lv >= 2 ? 0.09 : 0), topZ,
        sx + (lv >= 2 ? 0.18 : 0), sy + (lv >= 2 ? 0.18 : 0),
        0.96 + lv * 0.08,
        {
          frontTop: lv >= 4 ? "#782034" : lv >= 3 ? "#5e253a" : "#402838",
          frontMid: lv >= 4 ? "#4a1422" : "#2c1824",
          frontBot: "#1a0e16",
          gable: "#52382b",
          ridgeCol: lv >= 3 ? "rgba(255, 224, 118, 0.88)" : "rgba(255, 224, 175, 0.38)"
        }
      );
      // Слуховое окошко-дормер на крыше (ур. 3+)
      if (lv >= 3) {
        drawIsoBlock(ctx, iso, x0 + 0.96, y0 + sy * 0.56, topZ + 0.12, 0.68, 0.60, 0.48, {
          top: "#4a2434", leftTop: "#543c38", rightTop: "#6c4832", shadow: false, lw: 1.1
        });
        drawGothicWindow(ctx, iso, "left", x0 + 1.12, y0 + sy * 0.56 + 0.61, topZ + 0.16, 0.34, 0.34, "#ffe68a", false);
      }
      // Каменная труба камина (ур. 2+)
      if (lv >= 2) {
        drawIsoBlock(ctx, iso, x0 + 0.22, y0 + 0.22, topZ + 0.28, 0.46, 0.46, 1.08, {
          top: "#1b1720", leftTop: "#383244", rightTop: "#4f3a31", shadow: false, masonry: true
        });
      }
      drawGothicWindow(ctx, iso, "left", x0 + 1.00, y0 + sy + 0.01, 0.26, 0.58, 0.74, "#ffae38", true);
      drawGothicWindow(ctx, iso, "left", x0 + 0.22, y0 + sy + 0.01, 0.54, 0.46, 0.46, "#ffd166", true);
      drawGothicWindow(ctx, iso, "left", x0 + 1.84, y0 + sy + 0.01, 0.54, 0.46, 0.46, "#ffd166", true);
      if (lv >= 2) {
        drawGothicWindow(ctx, iso, "left", x0 + 0.44, y0 + sy + 0.10, 1.42, 0.48, 0.48, "#ffe48a", false);
        drawGothicWindow(ctx, iso, "left", x0 + 1.58, y0 + sy + 0.10, 1.42, 0.48, 0.48, "#ffe48a", false);
        drawGothicWindow(ctx, iso, "right", x0 + sx + 0.10, y0 + 0.72, 1.42, 0.50, 0.48, "#ffd166", false);
      }
      // Кованая золотая вывеска (ур. 3+)
      if (lv >= 3) {
        const sA = iso(x0 + sx, y0 + sy, 1.08), sB = iso(x0 + sx + 0.62, y0 + sy, 1.08);
        ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 1.9;
        ctx.beginPath(); ctx.moveTo(sA.x, sA.y); ctx.lineTo(sB.x, sB.y); ctx.stroke();
        ctx.fillStyle = "#f59e0b"; ctx.strokeStyle = "#09060a"; ctx.lineWidth = 1.1;
        ctx.fillRect(sB.x - 5, sB.y + 1, 10, 9); ctx.strokeRect(sB.x - 5, sB.y + 1, 10, 9);
      }
      // Королевские знамёна (ур. 4)
      if (lv >= 4) {
        [iso(x0 + 0.12, y0 + sy + 0.11, 1.20), iso(x0 + sx - 0.12, y0 + sy + 0.11, 1.20)].forEach((bp) => {
          ctx.fillStyle = "#b91c1c"; ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(bp.x - 4.5, bp.y); ctx.lineTo(bp.x + 4.5, bp.y);
          ctx.lineTo(bp.x + 4.5, bp.y + 19); ctx.lineTo(bp.x, bp.y + 14); ctx.lineTo(bp.x - 4.5, bp.y + 19);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        });
      }
    }
    // Бочки и ящики с припасами у стены
    [iso(x0 + 0.24, y0 + sy + 0.36, 0.18), iso(x0 + 0.56, y0 + sy + 0.36, 0.18)].forEach((bp) => {
      ctx.fillStyle = "#522e19"; ctx.strokeStyle = "#09060a"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(bp.x, bp.y, 4.6, 6.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
  }

  // --- [2] КУЗНИЦА МАСТЕРА (слева) ---
  {
    const lv = b.forge;
    const x0 = -4.15, y0 = -0.58, sx = 1.78, sy = 1.68;
    if (lv >= 3) {
      // Раскалённые рунные каналы в полу перед Кузницей Богов!
      const cA = iso(x0 + sx, y0 + 0.78, 0.02), cB = iso(x0 + sx + 0.95, y0 + 0.78, 0.02);
      ctx.strokeStyle = "rgba(255, 102, 24, 0.78)"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(cA.x, cA.y); ctx.lineTo(cB.x, cB.y); ctx.stroke();
      softGlow(ctx, (cA.x + cB.x) * 0.5, (cA.y + cB.y) * 0.5, 22, "#ff5a18", 0.34);
    }
    if (lv === 0) {
      drawIsoBlock(ctx, iso, x0, y0, 0, sx, sy, 0.38, {
        top: "#282433", leftTop: "#1b1926", rightTop: "#2b2022", masonry: true
      });
      drawIsoBlock(ctx, iso, x0 + 0.58, y0 + 0.58, 0.38, 0.52, 0.36, 0.32, {
        top: "#6b7c90", leftTop: "#334155", rightTop: "#475569", shadow: false
      });
    } else {
      const fh = 1.04 + (lv >= 2 ? 0.32 : 0);
      drawIsoBlock(ctx, iso, x0, y0, 0, sx, sy, fh, {
        top: "#2e2220", leftTop: "#2a2432", rightTop: "#4a2c20", masonry: true
      });
      drawIsoGableRoof(ctx, iso, x0, y0, fh, sx, sy, 0.70, {
        ridgeAlongX: false,
        frontTop: lv >= 3 ? "#662818" : "#422620",
        frontBot: "#1c0e0c",
        gable: "#38201a",
        ridgeCol: lv >= 4 ? "rgba(255, 210, 96, 0.88)" : lv >= 3 ? "rgba(255, 138, 48, 0.78)" : "rgba(255, 175, 100, 0.30)"
      });
      // Кирпичная труба горна (на ур. 4 — двойная вулканическая труба!)
      drawIsoBlock(ctx, iso, x0 + 0.16, y0 + 0.16, fh + 0.18, 0.52, 0.52, 1.05 + lv * 0.16, {
        top: "#181212", leftTop: "#2e242b", rightTop: "#472c24", shadow: false, masonry: true
      });
      if (lv >= 4) {
        drawIsoBlock(ctx, iso, x0 + 0.16, y0 + 0.88, fh + 0.18, 0.44, 0.44, 1.18, {
          top: "#181212", leftTop: "#2e242b", rightTop: "#472c24", shadow: false, masonry: true
        });
      }
      drawGothicWindow(ctx, iso, "right", x0 + sx + 0.01, y0 + 0.34, 0.06, 0.88, 0.70, lv >= 3 ? "#ff5210" : "#ff8c28", true);
      if (lv >= 2) {
        drawIsoBlock(ctx, iso, x0 + sx + 0.22, y0 + 0.16, 0, 0.44, 0.32, 0.36, {
          top: "#94a3b8", leftTop: "#334155", rightTop: "#475569"
        });
      }
      if (lv >= 3) {
        drawIsoBlock(ctx, iso, x0 + sx + 0.20, y0 + 0.94, 0, 0.50, 0.50, 0.42, {
          top: "#ff7220", leftTop: "#2e1b16", rightTop: "#4a281c"
        });
      }
    }
  }

  // --- [3] СТОРОЖЕВАЯ БАШНЯ (справа-сзади, готическая цитадель с контрфорсами и Маяком) ---
  {
    const lv = b.tower;
    const x0 = 0.94, y0 = -4.08, sz = 1.40;
    drawIsoBlock(ctx, iso, x0 - 0.14, y0 - 0.14, 0, sz + 0.28, sz + 0.28, 0.32, {
      top: "#332f45", leftTop: "#211f32", rightTop: "#302738", masonry: true
    });
    if (lv === 0) {
      drawIsoBlock(ctx, iso, x0, y0, 0.32, sz, sz, 0.58, {
        top: "#22202e", leftTop: "#1b1a28", rightTop: "#2b2430", masonry: true
      });
    } else {
      const th = lv === 1 ? 1.72 : lv === 2 ? 2.38 : lv === 3 ? 2.86 : 3.22;
      drawIsoBlock(ctx, iso, x0, y0, 0.32, sz, sz, th, {
        top: "#332e48", leftTop: "#26243e", leftBot: "#12101e", rightTop: "#3e304a", rightBot: "#1d1624", masonry: true
      });
      if (lv >= 2) {
        drawIsoBlock(ctx, iso, x0 - 0.20, y0 + sz - 0.30, 0.32, 0.24, 0.38, th * 0.68, {
          top: "#3a3552", leftTop: "#222038", rightTop: "#322940", shadow: false
        });
        drawIsoBlock(ctx, iso, x0 + sz - 0.04, y0 + sz - 0.30, 0.32, 0.24, 0.38, th * 0.68, {
          top: "#3a3552", leftTop: "#222038", rightTop: "#3c2f48", shadow: false
        });
      }
      const cap = 0.16;
      drawIsoBlock(ctx, iso, x0 - cap, y0 - cap, 0.32 + th, sz + cap * 2, sz + cap * 2, 0.30, {
        top: "#40385c", leftTop: "#2a2642", rightTop: "#443452", shadow: false
      });
      drawGothicWindow(ctx, iso, "left", x0 + 0.48, y0 + sz + 0.01, 0.32 + th * 0.52, 0.42, 0.66, lv >= 3 ? "#c084fc" : "#f59e0b", false);
      drawGothicWindow(ctx, iso, "right", x0 + sz + 0.01, y0 + 0.48, 0.32 + th * 0.52, 0.42, 0.66, lv >= 3 ? "#a78bfa" : "#fb923c", false);
      if (lv >= 3) {
        drawIsoSpire(ctx, iso, x0 + sz * 0.5, y0 + sz * 0.5, 0.62 + th, sz * 0.70, 1.20, "#291b4c", "#4b3078");
      }
    }
  }

  // --- УЛИЧНЫЕ КОВАНЫЕ ФОНАРИ НА ПЛОЩАДИ (придают жилой уют как в Hades!) ---
  drawStreetLantern(ctx, iso, -1.95, -0.95, "#ffbe4f");
  drawStreetLantern(ctx, iso, 1.35, -1.85, "#ffbe4f");

  // --- [4] ЦЕНТРАЛЬНЫЙ КОСТЁР С КОТЕЛКОМ НА ТРЕНОГЕ И СКАМЬЯМИ ---
  {
    const fp = iso(0, 0, 0);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      const sp = iso(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.02);
      ctx.fillStyle = i % 2 ? "#463c42" : "#2f2930";
      ctx.strokeStyle = "#08060a"; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 4.6, 3.0, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = "#593118"; ctx.lineWidth = 3.2; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(fp.x - 9, fp.y + 3); ctx.lineTo(fp.x + 9, fp.y - 3);
    ctx.moveTo(fp.x - 8, fp.y - 3); ctx.lineTo(fp.x + 8, fp.y + 3);
    ctx.stroke();

    const topT = iso(0, 0, 0.90);
    const l1 = iso(-0.44, 0.26, 0), l2 = iso(0.44, 0.26, 0), l3 = iso(0, -0.46, 0);
    ctx.strokeStyle = "#1c1922"; ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(l1.x, l1.y); ctx.lineTo(topT.x, topT.y);
    ctx.moveTo(l2.x, l2.y); ctx.lineTo(topT.x, topT.y);
    ctx.moveTo(l3.x, l3.y); ctx.lineTo(topT.x, topT.y);
    ctx.stroke();
    const pot = iso(0, 0, 0.38);
    ctx.fillStyle = "#181620"; ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1.15;
    ctx.beginPath(); ctx.arc(pot.x, pot.y, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    drawIsoBlock(ctx, iso, -0.58, 0.90, 0, 1.12, 0.30, 0.24, {
      top: "#623d22", leftTop: "#382113", rightTop: "#4d2e19", lw: 1.0
    });
  }

  // --- [5] СВЯТИЛИЩЕ ФОКУСА (передний край слева) ---
  {
    const lv = b.shrine;
    const x0 = -1.82, y0 = 1.56;
    drawIsoBlock(ctx, iso, x0 - 0.16, y0 - 0.16, 0, 1.52, 1.52, 0.16, {
      top: "#2b3d54", leftTop: "#182433", rightTop: "#243347", masonry: true
    });
    drawIsoBlock(ctx, iso, x0 + 0.04, y0 + 0.04, 0.16, 1.12, 1.12, 0.18, {
      top: "#364f6c", leftTop: "#1d2d40", rightTop: "#2a4058", shadow: false
    });
    if (lv >= 1) {
      const cPts = [];
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        cPts.push(iso(x0 + 0.60 + Math.cos(a) * 0.96, y0 + 0.60 + Math.sin(a) * 0.96, 0.03));
      }
      poly(ctx, cPts, "rgba(56, 189, 248, 0.16)", "rgba(104, 224, 255, 0.68)", 1.35);
      const oh = 0.94 + lv * 0.25;
      drawIsoBlock(ctx, iso, x0 + 0.36, y0 + 0.36, 0.34, 0.48, 0.48, oh, {
        top: "#38bdf8", leftTop: "#182e48", leftBot: "#0a1524", rightTop: "#24466a", rightBot: "#0e1e30", shadow: false
      });
      drawIsoSpire(ctx, iso, x0 + 0.60, y0 + 0.60, 0.34 + oh, 0.26, 0.48, "#38bdf8", "#bae6fd");
      const rA = iso(x0 + 0.60, y0 + 0.85, 0.48), rB = iso(x0 + 0.60, y0 + 0.85, 0.34 + oh - 0.10);
      ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(rA.x, rA.y); ctx.lineTo(rB.x, rB.y); ctx.stroke();
    }
    if (lv >= 3) {
      drawIsoSpire(ctx, iso, x0 + 0.10, y0 + 0.14, 0.34, 0.14, 0.68, "#0284c7", "#67e8f9");
      drawIsoSpire(ctx, iso, x0 + 1.08, y0 + 1.06, 0.34, 0.14, 0.68, "#0284c7", "#67e8f9");
    }
  }

  // --- [6] ГИЛЬДИЯ АВАНТЮРИСТОВ (справа-спереди) ---
  {
    const lv = b.guild;
    const x0 = 1.65, y0 = -1.25, sx = 1.72, sy = 1.58;
    if (lv === 0) {
      const p0 = iso(x0 + 0.72, y0 + 0.72, 0), p1 = iso(x0 + 0.72, y0 + 0.72, 1.12);
      ctx.strokeStyle = "#735035"; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      ctx.fillStyle = "#4f3421"; ctx.strokeStyle = "#08060a"; ctx.lineWidth = 1.3;
      ctx.fillRect(p1.x - 12, p1.y, 24, 14); ctx.strokeRect(p1.x - 12, p1.y, 24, 14);
      ctx.fillStyle = "#f2e4c4"; ctx.fillRect(p1.x - 8, p1.y + 3, 6, 7); ctx.fillRect(p1.x + 1, p1.y + 4, 6, 5);
    } else {
      const gh = 1.04 + (lv >= 2 ? 0.30 : 0) + (lv >= 4 ? 0.28 : 0);
      drawIsoBlock(ctx, iso, x0, y0, 0, sx, sy, gh, {
        top: "#362730", leftTop: "#382a40", leftBot: "#1c1522", rightTop: "#58352a", rightBot: "#281713",
        timber: lv >= 2, masonry: lv < 2
      });
      drawIsoGableRoof(ctx, iso, x0, y0, gh, sx, sy, 0.78, {
        ridgeAlongX: true,
        frontTop: lv >= 4 ? "#881b28" : lv >= 3 ? "#701a28" : "#4e1d28",
        frontBot: "#210b12",
        gable: "#422822",
        ridgeCol: lv >= 3 ? "rgba(250, 204, 21, 0.88)" : "rgba(248, 113, 113, 0.44)"
      });
      drawGothicWindow(ctx, iso, "left", x0 + 0.50, y0 + sy + 0.01, 0.16, 0.64, 0.68, "#fde047", true);
      if (lv >= 2) {
        const sp = iso(x0 + sx + 0.02, y0 + sy * 0.5, gh * 0.55);
        ctx.fillStyle = "#b91c1c"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(sp.x - 5.5, sp.y - 6.5); ctx.lineTo(sp.x + 5.5, sp.y - 6.5);
        ctx.lineTo(sp.x + 5.5, sp.y + 2); ctx.lineTo(sp.x, sp.y + 7.5); ctx.lineTo(sp.x - 5.5, sp.y + 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      // Малая башенка Зала Печатей (ур. 4)
      if (lv >= 4) {
        drawIsoSpire(ctx, iso, x0 + sx * 0.25, y0 + sy * 0.5, gh + 0.55, 0.34, 0.85, "#4c1d95", "#7c3aed");
      }
      const fBase = iso(x0 + sx * 0.55, y0 + sy * 0.5, gh + 0.74);
      const fTop = iso(x0 + sx * 0.55, y0 + sy * 0.5, gh + 1.56);
      ctx.strokeStyle = "#e2b258"; ctx.lineWidth = 1.75;
      ctx.beginPath(); ctx.moveTo(fBase.x, fBase.y); ctx.lineTo(fTop.x, fTop.y); ctx.stroke();
    }
  }

  // Тонкая готическая виньетка
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.56)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  return off;
}

// =========================================================================
// ЖИВОЙ СЛОЙ ДИОРАМЫ (ПЛАМЯ КОСТРА, ПАР, ДЫМ, ФЛАГИ, КРИСТАЛЛ, ЛУЧ МАЯКА)
// =========================================================================
export function drawIsoHubLive(ctx, w, h, t, buildings) {
  const { iso } = createIsoProjector(w, h);
  const b = { tavern: 0, forge: 0, shrine: 0, guild: 0, tower: 0, ...buildings };

  // 1. Живой костёр в центре + тёплый отблеск
  const fp = iso(0, 0, 0.06);
  const flk = 0.88 + Math.sin(t * 9.5) * 0.10 + Math.sin(t * 17) * 0.05;
  softGlow(ctx, fp.x, fp.y - 4, 62 * flk, "#ff9e36", 0.34);

  ctx.fillStyle = "#ff7816";
  ctx.beginPath();
  ctx.moveTo(fp.x - 7.5, fp.y + 2);
  ctx.quadraticCurveTo(fp.x + Math.sin(t * 12) * 2.5, fp.y - 17 * flk, fp.x + 7.5, fp.y + 2);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = "#ffec8c";
  ctx.beginPath();
  ctx.moveTo(fp.x - 3.8, fp.y + 1);
  ctx.quadraticCurveTo(fp.x - Math.sin(t * 14) * 1.5, fp.y - 9.5 * flk, fp.x + 3.8, fp.y + 1);
  ctx.closePath(); ctx.fill();

  // 2. Дым из труб Таверны (ур. 2+) и Кузницы (ур. 1+)
  const drawSmoke = (originPt, tint) => {
    for (let i = 0; i < 4; i++) {
      const cyc = (t * 0.42 + i * 0.25) % 1;
      const sx = originPt.x + Math.sin(t * 1.5 + i * 2) * (4 + cyc * 9) + cyc * 9;
      const sy = originPt.y - cyc * 30;
      const r = 2.8 + cyc * 7.2;
      ctx.fillStyle = `rgba(${tint}, ${(1 - cyc) * 0.22})`;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
  };
  if (b.tavern >= 2) drawSmoke(iso(-3.0, -3.1, 3.40), "215, 206, 222");
  if (b.forge >= 1) {
    const fh = 1.04 + (b.forge >= 2 ? 0.32 : 0);
    drawSmoke(iso(-3.72, -0.14, fh + 1.28 + b.forge * 0.16), "255, 165, 118");
  }

  // 3. Развевающийся флаг Гильдии (ур. 1+)
  if (b.guild >= 1) {
    const gh = 1.04 + (b.guild >= 2 ? 0.30 : 0) + (b.guild >= 4 ? 0.28 : 0);
    const fTop = iso(1.65 + 1.72 * 0.55, -1.25 + 1.58 * 0.5, gh + 1.56);
    const wave = Math.sin(t * 4.2) * 3.0;
    ctx.fillStyle = b.guild >= 4 ? "#7c3aed" : "#dc2626";
    ctx.strokeStyle = "#fde047"; ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(fTop.x, fTop.y);
    ctx.quadraticCurveTo(fTop.x + 9, fTop.y + 1 + wave, fTop.x + 18, fTop.y + 4 - wave * 0.5);
    ctx.lineTo(fTop.x, fTop.y + 10);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  // 4. Левитирующий кристалл и рунический луч Святилища (ур. 2+)
  if (b.shrine >= 2) {
    const oh = 0.94 + b.shrine * 0.25;
    const cp = iso(-1.22, 2.16, 1.00 + oh + Math.sin(t * 2.8) * 0.14);
    softGlow(ctx, cp.x, cp.y, 24, "#58d5ff", 0.58);
    if (b.shrine >= 4) {
      // Тонкий небесный луч звёздного света на ур. 4
      const beam = ctx.createLinearGradient(cp.x, cp.y - 68, cp.x, cp.y);
      beam.addColorStop(0, "rgba(104, 232, 255, 0)");
      beam.addColorStop(1, "rgba(104, 232, 255, 0.28)");
      ctx.fillStyle = beam;
      ctx.fillRect(cp.x - 4, cp.y - 68, 8, 68);
    }
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.moveTo(cp.x, cp.y - 6.8); ctx.lineTo(cp.x + 4.2, cp.y); ctx.lineTo(cp.x, cp.y + 6.8); ctx.lineTo(cp.x - 4.2, cp.y);
    ctx.closePath(); ctx.fill();
  }

  // 5. Астральный Маяк Башни (ур. 4 — вращающийся объёмный луч по ночному небу!)
  if (b.tower >= 4) {
    const bp = iso(1.64, -3.38, 5.20 + Math.sin(t * 2.4) * 0.08);
    const pulse = 0.86 + Math.sin(t * 3.5) * 0.14;
    // Мягкий вращающийся луч прожектора Маяка
    ctx.save();
    ctx.translate(bp.x, bp.y);
    ctx.rotate(Math.sin(t * 0.7) * 0.55 - 2.35);
    const cone = ctx.createLinearGradient(0, 0, 120, 0);
    cone.addColorStop(0, "rgba(224, 136, 255, 0.34)");
    cone.addColorStop(1, "rgba(104, 224, 255, 0)");
    ctx.fillStyle = cone;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(120, -18); ctx.lineTo(120, 18); ctx.closePath(); ctx.fill();
    ctx.restore();

    softGlow(ctx, bp.x, bp.y, 46 * pulse, "#df6cf5", 0.68);
    ctx.save();
    ctx.translate(bp.x, bp.y);
    ctx.rotate(t * 0.55);
    ctx.strokeStyle = "rgba(245, 220, 255, 0.82)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.stroke();
    ctx.restore();
  }
}
