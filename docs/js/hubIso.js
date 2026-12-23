const INK = "#0c0a12";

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

// Предзапечённые радиальные спрайты свечений (1 раз на модуль, 0 shadowBlur)
let glowSprites = null;
function makeGlowSprite(r, g, b) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.90)`);
  grad.addColorStop(0.34, `rgba(${r},${g},${b},0.38)`);
  grad.addColorStop(0.70, `rgba(${r},${g},${b},0.09)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}
function getGlowSprites() {
  if (!glowSprites) {
    glowSprites = {
      amber: makeGlowSprite(255, 168, 56),
      fire:  makeGlowSprite(255, 102, 34),
      cyan:  makeGlowSprite(56, 189, 248),
      gold:  makeGlowSprite(250, 214, 92),
      smoke: makeGlowSprite(196, 204, 224)
    };
  }
  return glowSprites;
}

// Фиксированные пулы частиц (0 аллокаций в кадре)
const RAIN_DROPS = [];
for (let i = 0; i < 42; i++) {
  RAIN_DROPS.push({ x: (i * 0.173) % 1, y: (i * 0.291) % 1, len: 10 + (i % 4) * 3, spd: 0.72 + (i % 5) * 0.08 });
}
const FIREFLIES = [];
for (let i = 0; i < 14; i++) {
  FIREFLIES.push({
    gx: ((i * 1.93) % 7.2) - 3.6,
    gy: ((i * 2.47) % 6.6) - 3.2,
    ph: i * 1.37,
    spd: 0.55 + (i % 4) * 0.18
  });
}

// Изометрический проектор, откалиброванный под .arena-root.hub-mode (от 360x220 до 480x300)
export function createIsoProjector(w, h) {
  const u = Math.min(w / 12.2, h / 9.2);
  const cx = w * 0.50;
  const cy = h * 0.65;
  const iso = (gx, gy, gz = 0) => ({
    x: cx + (gx - gy) * u,
    y: cy + (gx + gy) * u * 0.45 - gz * u * 0.82
  });
  return { u, cx, cy, iso };
}

// Координаты и метаданные 5 построек (пятиугольник вокруг костра в центре (0, 0))
const HUB_SPOTS = [
  { id: "tavern", label: "🍺 Таверна",    accent: "#f3cd66", gx: -2.1, gy: -2.1, rx: 1.55, ry: 1.45, pillZ: (lv) => (lv >= 2 ? 2.55 : lv >= 1 ? 1.85 : 1.20) },
  { id: "forge",  label: "⚒ Кузница",     accent: "#fb923c", gx: -3.1, gy:  0.5, rx: 1.45, ry: 1.35, pillZ: (lv) => (lv >= 3 ? 2.20 : lv >= 1 ? 1.75 : 1.15) },
  { id: "guild",  label: "⚔ Ротонда",     accent: "#facc15", gx:  0.7, gy: -2.9, rx: 1.50, ry: 1.40, pillZ: (lv) => (lv >= 4 ? 2.45 : lv >= 2 ? 1.95 : 1.20) },
  { id: "shrine", label: "✦ Святилище",   accent: "#38bdf8", gx: -0.7, gy:  2.6, rx: 1.35, ry: 1.30, pillZ: (lv) => (lv >= 4 ? 2.35 : lv >= 1 ? 1.95 : 1.15) },
  { id: "tower",  label: "🗼 Башня",      accent: "#93c5fd", gx:  2.8, gy: -0.1, rx: 1.35, ry: 1.55, pillZ: (lv) => (lv >= 3 ? 2.75 : lv >= 1 ? 2.15 : 1.15) }
];

function getTotalLvl(b) {
  return (b.tavern || 0) + (b.forge || 0) + (b.guild || 0) + (b.tower || 0) + (b.shrine || 0);
}

// Совместимая обёртка скруглённого прямоугольника (WebView safe)
function drawRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

// Базовые 3D-изометрические примитивы
function polyPts(ctx, pts, fill, stroke = INK, lw = 1.3) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
    else ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke && lw > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function isoBox(ctx, iso, x0, y0, z0, x1, y1, z1, cTop, cLeft, cRight, lw = 1.25) {
  // Правая грань (+X: x1, y0..y1) и левая грань (+Y: x0..x1, y1) обращены к камере
  const p001 = iso(x0, y0, z1), p101 = iso(x1, y0, z1), p111 = iso(x1, y1, z1), p011 = iso(x0, y1, z1);
  const p100 = iso(x1, y0, z0), p110 = iso(x1, y1, z0), p010 = iso(x0, y1, z0);
  polyPts(ctx, [p011, p111, p110, p010], cLeft, INK, lw);
  polyPts(ctx, [p101, p111, p110, p100], cRight, INK, lw);
  polyPts(ctx, [p001, p101, p111, p011], cTop, INK, lw);
}

// Двускатная изометрическая крыша с коньком вдоль оси X или Y
function isoGableRoof(ctx, iso, x0, y0, x1, y1, zBase, zPeak, axis, cSlope1, cSlope2, cGable, ridgeCol = null) {
  const mx = (x0 + x1) * 0.5;
  const my = (y0 + y1) * 0.5;
  if (axis === "x") {
    const r0 = iso(x0, my, zPeak), r1 = iso(x1, my, zPeak);
    const a = iso(x0, y0, zBase), b = iso(x1, y0, zBase), c = iso(x1, y1, zBase), d = iso(x0, y1, zBase);
    polyPts(ctx, [a, b, r1, r0], cSlope2, INK, 1.3);
    polyPts(ctx, [d, c, r1, r0], cSlope1, INK, 1.35);
    polyPts(ctx, [b, c, r1], cGable, INK, 1.3);
    if (ridgeCol) {
      ctx.strokeStyle = ridgeCol;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(r0.x, r0.y); ctx.lineTo(r1.x, r1.y); ctx.stroke();
    }
  } else {
    const r0 = iso(mx, y0, zPeak), r1 = iso(mx, y1, zPeak);
    const a = iso(x0, y0, zBase), b = iso(x1, y0, zBase), c = iso(x1, y1, zBase), d = iso(x0, y1, zBase);
    polyPts(ctx, [a, d, r1, r0], cSlope2, INK, 1.3);
    polyPts(ctx, [b, c, r1, r0], cSlope1, INK, 1.35);
    polyPts(ctx, [d, c, r1], cGable, INK, 1.3);
    if (ridgeCol) {
      ctx.strokeStyle = ridgeCol;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(r0.x, r0.y); ctx.lineTo(r1.x, r1.y); ctx.stroke();
    }
  }
}

function drawIsoShadow(ctx, iso, u, gx, gy, rx, ry) {
  const p = iso(gx + 0.14, gy + 0.14, 0);
  ctx.fillStyle = "rgba(4, 3, 9, 0.50)";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx * u, ry * u * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPineTree(ctx, x, y, sc, col1, col2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.fillStyle = "#261810";
  ctx.fillRect(-2, -6, 4, 8);
  for (let i = 0; i < 3; i++) {
    const ty = -6 - i * 8;
    const tw = 11 - i * 2.6;
    ctx.beginPath();
    ctx.moveTo(0, ty - 12);
    ctx.lineTo(tw, ty);
    ctx.lineTo(-tw, ty);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? col1 : col2;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.0;
    ctx.stroke();
  }
  ctx.restore();
}

function drawRock(ctx, x, y, rx, ry, c1, c2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(-rx, ry * 0.35);
  ctx.lineTo(-rx * 0.65, -ry * 0.65);
  ctx.lineTo(rx * 0.25, -ry);
  ctx.lineTo(rx, -ry * 0.15);
  ctx.lineTo(rx * 0.72, ry * 0.55);
  ctx.lineTo(-rx * 0.55, ry * 0.62);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -ry, 0, ry);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.15;
  ctx.stroke();
  ctx.restore();
}

// Каменная дорожка-степпинг от точки A до B
function drawOrganicPath(ctx, iso, u, ax, ay, bx, by, steps, rng, paved) {
  for (let i = 1; i < steps; i++) {
    const f = i / steps;
    const jx = (rng() - 0.5) * 0.16;
    const jy = (rng() - 0.5) * 0.16;
    const p = iso(ax + (bx - ax) * f + jx, ay + (by - ay) * f + jy, 0.01);
    const rx = (paved ? 0.26 : 0.18) * u * (0.85 + rng() * 0.35);
    const ry = rx * 0.48;
    ctx.fillStyle = paved ? (i % 2 === 0 ? "#474157" : "#3a3548") : "#2d2838";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, ry, (rng() - 0.5) * 0.3, 0, Math.PI * 2);
    ctx.fill();
    if (paved) {
      ctx.strokeStyle = "rgba(8,6,14,0.68)";
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }
  }
}

// =========================================================================
// СИММЕТРИЧНЫЙ V-ПЕРИМЕТР УКРЕПЛЕНИЙ (оба тыльных фланга + южные ворота)
// =========================================================================
function drawPerimeterWalls(ctx, iso, u, totalLvl, rng) {
  const zEdge = -3.85;
  // 0..3: сломанные колья частокола по обеим сторонам
  if (totalLvl < 4) {
    const drawBrokenLine = (x0, y0, x1, y1, n) => {
      for (let i = 0; i <= n; i++) {
        if (rng() < 0.32) continue;
        const f = i / n;
        const gx = x0 + (x1 - x0) * f;
        const gy = y0 + (y1 - y0) * f;
        const h = 0.28 + rng() * 0.34;
        const p0 = iso(gx, gy, 0);
        const p1 = iso(gx + (rng() - 0.5) * 0.08, gy, h);
        ctx.strokeStyle = INK; ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        ctx.strokeStyle = "#523522"; ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    };
    drawBrokenLine(zEdge, zEdge, zEdge, 1.3, 14);
    drawBrokenLine(zEdge, zEdge, 1.3, zEdge, 14);
    return;
  }

  // 4..9: сплошной деревянный частокол по обоим флангам
  if (totalLvl < 10) {
    const drawPalisade = (x0, y0, x1, y1, n) => {
      for (let i = 0; i <= n; i++) {
        const f = i / n;
        const gx = x0 + (x1 - x0) * f;
        const gy = y0 + (y1 - y0) * f;
        const h = 0.62 + (i % 3 === 0 ? 0.08 : 0);
        const p0 = iso(gx, gy, 0);
        const p1 = iso(gx, gy, h);
        ctx.strokeStyle = INK; ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? "#664026" : "#54331d"; ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      // Горизонтальная стяжка
      const b0 = iso(x0, y0, 0.36), b1 = iso(x1, y1, 0.36);
      ctx.strokeStyle = "#3a2213"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
    };
    drawPalisade(zEdge, zEdge, zEdge, 1.3, 18);
    drawPalisade(zEdge, zEdge, 1.3, zEdge, 18);
    return;
  }

  // 10..20: симметричные каменные стены с зубцами и 3 угловых бастиона!
  const wallH = totalLvl >= 16 ? 0.88 : 0.72;
  // Северо-западная стена (x = zEdge, y: zEdge..1.35)
  isoBox(ctx, iso, zEdge - 0.16, zEdge, 0, zEdge + 0.16, 1.35, wallH, "#655f75", "#353145", "#4c465c", 1.2);
  // Северо-восточная стена (y = zEdge, x: zEdge..1.35)
  isoBox(ctx, iso, zEdge, zEdge - 0.16, 0, 1.35, zEdge + 0.16, wallH, "#655f75", "#484258", "#2d293b", 1.2);

  // Зубцы-мерлоны вдоль обеих стен
  for (let t = zEdge + 0.5; t <= 1.0; t += 0.65) {
    isoBox(ctx, iso, zEdge - 0.15, t - 0.14, wallH, zEdge + 0.15, t + 0.14, wallH + 0.22, "#7a738c", "#3e394f", "#565068", 1.0);
    isoBox(ctx, iso, t - 0.14, zEdge - 0.15, wallH, t + 0.14, zEdge + 0.15, wallH + 0.22, "#7a738c", "#504a62", "#343044", 1.0);
  }

  // 3 угловых бастиона (задний, левый, правый)
  const bH = wallH + 0.34;
  [[zEdge, zEdge], [zEdge, 1.45], [1.45, zEdge]].forEach(([bx, by]) => {
    isoBox(ctx, iso, bx - 0.34, by - 0.34, 0, bx + 0.34, by + 0.34, bH, "#726b84", "#3d384e", "#524c64", 1.3);
    if (totalLvl >= 16) {
      // Бронзовая чаша сигнальной жаровни на вершине каждого бастиона
      const bp = iso(bx, by, bH + 0.06);
      ctx.fillStyle = "#b45309";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(bp.x, bp.y, u * 0.18, u * 0.09, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  });
}

// =========================================================================
// 5 АКТУАЛЬНЫХ 3D-ИЗОМЕТРИЧЕСКИХ ПОСТРОЕК (Ур. 0–4)
// =========================================================================

// 1. ТАВЕРНА «ПОСЛЕДНЯЯ ГРАНЬ» (-2.1, -2.1)
function drawTavern(ctx, iso, u, lv) {
  const cx = -2.1, cy = -2.1;
  drawIsoShadow(ctx, iso, u, cx, cy, lv === 0 ? 1.15 : 1.55, lv === 0 ? 1.05 : 1.40);

  if (lv === 0) {
    // Обгоревший фундамент и пара сломанных брёвен
    isoBox(ctx, iso, cx - 0.9, cy - 0.7, 0, cx + 0.9, cy + 0.7, 0.22, "#3c3849", "#252230", "#1b1824");
    isoBox(ctx, iso, cx - 0.8, cy - 0.65, 0.22, cx - 0.45, cy - 0.3, 0.58, "#4c465c", "#2d2838", "#201c2a");
    isoBox(ctx, iso, cx + 0.4, cy + 0.2, 0.22, cx + 0.75, cy + 0.55, 0.44, "#474157", "#292534", "#1d1a26");
    return;
  }

  const w = lv >= 3 ? 1.08 : 0.92;
  const d = lv >= 3 ? 0.84 : 0.72;
  const h1 = lv >= 2 ? 0.88 : 0.78;

  // Каменный цоколь + первый этаж
  isoBox(ctx, iso, cx - w, cy - d, 0, cx + w, cy + d, h1, "#575066", "#3d374a", "#4e475e");

  if (lv >= 2) {
    // Фахверковый второй этаж (слегка нависает)
    const h2 = lv >= 4 ? 1.62 : 1.48;
    isoBox(ctx, iso, cx - w - 0.06, cy - d - 0.06, h1, cx + w + 0.06, cy + d + 0.06, h2, "#c2b092", "#a38f70", "#7c6b52");
    // Фахверковые тёмные балки на видимых стенах
    ctx.strokeStyle = "#331e11";
    ctx.lineWidth = 1.5;
    for (let f = 0.25; f <= 0.75; f += 0.25) {
      const gx = cx - w + 2 * w * f;
      const a = iso(gx, cy + d + 0.06, h1), b = iso(gx, cy + d + 0.06, h2);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    const peak = lv >= 4 ? 2.38 : 2.18;
    isoGableRoof(
      ctx, iso, cx - w - 0.14, cy - d - 0.14, cx + w + 0.14, cy + d + 0.14, h2, peak, "x",
      lv >= 4 ? "#8a2936" : "#6c2f30", "#471d22", "#5c4a38",
      lv >= 4 ? "#f5c556" : null
    );
    // Каменная труба камина
    isoBox(ctx, iso, cx + w * 0.42, cy - d * 0.55, h2, cx + w * 0.74, cy - d * 0.22, peak + 0.24, "#6c657a", "#3d384c", "#4d475e");
  } else {
    // Деревянный сруб и двускатная тесовая крыша (Ур. 1)
    isoGableRoof(ctx, iso, cx - w - 0.1, cy - d - 0.1, cx + w + 0.1, cy + d + 0.1, h1, 1.45, "x", "#613e26", "#3d2616", "#4f321e");
    isoBox(ctx, iso, cx + w * 0.4, cy - d * 0.45, h1, cx + w * 0.68, cy - d * 0.15, 1.62, "#595266", "#353042", "#443f52");
  }

  // Тёплые светящиеся окна и дубовая дверь на лицевой стене (+Y)
  const drawWin = (gx, gz, col = "#fde047") => {
    const p1 = iso(gx - 0.16, cy + d + 0.07, gz + 0.24);
    const p2 = iso(gx + 0.16, cy + d + 0.07, gz + 0.24);
    const p3 = iso(gx + 0.16, cy + d + 0.07, gz);
    const p4 = iso(gx - 0.16, cy + d + 0.07, gz);
    polyPts(ctx, [p1, p2, p3, p4], col, INK, 1.1);
  };
  drawWin(cx - 0.44, 0.26, "#fbbf24");
  drawWin(cx + 0.44, 0.26, "#fbbf24");
  if (lv >= 2) {
    drawWin(cx - 0.42, 1.02, lv >= 4 ? "#fef08a" : "#fbbf24");
    drawWin(cx + 0.42, 1.02, lv >= 4 ? "#fef08a" : "#fbbf24");
  }
  if (lv >= 3) {
    // Два красных знамени у крыльца
    [-0.18, 0.18].forEach((ox) => {
      const top = iso(cx + ox, cy + d + 0.10, 0.72);
      const bot = iso(cx + ox, cy + d + 0.10, 0.22);
      ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(bot.x, bot.y); ctx.stroke();
    });
  }
  // Входная дверь
  polyPts(ctx, [
    iso(cx - 0.16, cy + d + 0.03, 0.54), iso(cx + 0.16, cy + d + 0.03, 0.54),
    iso(cx + 0.16, cy + d + 0.03, 0.02), iso(cx - 0.16, cy + d + 0.03, 0.02)
  ], "#472916", INK, 1.2);
}

// 2. КУЗНИЦА МАСТЕРА (-3.1, 0.5) — L-образный открытый двор с домной и наковальней
function drawForge(ctx, iso, u, lv) {
  const cx = -3.1, cy = 0.5;
  drawIsoShadow(ctx, iso, u, cx, cy, lv === 0 ? 1.05 : 1.45, lv === 0 ? 0.95 : 1.32);

  // Каменная площадка двора
  isoBox(ctx, iso, cx - 0.95, cy - 0.95, 0, cx + 0.95, cy + 0.95, 0.12, "#423d4f", "#262330", "#322e3d", 1.1);

  if (lv === 0) {
    // Разрушенный очаг и перевёрнутая колода
    isoBox(ctx, iso, cx - 0.72, cy - 0.72, 0.12, cx - 0.12, cy - 0.12, 0.56, "#4c465a", "#2b2736", "#393447");
    return;
  }

  // Задний каменный корпус печи / домны (на -X/-Y углу двора)
  const furnH = lv >= 4 ? 1.28 : lv >= 3 ? 1.12 : 0.88;
  isoBox(ctx, iso, cx - 0.90, cy - 0.90, 0.12, cx + 0.18, cy - 0.08, furnH, "#595369", "#343042", "#474159");
  // Высокая дымовая труба
  const chimH = lv >= 4 ? 2.15 : lv >= 3 ? 1.92 : 1.56;
  isoBox(ctx, iso, cx - 0.78, cy - 0.78, furnH, cx - 0.30, cy - 0.30, chimH, "#6b647d", "#3a3548", "#4f4961");
  if (lv >= 4) {
    // Золотые стяжные обручи на домне
    const r0 = iso(cx - 0.78, cy - 0.30, chimH - 0.25);
    const r1 = iso(cx - 0.30, cy - 0.30, chimH - 0.25);
    const r2 = iso(cx - 0.30, cy - 0.78, chimH - 0.25);
    ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(r0.x, r0.y); ctx.lineTo(r1.x, r1.y); ctx.lineTo(r2.x, r2.y); ctx.stroke();
  }

  // Пылающее устье горна на лицевой грани (+Y)
  polyPts(ctx, [
    iso(cx - 0.54, cy - 0.07, 0.58), iso(cx - 0.04, cy - 0.07, 0.58),
    iso(cx - 0.04, cy - 0.07, 0.16), iso(cx - 0.54, cy - 0.07, 0.16)
  ], lv >= 4 ? "#fef08a" : "#fb923c", INK, 1.2);

  // L-крыло навеса (Ур. 2+)
  if (lv >= 2) {
    isoBox(ctx, iso, cx - 0.88, cy - 0.08, 0.12, cx - 0.22, cy + 0.86, 0.84, "#573926", "#3d271a", "#4a3020");
    isoGableRoof(
      ctx, iso, cx - 0.94, cy - 0.12, cx - 0.16, cy + 0.92, 0.84, 1.32, "y",
      lv >= 4 ? "#475569" : "#5e3c26", "#332114", "#402a1a",
      lv >= 4 ? "#fb923c" : null
    );
  }

  // Наковальня на дубовой колоде в открытом углу двора (+X, +Y)
  isoBox(ctx, iso, cx + 0.24, cy + 0.26, 0.12, cx + 0.56, cy + 0.58, 0.36, "#694126", "#3b2314", "#4f301c", 1.0);
  isoBox(ctx, iso, cx + 0.18, cy + 0.28, 0.36, cx + 0.62, cy + 0.54, 0.52, lv >= 4 ? "#cbd5e1" : "#94a3b8", "#475569", "#64748b", 1.1);

  // Кадка закалки / лоток расплава (Ур. 3–4)
  if (lv >= 3) {
    isoBox(ctx, iso, cx + 0.36, cy - 0.55, 0.12, cx + 0.78, cy - 0.15, 0.42, lv >= 4 ? "#f97316" : "#38bdf8", "#3d281a", "#523522", 1.0);
  }
}

// 3. РОТОНДА ИСПЫТАНИЙ (0.7, -2.9) — полукруглая каменная колоннада + ажурный купол
function drawRotunda(ctx, iso, u, lv) {
  const cx = 0.7, cy = -2.9;
  drawIsoShadow(ctx, iso, u, cx, cy, 1.45, 1.35);

  // Круглая песчаная арена с каменным бордюром
  const c0 = iso(cx, cy, 0.04);
  ctx.fillStyle = "#2b2738";
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * 1.18, u * 0.56, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.fillStyle = lv === 0 ? "#332e33" : lv >= 3 ? "#7d6546" : "#614e39";
  ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * 1.00, u * 0.46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Золотой компас в центре ринга на Ур. 4
  if (lv >= 4) {
    ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * 0.46, u * 0.21, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c0.x - u * 0.46, c0.y); ctx.lineTo(c0.x + u * 0.46, c0.y);
    ctx.moveTo(c0.x, c0.y - u * 0.21); ctx.lineTo(c0.x, c0.y + u * 0.21);
    ctx.stroke();
  }

  // 5 колонн по тыльной полуокружности (от -X через -X/-Y к -Y)
  const colAngs = [Math.PI * 0.85, Math.PI * 1.08, Math.PI * 1.30, Math.PI * 1.52, Math.PI * 1.75];
  const R = 0.96;

  if (lv === 0) {
    colAngs.forEach((a, i) => {
      const gx = cx + Math.cos(a) * R;
      const gy = cy + Math.sin(a) * R;
      const sh = 0.22 + (i % 3) * 0.14;
      isoBox(ctx, iso, gx - 0.12, gy - 0.12, 0.05, gx + 0.12, gy + 0.12, sh, "#524c5f", "#2b2738", "#3a3548", 1.0);
    });
    return;
  }

  if (lv === 1) {
    // Одиночный пилон + высокий флагшток со стягом
    const gx = cx - 0.72, gy = cy - 0.42;
    isoBox(ctx, iso, gx - 0.16, gy - 0.16, 0.05, gx + 0.16, gy + 0.16, 0.48, "#5d566d", "#332e42", "#443e54", 1.1);
    const p0 = iso(gx, gy, 0.48), p1 = iso(gx, gy, 1.48);
    ctx.strokeStyle = "#6e4426"; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    polyPts(ctx, [p1, { x: p1.x + u * 0.45, y: p1.y + 3 }, { x: p1.x, y: p1.y + 8 }], "#b91c1c", INK, 1.0);
    return;
  }

  // Ур. 2–4: 5 каменных колонн + изогнутый карниз-антаблемент
  const colH = lv >= 3 ? 1.24 : 1.06;
  const colTops = [];
  colAngs.forEach((a) => {
    const gx = cx + Math.cos(a) * R;
    const gy = cy + Math.sin(a) * R;
    isoBox(ctx, iso, gx - 0.12, gy - 0.12, 0.05, gx + 0.12, gy + 0.12, colH, "#726a82", "#3a354a", "#4e4760", 1.1);
    colTops.push(iso(gx, gy, colH));
  });

  // Каменная дуга карниза поверх колонн
  ctx.strokeStyle = INK; ctx.lineWidth = 6.2; ctx.lineCap = "round";
  ctx.beginPath();
  colTops.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.strokeStyle = lv >= 4 ? "#857c96" : "#6b647d"; ctx.lineWidth = 3.6;
  ctx.stroke();
  if (lv >= 4) {
    ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Классовые знамёна на колоннах (Ур. 2: 2 шт, Ур. 4: 4 шт)
  const bColors = ["#2563eb", "#ea580c", null, "#eab308", "#9333ea"];
  colTops.forEach((p, idx) => {
    const col = bColors[idx];
    if (!col) return;
    if (lv < 4 && (idx === 0 || idx === 4)) return;
    ctx.fillStyle = col;
    ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.fillRect(p.x - 2.6, p.y + 3, 5.2, 13);
    ctx.strokeRect(p.x - 2.6, p.y + 3, 5.2, 13);
  });

  // Ур. 4: Ажурный позолоченный купол во всю ширину ротонды + маяк d6!
  if (lv >= 4) {
    const peak = iso(cx, cy, 2.08);
    colTops.forEach((p) => {
      const mx = (p.x + peak.x) * 0.5;
      const my = Math.min(p.y, peak.y) - 3;
      ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(mx, my, peak.x, peak.y); ctx.stroke();
      ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 1.5;
      ctx.stroke();
    });
    // Золотой ромб-маяк на вершине купола
    polyPts(ctx, [
      { x: peak.x, y: peak.y - 7 }, { x: peak.x + 5, y: peak.y - 1 },
      { x: peak.x, y: peak.y + 5 }, { x: peak.x - 5, y: peak.y - 1 }
    ], "#fef08a", "#f5c556", 1.2);
  }
}

// 4. СТОРОЖЕВАЯ БАШНЯ «ДОЗОР РУБЕЖЕЙ» (2.8, -0.1) — оборонительная башня с гарнизоном наверху
function drawWatchtower(ctx, iso, u, lv) {
  const cx = 2.8, cy = -0.1;
  drawIsoShadow(ctx, iso, u, cx, cy, 1.10, 1.00);

  // Каменный цоколь-скала
  isoBox(ctx, iso, cx - 0.72, cy - 0.72, 0, cx + 0.72, cy + 0.72, 0.22, "#575066", "#2f2b3d", "#3f3a4f", 1.2);

  if (lv === 0) {
    isoBox(ctx, iso, cx - 0.54, cy - 0.54, 0.22, cx + 0.54, cy + 0.54, 0.56, "#474254", "#272333", "#342f42", 1.15);
    return;
  }

  if (lv === 1) {
    // Деревянная дозорная вышка с крытой будкой
    const corners = [[-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42]];
    corners.forEach(([ox, oy]) => {
      const a = iso(cx + ox, cy + oy, 0.22), b = iso(cx + ox, cy + oy, 1.48);
      ctx.strokeStyle = INK; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = "#664026"; ctx.lineWidth = 1.9; ctx.stroke();
    });
    // Диагональный раскос спереди
    const d1 = iso(cx - 0.42, cy + 0.42, 0.28), d2 = iso(cx + 0.42, cy + 0.42, 1.32);
    ctx.strokeStyle = "#4d2f1a"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(d1.x, d1.y); ctx.lineTo(d2.x, d2.y); ctx.stroke();
    isoBox(ctx, iso, cx - 0.52, cy - 0.52, 1.36, cx + 0.52, cy + 0.52, 1.50, "#6e4426", "#3d2515", "#52331d", 1.1);
    isoGableRoof(ctx, iso, cx - 0.56, cy - 0.56, cx + 0.56, cy + 0.56, 1.72, 2.08, "x", "#523d30", "#33251e", "#402f25");
    return;
  }

  // Ур. 2–4: Массивная каменная башня
  const h = lv === 2 ? 1.50 : lv === 3 ? 1.85 : 2.08;
  const r = lv >= 4 ? 0.58 : 0.52;
  isoBox(ctx, iso, cx - r, cy - r, 0.22, cx + r, cy + r, h, "#686178", "#383447", "#4d475e", 1.3);

  // Светящиеся бойницы
  [0.72, 1.24].forEach((bz) => {
    if (bz > h - 0.25) return;
    const p1 = iso(cx, cy + r + 0.02, bz + 0.24), p2 = iso(cx, cy + r + 0.02, bz);
    ctx.strokeStyle = "#fb923c"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  });

  if (lv === 2) {
    // Нависающая деревянная галерея-гурдиция с крышей (где стоит лучник)
    isoBox(ctx, iso, cx - r - 0.14, cy - r - 0.14, h, cx + r + 0.14, cy + r + 0.14, h + 0.36, "#694126", "#3d2515", "#52331d", 1.2);
    isoGableRoof(ctx, iso, cx - r - 0.20, cy - r - 0.20, cx + r + 0.20, cy + r + 0.20, h + 0.36, h + 0.78, "x", "#473f45", "#2d282e", "#3a3338");
  } else {
    // Ур. 3–4: Нависающий каменный парапет + зубцы-мерлоны + крытая колокольня
    const pr = r + 0.15;
    isoBox(ctx, iso, cx - pr, cy - pr, h, cx + pr, cy + pr, h + 0.26, "#756e87", "#403b52", "#565068", 1.25);
    // 4 угловых мерлона
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
      const mx = cx + sx * (pr - 0.12);
      const my = cy + sy * (pr - 0.12);
      isoBox(ctx, iso, mx - 0.11, my - 0.11, h + 0.26, mx + 0.11, my + 0.11, h + 0.46, "#857e99", "#4a445e", "#605975", 1.0);
    });
    // Навес колокольни наверху
    isoGableRoof(ctx, iso, cx - 0.36, cy - 0.36, cx + 0.36, cy + 0.36, h + 0.56, h + 0.86, "x", "#475569", "#2c3645", "#384454");
    if (lv >= 4) {
      // Знамёна d4 / d8 на парапете
      const b1 = iso(cx - 0.25, cy + pr + 0.04, h + 0.12);
      const b2 = iso(cx + 0.25, cy + pr + 0.04, h + 0.12);
      ctx.fillStyle = "#2563eb"; ctx.fillRect(b1.x - 2.5, b1.y, 5, 11);
      ctx.fillStyle = "#9333ea"; ctx.fillRect(b2.x - 2.5, b2.y, 5, 11);
    }
  }
}

// 5. СВЯТИЛИЩЕ ФОКУСА (-0.7, 2.6) — открытое каменное капище с обелиском и Оком
function drawShrine(ctx, iso, u, lv) {
  const cx = -0.7, cy = 2.6;
  drawIsoShadow(ctx, iso, u, cx, cy, 1.25, 1.15);

  // Круглая каменная платформа
  const c0 = iso(cx, cy, 0.06);
  ctx.fillStyle = "#23283d";
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * 1.04, u * 0.50, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (lv >= 1) {
    ctx.strokeStyle = lv >= 4 ? "#bae6fd" : "#38bdf8";
    ctx.lineWidth = lv >= 3 ? 1.8 : 1.3;
    ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * (0.62 + lv * 0.08), u * (0.29 + lv * 0.036), 0, 0, Math.PI * 2); ctx.stroke();
  }

  // Малые рунные столпы (Ур. 2: 2 шт, Ур. 3–4: 4 шт)
  const pillars = lv === 2 ? [[-0.68, 0.0], [0.68, 0.0]]
    : lv >= 3 ? [[-0.68, -0.30], [0.68, -0.30], [-0.58, 0.45], [0.58, 0.45]] : [];
  pillars.forEach(([ox, oy]) => {
    isoBox(ctx, iso, cx + ox - 0.11, cy + oy - 0.11, 0.08, cx + ox + 0.11, cy + oy + 0.11, 0.68, "#606a8f", "#2e344d", "#434c6e", 1.0);
  });

  // Главный обелиск Фокуса
  const obH = lv === 0 ? 0.68 : lv === 1 ? 1.36 : lv === 2 ? 1.56 : lv === 3 ? 1.72 : 1.38;
  isoBox(ctx, iso, cx - 0.24, cy - 0.24, 0.08, cx + 0.24, cy + 0.24, obH, "#59648a", "#2b324d", "#3d4669", 1.3);
  if (lv >= 1 && lv <= 3) {
    // Заострённая вершина обелиска
    const pk = iso(cx, cy, obH + 0.34);
    const a = iso(cx - 0.24, cy + 0.24, obH), b = iso(cx + 0.24, cy + 0.24, obH), c = iso(cx + 0.24, cy - 0.24, obH);
    polyPts(ctx, [a, b, pk], "#3c476b", INK, 1.15);
    polyPts(ctx, [b, c, pk], "#566494", INK, 1.15);
  }
  if (lv >= 1) {
    // Светящаяся руна на передней грани обелиска
    const r0 = iso(cx, cy + 0.26, 0.50), r1 = iso(cx, cy + 0.26, obH - 0.18);
    ctx.strokeStyle = lv >= 4 ? "#e0f2fe" : "#38bdf8"; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(r0.x, r0.y); ctx.lineTo(r1.x, r1.y); ctx.stroke();
  }
  // Алтарь перед обелиском (Ур. 2+)
  if (lv >= 2) {
    isoBox(ctx, iso, cx - 0.30, cy + 0.36, 0.08, cx + 0.30, cy + 0.66, 0.36, "#6b779e", "#323a57", "#485275", 1.1);
  }
}

// =========================================================================
// СТАТИЧНОЕ ЗАПЕКАНИЕ КАРТЫ ЗАСТАВЫ (кэшируется в stage2d.hubBgCache)
// =========================================================================
export function renderIsoHubCanvas(w, h, dpr, buildings = {}) {
  const off = document.createElement("canvas");
  off.width = Math.max(1, Math.round(w * dpr));
  off.height = Math.max(1, Math.round(h * dpr));
  const ctx = off.getContext("2d");
  ctx.scale(dpr, dpr);

  const b = {
    tavern: buildings.tavern || 0,
    forge:  buildings.forge  || 0,
    guild:  buildings.guild  || 0,
    tower:  buildings.tower  || 0,
    shrine: buildings.shrine || 0
  };
  const totalLvl = getTotalLvl(b);
  const { u, cx, cy, iso } = createIsoProjector(w, h);
  const rng = mulberry32(6109 + totalLvl * 73 + b.tavern * 7 + b.forge * 13);

  // 1. НОЧНОЕ НЕБО + ЗВЁЗДЫ + ЛУНА + ГОРЫ
  const skyG = ctx.createLinearGradient(0, 0, 0, h);
  if (totalLvl === 0) {
    skyG.addColorStop(0, "#05070e");
    skyG.addColorStop(0.55, "#0e1320");
    skyG.addColorStop(1, "#151926");
  } else {
    skyG.addColorStop(0, "#050712");
    skyG.addColorStop(0.45, "#10162b");
    skyG.addColorStop(1, "#191c2d");
  }
  ctx.fillStyle = skyG;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 54; i++) {
    ctx.fillStyle = `rgba(220,234,255,${(0.18 + rng() * 0.50).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(rng() * w, rng() * h * 0.42, 0.55 + rng() * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Лунный серп (слева сверху, ниже левой плашки HUD)
  const mx = w * 0.16, my = Math.max(54, h * 0.24);
  const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 44);
  mg.addColorStop(0, "rgba(210,228,255,0.22)");
  mg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(mx, my, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#dce6f5";
  ctx.beginPath(); ctx.arc(mx, my, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#090e1c";
  ctx.beginPath(); ctx.arc(mx - 4.5, my - 1.5, 11, 0, Math.PI * 2); ctx.fill();

  // Силуэт дальних гор
  ctx.fillStyle = "#0a0d17";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.42);
  ctx.lineTo(w * 0.14, h * 0.29);
  ctx.lineTo(w * 0.30, h * 0.37);
  ctx.lineTo(w * 0.49, h * 0.22);
  ctx.lineTo(w * 0.68, h * 0.35);
  ctx.lineTo(w * 0.86, h * 0.27);
  ctx.lineTo(w, h * 0.39);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // 2. ОРГАНИЧНЫЙ ТЁМНЫЙ ЛАНДШАФТ ЗАСТАВЫ (без шахматной плитки!)
  const pBack  = iso(-4.4, -4.4, 0);
  const pRight = iso( 4.6, -4.4, 0);
  const pFront = iso( 4.8,  4.8, 0);
  const pLeft  = iso(-4.6,  4.6, 0);

  const gGrad = ctx.createRadialGradient(cx, cy, u * 0.5, cx, cy, u * 7.2);
  gGrad.addColorStop(0, totalLvl >= 6 ? "#2d2838" : "#22202d");
  gGrad.addColorStop(0.55, "#191824");
  gGrad.addColorStop(1, "#0d0d16");

  ctx.beginPath();
  ctx.moveTo(pBack.x, pBack.y);
  ctx.lineTo(pRight.x, pRight.y);
  ctx.lineTo(pFront.x, pFront.y);
  ctx.lineTo(pLeft.x, pLeft.y);
  ctx.closePath();
  ctx.fillStyle = gGrad;
  ctx.fill();

  // Органичные пятна мха, сланца и гравюрная штриховка почвы
  for (let i = 0; i < 28; i++) {
    const gx = (rng() - 0.5) * 7.8;
    const gy = (rng() - 0.5) * 7.4;
    const p = iso(gx, gy, 0);
    ctx.fillStyle = i % 3 === 0 ? "rgba(38, 62, 42, 0.22)" : "rgba(56, 52, 74, 0.24)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, u * (0.35 + rng() * 0.55), u * (0.16 + rng() * 0.24), (rng() - 0.5) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(8, 6, 14, 0.34)";
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 42; i++) {
    const gx = (rng() - 0.5) * 8.0;
    const gy = (rng() - 0.5) * 7.6;
    const p = iso(gx, gy, 0);
    const len = 5 + rng() * 9;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + len, p.y + len * 0.42); ctx.stroke();
  }

  // Тёмные хвойные деревья и скальные камни по бокам (заполняют пустые фланги!)
  const sidePines = [
    [-4.3, -2.5, 0.85], [-4.5, -0.8, 0.95], [-4.6, 2.2, 0.90], [-3.4, 3.6, 0.85],
    [-2.5, -4.3, 0.85], [2.4, -4.1, 0.92],  [3.6, -2.8, 0.96], [4.3, -1.2, 0.90], [4.2, 1.8, 0.85]
  ];
  sidePines.forEach(([gx, gy, sc]) => {
    const p = iso(gx, gy, 0);
    drawPineTree(ctx, p.x, p.y, sc * (u / 28), "#192622", "#111b19");
  });
  [[-4.1, 1.7], [-2.5, 3.3], [3.7, -1.6], [3.6, 1.9], [-1.7, 3.7], [1.9, 3.2]].forEach(([gx, gy]) => {
    const p = iso(gx, gy, 0);
    drawRock(ctx, p.x, p.y, u * 0.28, u * 0.16, "#464257", "#201d2b");
  });

  // 3. СИММЕТРИЧНЫЙ V-ПЕРИМЕТР УКРЕПЛЕНИЙ ЗА ЛАГЕРЕМ
  drawPerimeterWalls(ctx, iso, u, totalLvl, rng);

  // 4. ОРГАНИЧНЫЕ КАМЕННЫЕ ТРОПЫ ОТ КОСТРА КО ВСЕМ 5 ЗДАНИЯМ И НА ЮЖНУЮ ДОРОГУ
  const paved = totalLvl >= 3;
  drawOrganicPath(ctx, iso, u, 0, 0, -1.7, -1.6, 6, rng, paved);   // к Таверне
  drawOrganicPath(ctx, iso, u, 0, 0, -2.2,  0.4, 6, rng, paved);   // к Кузнице
  drawOrganicPath(ctx, iso, u, 0, 0,  0.5, -2.0, 6, rng, paved);   // к Ротонде
  drawOrganicPath(ctx, iso, u, 0, 0, -0.5,  1.9, 6, rng, paved);   // к Святилищу
  drawOrganicPath(ctx, iso, u, 0, 0,  1.9,  0.0, 6, rng, paved);   // к Башне
  drawOrganicPath(ctx, iso, u, 0, 0,  2.4,  2.5, 8, rng, paved);   // южная дорога в спуск

  // 5. ЦЕНТРАЛЬНАЯ ПЛОЩАДЬ КОСТРА (постепенно обживается по totalLvl)
  const c0 = iso(0, 0, 0.02);
  if (totalLvl >= 6) {
    ctx.fillStyle = "#312c3e";
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * 1.10, u * 0.50, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (totalLvl >= 16) {
    // Золотая роза ветров на мостовой площади
    ctx.strokeStyle = "rgba(245, 197, 86, 0.52)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * 0.84, u * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Кольцо камней кострища (или пепелище на 0)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = iso(Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0.03);
    ctx.fillStyle = totalLvl === 0 ? "#2e2b36" : "#5a5369";
    ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, u * 0.11, u * 0.06, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // Деревянные лавки у костра (1+)
  if (totalLvl >= 1) {
    isoBox(ctx, iso, -0.82, 0.50, 0, -0.22, 0.68, 0.16, "#694126", "#3b2314", "#4f301c", 1.0);
    isoBox(ctx, iso,  0.48, -0.78, 0,  0.66, -0.18, 0.16, "#694126", "#3b2314", "#4f301c", 1.0);
  }
  // Тренога с котлом над костром (9+)
  if (totalLvl >= 9) {
    const top = iso(0, 0, 0.62);
    [[-0.28, -0.22], [0.28, -0.22], [0, 0.32]].forEach(([ox, oy]) => {
      const f = iso(ox, oy, 0.04);
      ctx.strokeStyle = "#2b303e"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    });
    const pot = iso(0, 0, 0.30);
    ctx.fillStyle = "#1e2430"; ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(pot.x, pot.y, u * 0.14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // 6. БОКОВОЙ АТМОСФЕРНЫЙ ДЕКОР ПО ВСЕМУ ПЕРИМЕТРУ (нарастает по мере прокачки)
  // Дрова и уголь рядом с Кузницей
  if (b.forge >= 1 || totalLvl >= 2) {
    isoBox(ctx, iso, -2.55, 1.55, 0, -2.10, 1.85, 0.24, "#5c3920", "#331e10", "#452917", 1.0);
  }
  // Повозка с припасами между Кузницей и площадью (6+)
  if (totalLvl >= 6) {
    isoBox(ctx, iso, -1.78, 1.08, 0.14, -1.12, 1.52, 0.44, "#7a4d2c", "#472b17", "#5e3a20", 1.0);
    isoGableRoof(ctx, iso, -1.80, 1.06, -1.10, 1.54, 0.44, 0.72, "x", "#c7b99e", "#8f836e", "#a89a82");
  }
  // Мишень и ящик припасов рядом с Ротондой
  if (b.guild >= 1 || totalLvl >= 5) {
    const tp = iso(2.05, -2.15, 0.26);
    ctx.fillStyle = "#e8dcc4"; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.arc(tp.x, tp.y, u * 0.16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#b91c1c";
    ctx.beginPath(); ctx.arc(tp.x, tp.y, u * 0.08, 0, Math.PI * 2); ctx.fill();
  }
  // Дорожный указатель / рогатки у Башни
  if (b.tower >= 1 || totalLvl >= 4) {
    const s0 = iso(1.75, 1.45, 0), s1 = iso(1.75, 1.45, 0.56);
    ctx.strokeStyle = "#593720"; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(s0.x, s0.y); ctx.lineTo(s1.x, s1.y); ctx.stroke();
    ctx.fillStyle = "#7a4e2e"; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.fillRect(s1.x - 1, s1.y + 1, 10, 4); ctx.strokeRect(s1.x - 1, s1.y + 1, 10, 4);
  }
  // Фонарные столбы вдоль троп (3+)
  if (totalLvl >= 3) {
    [[-1.15, -0.95], [1.05, -1.05], [-0.95, 1.15], [1.25, 0.95]].forEach(([gx, gy]) => {
      const p0 = iso(gx, gy, 0), p1 = iso(gx, gy, 0.52);
      ctx.strokeStyle = "#2b303e"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      ctx.fillStyle = "#fde047"; ctx.fillRect(p1.x - 2, p1.y - 2, 4, 4);
    });
  }

  // 7. ОТРИСОВКА ВСЕХ 5 ЗДАНИЙ В ПРАВИЛЬНОМ Z-ПОРЯДКЕ (сзади вперёд по gx+gy)
  drawTavern(ctx, iso, u, b.tavern);     // gx+gy = -4.2
  drawForge(ctx, iso, u, b.forge);       // gx+gy = -2.6
  drawRotunda(ctx, iso, u, b.guild);     // gx+gy = -2.2
  drawShrine(ctx, iso, u, b.shrine);     // gx+gy = +1.9
  drawWatchtower(ctx, iso, u, b.tower);  // gx+gy = +2.7

  // 8. ЮЖНЫЕ КАМЕННЫЕ ВОРОТА ПО ОБЕ СТОРОНЫ ДОРОГИ НА СПУСК (16+)
  if (totalLvl >= 16) {
    isoBox(ctx, iso, 0.92, 2.25, 0, 1.32, 2.65, 0.88, "#726b84", "#3d384e", "#524c64", 1.2);
    isoBox(ctx, iso, 2.15, 1.32, 0, 2.55, 1.72, 0.88, "#726b84", "#3d384e", "#524c64", 1.2);
  }

  // 9. МЯГКАЯ ВИНЬЕТКА ПО КРАЯМ (запечена в статике!)
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.56, Math.min(w, h) * 0.34, w * 0.5, h * 0.54, Math.max(w, h) * 0.72);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(5,4,10,0.56)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  return off;
}

// Расчёт актуальной экранной позиции плашки каждого здания (общий для рендера и hitTest!)
function getSpotPillPos(spot, iso, lv, w) {
  const pt = iso(spot.gx, spot.gy, spot.pillZ(lv));
  const halfW = Math.max(32, spot.label.length * 3.6 + 10);
  const px = Math.max(halfW + 6, Math.min(w - halfW - 6, pt.x));
  const py = Math.max(46, pt.y);
  return { x: px, y: py, halfW, halfH: 9.5 };
}

// =========================================================================
// ЖИВОЙ СЛОЙ КАРТЫ ЗАСТАВЫ (огонь, свечения, магия, плашки входа)
// =========================================================================
export function drawIsoHubLive(ctx, w, h, t, buildings = {}) {
  const b = {
    tavern: buildings.tavern || 0,
    forge:  buildings.forge  || 0,
    guild:  buildings.guild  || 0,
    tower:  buildings.tower  || 0,
    shrine: buildings.shrine || 0
  };
  const totalLvl = getTotalLvl(b);
  const { u, iso } = createIsoProjector(w, h);
  const glow = getGlowSprites();
  const flk = 0.88 + Math.sin(t * 8.2) * 0.08 + Math.sin(t * 15.6) * 0.04;

  const drawTinyFlame = (x, y, sc, seed) => {
    const f = 0.88 + Math.sin(t * 9.0 + seed) * 0.10;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.moveTo(-4.5, 0);
    ctx.quadraticCurveTo(-3, -8 * f, Math.sin(t * 10 + seed) * 1.4, -12 * f);
    ctx.quadraticCurveTo(3.5, -8 * f, 4.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.moveTo(-2.2, 0);
    ctx.quadraticCurveTo(-1.5, -4.5 * f, 0, -7 * f);
    ctx.quadraticCurveTo(1.5, -4.5 * f, 2.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // 1. Центральный костёр + дымок (1+)
  if (totalLvl >= 1) {
    const fp = iso(0, 0, 0.08);
    drawTinyFlame(fp.x, fp.y, 1.05 * (u / 28), 0.3);
    // Тёплый дымок / пар от котла (9+)
    if (totalLvl >= 9) {
      for (let i = 0; i < 3; i++) {
        const cyc = (t * 0.32 + i / 3) % 1;
        const sy = fp.y - 12 - cyc * 22;
        const sx = fp.x + Math.sin(t * 2 + i) * 3;
        ctx.save();
        ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.22;
        ctx.drawImage(glow.smoke, sx - 8, sy - 8, 16, 16);
        ctx.restore();
      }
    }
  }

  // 2. Крошечные живые силуэты путников у костра (9+)
  if (totalLvl >= 9) {
    [[-0.55, 0.52, 0.2], [0.54, -0.45, 1.9]].forEach(([gx, gy, ph]) => {
      const p = iso(gx, gy, 0.14);
      const bob = Math.sin(t * 2.2 + ph) * 0.8;
      ctx.fillStyle = "#3b2c3d";
      ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 4 + bob, 3.2, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#d49c70";
      ctx.beginPath(); ctx.arc(p.x, p.y - 9.5 + bob, 2.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
  }

  // 3. Дым из трубы Таверны (1+) и Кузницы (1+)
  if (b.tavern >= 1) {
    const tp = iso(-1.45, -2.50, b.tavern >= 2 ? 2.45 : 1.68);
    for (let i = 0; i < 3; i++) {
      const cyc = (t * 0.24 + i / 3) % 1;
      const sx = tp.x + cyc * 14 + Math.sin(t * 1.4 + i) * 2.5;
      const sy = tp.y - cyc * 24;
      const sz = 10 + cyc * 14;
      ctx.save();
      ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.22;
      ctx.drawImage(glow.smoke, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
      ctx.restore();
    }
  }
  if (b.forge >= 1) {
    const ch = iso(-3.64, -0.04, b.forge >= 4 ? 2.20 : b.forge >= 3 ? 1.96 : 1.62);
    for (let i = 0; i < 3; i++) {
      const cyc = (t * 0.30 + i / 3) % 1;
      const sx = ch.x + cyc * 12 + Math.sin(t * 1.8 + i) * 2;
      const sy = ch.y - cyc * 22;
      const sz = 10 + cyc * 14;
      ctx.save();
      ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.26;
      ctx.drawImage(glow.smoke, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
      ctx.restore();
    }
  }

  // 4. Пламя сигнальных жаровен на бастионах (16+) и на Сторожевой Башне (3+)
  if (totalLvl >= 16) {
    const bH = 1.28;
    [[-3.85, -3.85], [-3.85, 1.45], [1.45, -3.85]].forEach(([bx, by], idx) => {
      const bp = iso(bx, by, bH);
      drawTinyFlame(bp.x, bp.y, 0.72 * (u / 28), idx * 1.7);
    });
  }
  if (b.tower >= 3) {
    const th = b.tower >= 4 ? 2.52 : 2.30;
    const lp = iso(2.26, -0.62, th);
    drawTinyFlame(lp.x, lp.y, 0.76 * (u / 28), 2.1);
    if (b.tower >= 4) {
      const rp = iso(3.34, 0.42, th);
      drawTinyFlame(rp.x, rp.y, 0.76 * (u / 28), 3.4);
    }
  }

  // 5. Магия Святилища Фокуса: вращающееся кольцо (Ур. 3–4) и парящее Око Концентрации (Ур. 4)
  if (b.shrine >= 3) {
    const sp = iso(-0.7, 2.6, b.shrine >= 4 ? 1.86 : 1.56);
    ctx.save();
    ctx.translate(sp.x, sp.y + Math.sin(t * 2.6) * 2.2);
    ctx.strokeStyle = "rgba(186, 230, 253, 0.78)";
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(0, 0, u * 0.42, u * 0.14, Math.sin(t * 1.1) * 0.25, 0, Math.PI * 2);
    ctx.stroke();
    if (b.shrine >= 4) {
      ctx.beginPath();
      ctx.moveTo(0, -6); ctx.lineTo(4.5, 0); ctx.lineTo(0, 6); ctx.lineTo(-4.5, 0); ctx.closePath();
      ctx.fillStyle = "#e0f2fe"; ctx.fill();
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 1.0; ctx.stroke();
    }
    ctx.restore();
  }

  // 6. Световой слой (Screen blend, 0 shadowBlur!)
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  if (totalLvl >= 1) {
    const fp = iso(0, 0, 0.08);
    ctx.globalAlpha = 0.48 * flk;
    const rad = u * 2.6;
    ctx.drawImage(glow.fire, fp.x - rad * 0.5, fp.y - rad * 0.48, rad, rad * 0.78);
  }
  if (totalLvl >= 3) {
    ctx.globalAlpha = 0.28 * flk;
    [[-1.15, -0.95], [1.05, -1.05], [-0.95, 1.15], [1.25, 0.95]].forEach(([gx, gy]) => {
      const p = iso(gx, gy, 0.52);
      ctx.drawImage(glow.amber, p.x - 16, p.y - 16, 32, 32);
    });
  }
  if (b.forge >= 1) {
    const fg = iso(-3.35, 0.45, 0.36);
    ctx.globalAlpha = 0.44 * flk;
    ctx.drawImage(glow.fire, fg.x - 28, fg.y - 24, 56, 48);
  }
  if (b.shrine >= 1) {
    const sg = iso(-0.7, 2.6, b.shrine >= 4 ? 1.65 : 1.05);
    ctx.globalAlpha = (b.shrine >= 4 ? 0.52 : 0.34) * (0.9 + Math.sin(t * 2.8) * 0.1);
    ctx.drawImage(glow.cyan, sg.x - 32, sg.y - 32, 64, 64);
  }
  if (b.guild >= 4) {
    const gg = iso(0.7, -2.9, 2.08);
    ctx.globalAlpha = 0.44 * (0.9 + Math.sin(t * 2.4) * 0.1);
    ctx.drawImage(glow.gold, gg.x - 24, gg.y - 24, 48, 48);
  }
  ctx.restore();

  // 7. Ночные светлячки (16+) или косой дождь на руинах (0)
  if (totalLvl >= 16) {
    ctx.save();
    for (let i = 0; i < FIREFLIES.length; i++) {
      const f = FIREFLIES[i];
      const p = iso(f.gx + Math.sin(t * f.spd + f.ph) * 0.22, f.gy + Math.cos(t * f.spd * 0.8 + f.ph) * 0.22, 0.5 + Math.sin(t * 1.4 + f.ph) * 0.25);
      ctx.globalAlpha = 0.25 + 0.55 * Math.max(0, Math.sin(t * 2.4 + f.ph));
      ctx.fillStyle = "#fde68a";
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  } else if (totalLvl === 0) {
    ctx.save();
    ctx.strokeStyle = "rgba(176, 206, 245, 0.28)";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    for (let i = 0; i < RAIN_DROPS.length; i++) {
      const d = RAIN_DROPS[i];
      const py = ((d.y + t * d.spd) % 1) * h;
      const px = ((d.x - (py / h) * 0.12 + 2) % 1) * w;
      ctx.moveTo(px, py);
      ctx.lineTo(px - d.len * 0.15, py + d.len);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 8. ЛЁГКИЕ ЧИСТЫЕ ПЛАШКИ ВХОДА (без лишних счётчиков уровней и перегруза!)
  ctx.save();
  ctx.font = "700 10px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < HUB_SPOTS.length; i++) {
    const spot = HUB_SPOTS[i];
    const lv = b[spot.id] || 0;
    const pos = getSpotPillPos(spot, iso, lv, w);
    const bob = Math.sin(t * 2.4 + i * 1.15) * 1.8;
    const y = pos.y + bob;

    drawRoundRect(ctx, pos.x - pos.halfW, y - pos.halfH, pos.halfW * 2, pos.halfH * 2, 9.5);
    ctx.fillStyle = "rgba(15, 12, 22, 0.82)";
    ctx.fill();
    ctx.strokeStyle = spot.accent;
    ctx.globalAlpha = lv > 0 ? 0.80 : 0.45;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.globalAlpha = lv > 0 ? 0.96 : 0.72;
    ctx.fillStyle = "#f5ecd7";
    ctx.fillText(spot.label, pos.x, y + 0.3);
  }
  ctx.restore();
}

// =========================================================================
// ХИТ-ТЕСТ КЛИКА ПО ЛЮБОМУ ИЗ 5 ЗДАНИЙ ИЛИ ЕГО ПЛАШКЕ НА КАРТЕ ЗАСТАВЫ
// =========================================================================
export function hitTestHubBuilding(w, h, lx, ly, buildings = {}) {
  if (!w || !h) return null;
  const { u, iso } = createIsoProjector(w, h);
  const b = {
    tavern: buildings.tavern || 0,
    forge:  buildings.forge  || 0,
    guild:  buildings.guild  || 0,
    tower:  buildings.tower  || 0,
    shrine: buildings.shrine || 0
  };

  // 1. Сначала точное попадание в любую из 5 плашек входа (с удобным тач-запасом +4px)
  for (let i = HUB_SPOTS.length - 1; i >= 0; i--) {
    const spot = HUB_SPOTS[i];
    const pos = getSpotPillPos(spot, iso, b[spot.id] || 0, w);
    if (
      lx >= pos.x - pos.halfW - 4 && lx <= pos.x + pos.halfW + 4 &&
      ly >= pos.y - pos.halfH - 5 && ly <= pos.y + pos.halfH + 5
    ) {
      return spot.id;
    }
  }

  // 2. Затем попадание в сам 3D-силуэт здания (от передних к задним)
  const frontOrder = ["tower", "shrine", "guild", "forge", "tavern"];
  for (let i = 0; i < frontOrder.length; i++) {
    const spot = HUB_SPOTS.find((s) => s.id === frontOrder[i]);
    const lv = b[spot.id] || 0;
    const centerZ = lv >= 2 ? 0.95 : 0.55;
    const pt = iso(spot.gx, spot.gy, centerZ);
    const rx = Math.max(30, u * spot.rx);
    const ry = Math.max(26, u * spot.ry * 0.85);
    const dx = (lx - pt.x) / rx;
    const dy = (ly - pt.y) / ry;
    if (dx * dx + dy * dy <= 1.0) return spot.id;
  }

  return null;
}
