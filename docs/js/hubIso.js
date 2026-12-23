const INK = "#0a0810";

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
  grad.addColorStop(0, `rgba(${r},${g},${b},0.92)`);
  grad.addColorStop(0.34, `rgba(${r},${g},${b},0.40)`);
  grad.addColorStop(0.70, `rgba(${r},${g},${b},0.10)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}
function getGlowSprites() {
  if (!glowSprites) {
    glowSprites = {
      amber: makeGlowSprite(255, 174, 64),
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
for (let i = 0; i < 40; i++) {
  RAIN_DROPS.push({ x: (i * 0.173) % 1, y: (i * 0.291) % 1, len: 9 + (i % 4) * 3, spd: 0.70 + (i % 5) * 0.08 });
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

// Изометрический проектор под верхнюю область .arena-root.hub-mode (360x220..480x300)
export function createIsoProjector(w, h) {
  const u = Math.min(w / 12.0, h / 8.8);
  const cx = w * 0.50;
  const cy = h * 0.64;
  const iso = (gx, gy, gz = 0) => ({
    x: cx + (gx - gy) * u,
    y: cy + (gx + gy) * u * 0.45 - gz * u * 0.84
  });
  return { u, cx, cy, iso };
}

// Позиции и зоны клика 5 построек (пятиугольник вокруг костра (0, 0))
const HUB_SPOTS = [
  { id: "tavern", gx: -2.05, gy: -2.05, rx: 1.55, ry: 1.45, beaconZ: (lv) => (lv >= 2 ? 2.55 : lv >= 1 ? 1.85 : 1.05) },
  { id: "forge",  gx: -3.05, gy:  0.50, rx: 1.48, ry: 1.38, beaconZ: (lv) => (lv >= 3 ? 2.25 : lv >= 1 ? 1.80 : 0.98) },
  { id: "guild",  gx:  0.75, gy: -2.85, rx: 1.50, ry: 1.42, beaconZ: (lv) => (lv >= 4 ? 2.42 : lv >= 2 ? 1.65 : lv >= 1 ? 1.60 : 0.92) },
  { id: "shrine", gx: -0.75, gy:  2.55, rx: 1.38, ry: 1.32, beaconZ: (lv) => (lv >= 4 ? 2.38 : lv >= 1 ? 2.02 : 1.05) },
  { id: "tower",  gx:  2.75, gy: -0.05, rx: 1.38, ry: 1.58, beaconZ: (lv) => (lv >= 3 ? 2.95 : lv >= 1 ? 2.30 : 1.00) }
];

function getTotalLvl(b) {
  return (b.tavern || 0) + (b.forge || 0) + (b.guild || 0) + (b.tower || 0) + (b.shrine || 0);
}

// =========================================================================
// ТЕКСТУРИРОВАННЫЕ 3D-ИЗОМЕТРИЧЕСКИЕ ПРИМИТИВЫ (ГРАВЮРНЫЙ СТИЛЬ TESSERA)
// =========================================================================
function bilerp(p00, p10, p11, p01, u, v) {
  const tx = p00.x + (p10.x - p00.x) * u;
  const ty = p00.y + (p10.y - p00.y) * u;
  const bx = p01.x + (p11.x - p01.x) * u;
  const by = p01.y + (p11.y - p01.y) * u;
  return { x: tx + (bx - tx) * v, y: ty + (by - ty) * v };
}

function polyPts(ctx, pts, fill, stroke = INK, lw = 1.25) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
    else ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke && lw > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

// Каменная грань с настоящей перевязанной кладкой, швами, бликами и мхом!
function isoStoneFace(ctx, p00, p10, p11, p01, rows, cols, cBase, cHi, cDark, rng, mossChance = 0.14) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p00.x, p00.y);
  ctx.lineTo(p10.x, p10.y);
  ctx.lineTo(p11.x, p11.y);
  ctx.lineTo(p01.x, p01.y);
  ctx.closePath();
  ctx.fillStyle = cDark;
  ctx.fill();
  ctx.clip();

  for (let r = 0; r < rows; r++) {
    const v0 = r / rows;
    const v1 = (r + 1) / rows;
    const shift = (r % 2) * 0.46;
    for (let c = -1; c <= cols; c++) {
      const u0 = (c + shift) / cols;
      const u1 = (c + 1 + shift) / cols;
      if (u1 <= 0 || u0 >= 1) continue;
      const q00 = bilerp(p00, p10, p11, p01, u0, v0);
      const q10 = bilerp(p00, p10, p11, p01, u1, v0);
      const q11 = bilerp(p00, p10, p11, p01, u1, v1);
      const q01 = bilerp(p00, p10, p11, p01, u0, v1);
      const shade = rng();
      ctx.fillStyle = shade < 0.28 ? cHi : shade > 0.72 ? cDark : cBase;
      ctx.beginPath();
      ctx.moveTo(q00.x, q00.y); ctx.lineTo(q10.x, q10.y); ctx.lineTo(q11.x, q11.y); ctx.lineTo(q01.x, q01.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(8, 6, 14, 0.72)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Лёгкий верхний блик на грани камня
      if (shade < 0.35) {
        ctx.strokeStyle = "rgba(235, 224, 206, 0.16)";
        ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.moveTo(q00.x, q00.y); ctx.lineTo(q10.x, q10.y); ctx.stroke();
      }
      // Пятно мха у шва
      if (mossChance > 0 && rng() < mossChance) {
        const mc = bilerp(p00, p10, p11, p01, (u0 + u1) * 0.5, v1 - 0.04);
        ctx.fillStyle = "rgba(44, 78, 42, 0.78)";
        ctx.beginPath(); ctx.ellipse(mc.x, mc.y, 2.5, 1.3, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();

  polyPts(ctx, [p00, p10, p11, p01], null, INK, 1.3);
}

// Деревянная бревенчатая / дощатая грань с волокнами и штриховкой
function isoWoodFace(ctx, p00, p10, p11, p01, planks, c1, c2, rng) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p00.x, p00.y); ctx.lineTo(p10.x, p10.y); ctx.lineTo(p11.x, p11.y); ctx.lineTo(p01.x, p01.y);
  ctx.closePath();
  ctx.fillStyle = c2;
  ctx.fill();
  ctx.clip();

  for (let i = 0; i < planks; i++) {
    const v0 = i / planks, v1 = (i + 1) / planks;
    const q00 = bilerp(p00, p10, p11, p01, 0, v0);
    const q10 = bilerp(p00, p10, p11, p01, 1, v0);
    const q11 = bilerp(p00, p10, p11, p01, 1, v1);
    const q01 = bilerp(p00, p10, p11, p01, 0, v1);
    ctx.fillStyle = (i + (rng() > 0.65 ? 1 : 0)) % 2 === 0 ? c1 : c2;
    ctx.beginPath();
    ctx.moveTo(q00.x, q00.y); ctx.lineTo(q10.x, q10.y); ctx.lineTo(q11.x, q11.y); ctx.lineTo(q01.x, q01.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(8, 5, 10, 0.62)";
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }
  ctx.restore();
  polyPts(ctx, [p00, p10, p11, p01], null, INK, 1.3);
}

// Фахверковая грань (штукатурка + тёмные балки и раскосы)
function isoTimberFace(ctx, p00, p10, p11, p01, cPlaster, cBeam, bays = 3) {
  polyPts(ctx, [p00, p10, p11, p01], cPlaster, INK, 1.25);
  ctx.save();
  ctx.strokeStyle = cBeam;
  ctx.lineWidth = 1.9;
  // Горизонтальная обвязка посередине
  const m0 = bilerp(p00, p10, p11, p01, 0, 0.5);
  const m1 = bilerp(p00, p10, p11, p01, 1, 0.5);
  ctx.beginPath(); ctx.moveTo(m0.x, m0.y); ctx.lineTo(m1.x, m1.y); ctx.stroke();
  // Вертикальные стойки
  for (let i = 1; i < bays; i++) {
    const u = i / bays;
    const t = bilerp(p00, p10, p11, p01, u, 0);
    const b = bilerp(p00, p10, p11, p01, u, 1);
    ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // Диагональные раскосы на крайних пролётах
  const d1 = bilerp(p00, p10, p11, p01, 0, 1);
  const d2 = bilerp(p00, p10, p11, p01, 1 / bays, 0);
  const d3 = bilerp(p00, p10, p11, p01, 1, 1);
  const d4 = bilerp(p00, p10, p11, p01, 1 - 1 / bays, 0);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(d1.x, d1.y); ctx.lineTo(d2.x, d2.y);
  ctx.moveTo(d3.x, d3.y); ctx.lineTo(d4.x, d4.y);
  ctx.stroke();
  ctx.restore();
  polyPts(ctx, [p00, p10, p11, p01], null, INK, 1.3);
}

// Скат крыши с черепицей / дранкой
function isoShingleRoofSlope(ctx, p00, p10, p11, p01, rows, cols, c1, c2, rng, mossChance = 0.08) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p00.x, p00.y); ctx.lineTo(p10.x, p10.y); ctx.lineTo(p11.x, p11.y); ctx.lineTo(p01.x, p01.y);
  ctx.closePath();
  ctx.fillStyle = c2;
  ctx.fill();
  ctx.clip();

  for (let r = 0; r < rows; r++) {
    const v0 = r / rows, v1 = (r + 1) / rows;
    const shift = (r % 2) * 0.5;
    for (let c = -1; c <= cols; c++) {
      const u0 = (c + shift) / cols, u1 = (c + 1 + shift) / cols;
      if (u1 <= 0 || u0 >= 1) continue;
      const q00 = bilerp(p00, p10, p11, p01, u0, v0);
      const q10 = bilerp(p00, p10, p11, p01, u1, v0);
      const q11 = bilerp(p00, p10, p11, p01, u1, v1);
      const q01 = bilerp(p00, p10, p11, p01, u0, v1);
      ctx.fillStyle = rng() < 0.45 ? c1 : c2;
      ctx.beginPath();
      ctx.moveTo(q00.x, q00.y); ctx.lineTo(q10.x, q10.y); ctx.lineTo(q11.x, q11.y); ctx.lineTo(q01.x, q01.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(8, 5, 12, 0.56)";
      ctx.lineWidth = 0.75;
      ctx.stroke();

      if (mossChance > 0 && rng() < mossChance) {
        const mc = bilerp(p00, p10, p11, p01, (u0 + u1) * 0.5, (v0 + v1) * 0.5);
        ctx.fillStyle = "rgba(42, 74, 38, 0.72)";
        ctx.beginPath(); ctx.ellipse(mc.x, mc.y, 2.2, 1.2, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
  polyPts(ctx, [p00, p10, p11, p01], null, INK, 1.35);
}

// Каменный 3D-блок с кладкой на видимых гранях
function isoStoneBox(ctx, iso, x0, y0, z0, x1, y1, z1, pal, rows, cols, rng, moss = 0.12) {
  const p001 = iso(x0, y0, z1), p101 = iso(x1, y0, z1), p111 = iso(x1, y1, z1), p011 = iso(x0, y1, z1);
  const p100 = iso(x1, y0, z0), p110 = iso(x1, y1, z0), p010 = iso(x0, y1, z0);
  isoStoneFace(ctx, p011, p111, p110, p010, rows, cols, pal.l, pal.lHi, pal.lDk, rng, moss);
  isoStoneFace(ctx, p111, p101, p100, p110, rows, Math.max(2, cols - 1), pal.r, pal.rHi, pal.rDk, rng, moss);
  polyPts(ctx, [p001, p101, p111, p011], pal.top, INK, 1.25);
  // Лёгкая штриховка на верхней плите
  ctx.strokeStyle = "rgba(8, 6, 14, 0.36)";
  ctx.lineWidth = 0.8;
  const m1 = bilerp(p001, p101, p111, p011, 0.5, 0);
  const m2 = bilerp(p001, p101, p111, p011, 0.5, 1);
  ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.stroke();
}

// Простой 3D-блок (для мелких деталей: лавки, наковальня, окантовки)
function isoBox(ctx, iso, x0, y0, z0, x1, y1, z1, cTop, cLeft, cRight, lw = 1.15) {
  const p001 = iso(x0, y0, z1), p101 = iso(x1, y0, z1), p111 = iso(x1, y1, z1), p011 = iso(x0, y1, z1);
  const p100 = iso(x1, y0, z0), p110 = iso(x1, y1, z0), p010 = iso(x0, y1, z0);
  polyPts(ctx, [p011, p111, p110, p010], cLeft, INK, lw);
  polyPts(ctx, [p101, p111, p110, p100], cRight, INK, lw);
  polyPts(ctx, [p001, p101, p111, p011], cTop, INK, lw);
}

const PAL_STONE = { top: "#686178", l: "#494358", lHi: "#5b546b", lDk: "#312c3d", r: "#363144", rHi: "#464057", rDk: "#221e2c" };
const PAL_RUIN  = { top: "#524c60", l: "#3b3648", lHi: "#4d475c", lDk: "#24202e", r: "#2b2736", rHi: "#393447", rDk: "#191622" };
const PAL_SHRINE = { top: "#5b678c", l: "#3c4666", lHi: "#4f5c82", lDk: "#252c42", r: "#2b334d", rHi: "#394466", rDk: "#191e30" };

function drawIsoShadow(ctx, iso, u, gx, gy, rx, ry) {
  const p = iso(gx + 0.14, gy + 0.14, 0);
  ctx.fillStyle = "rgba(4, 3, 9, 0.54)";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx * u, ry * u * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Хвойное дерево с рваными многослойными лапами в гравюрном стиле
function drawPineTree(ctx, x, y, sc, c1, c2, rng) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  // Тень под деревом
  ctx.fillStyle = "rgba(4,3,8,0.48)";
  ctx.beginPath(); ctx.ellipse(1, 2, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
  // Ствол
  ctx.fillStyle = "#2b1a12";
  ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
  ctx.fillRect(-2.2, -9, 4.4, 11); ctx.strokeRect(-2.2, -9, 4.4, 11);
  // 4 яруса хвои с рваными краями
  for (let i = 0; i < 4; i++) {
    const by = -6 - i * 6.5;
    const w = 12.5 - i * 2.4;
    const h = 11.5 - i * 1.1;
    ctx.beginPath();
    ctx.moveTo(0, by - h);
    ctx.lineTo(w * 0.55, by - h * 0.35);
    ctx.lineTo(w, by);
    ctx.lineTo(w * 0.4, by - 1.5);
    ctx.lineTo(0, by + 1.5);
    ctx.lineTo(-w * 0.4, by - 1.5);
    ctx.lineTo(-w, by);
    ctx.lineTo(-w * 0.55, by - h * 0.35);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.0; ctx.stroke();
    // Лунный блик на левой кромке
    if (rng() < 0.7) {
      ctx.strokeStyle = "rgba(176, 210, 238, 0.16)";
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(0, by - h); ctx.lineTo(-w * 0.82, by - 1); ctx.stroke();
    }
  }
  ctx.restore();
}

// Корявое мёртвое дерево (у Святилища)
function drawGnarledTree(ctx, x, y, sc) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.fillStyle = "rgba(4,3,8,0.45)";
  ctx.beginPath(); ctx.ellipse(0, 2, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5.2; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, 1); ctx.quadraticCurveTo(-4, -12, 2, -24);
  ctx.moveTo(-1, -13); ctx.quadraticCurveTo(-11, -18, -14, -27);
  ctx.moveTo(1, -17); ctx.quadraticCurveTo(10, -22, 13, -29);
  ctx.stroke();
  ctx.strokeStyle = "#473429"; ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

// Гравюрный валун со сколом и мхом
function drawRock(ctx, x, y, rx, ry, c1, c2, moss = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(4,3,8,0.42)";
  ctx.beginPath(); ctx.ellipse(1.5, ry * 0.45, rx * 1.05, ry * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-rx, ry * 0.35);
  ctx.lineTo(-rx * 0.68, -ry * 0.62);
  ctx.lineTo(rx * 0.20, -ry);
  ctx.lineTo(rx, -ry * 0.12);
  ctx.lineTo(rx * 0.72, ry * 0.56);
  ctx.lineTo(-rx * 0.52, ry * 0.62);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -ry, 0, ry);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.15; ctx.stroke();
  // Грань скола
  ctx.strokeStyle = "rgba(8,6,14,0.55)"; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(rx * 0.2, -ry); ctx.lineTo(0, 0); ctx.lineTo(-rx * 0.52, ry * 0.62); ctx.stroke();
  if (moss) {
    ctx.fillStyle = "rgba(44, 78, 42, 0.72)";
    ctx.beginPath(); ctx.ellipse(-rx * 0.25, -ry * 0.35, rx * 0.34, ry * 0.22, -0.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Выложенная каменная тропа с варьирующимися плитами
function drawOrganicPath(ctx, iso, u, ax, ay, bx, by, steps, rng, paved) {
  for (let i = 1; i < steps; i++) {
    const f = i / steps;
    const jx = (rng() - 0.5) * 0.18;
    const jy = (rng() - 0.5) * 0.18;
    const p = iso(ax + (bx - ax) * f + jx, ay + (by - ay) * f + jy, 0.01);
    const rx = (paved ? 0.27 : 0.20) * u * (0.82 + rng() * 0.36);
    const ry = rx * 0.48;
    ctx.fillStyle = paved ? (i % 2 === 0 ? "#4d465e" : "#3d384c") : "#2f2a3c";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, ry, (rng() - 0.5) * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(8,6,14,0.72)";
    ctx.lineWidth = paved ? 1.05 : 0.75;
    ctx.stroke();
    if (paved && rng() < 0.45) {
      ctx.strokeStyle = "rgba(220,210,196,0.16)";
      ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(p.x, p.y, rx * 0.65, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
  }
}

// =========================================================================
// СИММЕТРИЧНЫЙ V-ПЕРИМЕТР УКРЕПЛЕНИЙ (эволюция 0..20)
// =========================================================================
function drawPerimeterWalls(ctx, iso, u, totalLvl, rng) {
  const zEdge = -3.85;
  if (totalLvl < 4) {
    // Обветшалые сломанные колья + мшистые валуны на обоих флангах
    const drawBroken = (x0, y0, x1, y1, n) => {
      for (let i = 0; i <= n; i++) {
        const f = i / n;
        const gx = x0 + (x1 - x0) * f;
        const gy = y0 + (y1 - y0) * f;
        if (rng() < 0.28) {
          if (rng() < 0.55) {
            const rp = iso(gx, gy, 0);
            drawRock(ctx, rp.x, rp.y, u * 0.22, u * 0.13, "#4c465e", "#201c2b", true);
          }
          continue;
        }
        const h = 0.26 + rng() * 0.36;
        const p0 = iso(gx, gy, 0);
        const p1 = iso(gx + (rng() - 0.5) * 0.12, gy, h);
        ctx.strokeStyle = INK; ctx.lineWidth = 4.0; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        ctx.strokeStyle = "#593822"; ctx.lineWidth = 2.0;
        ctx.stroke();
      }
    };
    drawBroken(zEdge, zEdge, zEdge, 1.35, 14);
    drawBroken(zEdge, zEdge, 1.35, zEdge, 14);
    return;
  }

  if (totalLvl < 10) {
    // Сплошной бревенчатый частокол по обоим тыльным флангам
    const drawPalisade = (x0, y0, x1, y1, n) => {
      for (let i = 0; i <= n; i++) {
        const f = i / n;
        const gx = x0 + (x1 - x0) * f;
        const gy = y0 + (y1 - y0) * f;
        const h = 0.64 + (i % 3 === 0 ? 0.08 : 0);
        const p0 = iso(gx, gy, 0), p1 = iso(gx, gy, h);
        ctx.strokeStyle = INK; ctx.lineWidth = 4.4; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? "#6b4328" : "#54341e"; ctx.lineWidth = 2.3;
        ctx.stroke();
      }
      const b0 = iso(x0, y0, 0.36), b1 = iso(x1, y1, 0.36);
      ctx.strokeStyle = "#362012"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
    };
    drawPalisade(zEdge, zEdge, zEdge, 1.35, 19);
    drawPalisade(zEdge, zEdge, 1.35, zEdge, 19);
    return;
  }

  // 10..20: текстурированные каменные стены с кладкой, мерлонами и 3 угловыми бастионами!
  const wallH = totalLvl >= 16 ? 0.90 : 0.74;
  isoStoneBox(ctx, iso, zEdge - 0.16, zEdge, 0, zEdge + 0.16, 1.35, wallH, PAL_STONE, 3, 7, rng, 0.08);
  isoStoneBox(ctx, iso, zEdge, zEdge - 0.16, 0, 1.35, zEdge + 0.16, wallH, PAL_STONE, 3, 7, rng, 0.08);

  for (let t = zEdge + 0.5; t <= 1.0; t += 0.65) {
    isoBox(ctx, iso, zEdge - 0.15, t - 0.14, wallH, zEdge + 0.15, t + 0.14, wallH + 0.22, "#7d7590", "#454057", "#5c5570", 1.0);
    isoBox(ctx, iso, t - 0.14, zEdge - 0.15, wallH, t + 0.14, zEdge + 0.15, wallH + 0.22, "#7d7590", "#554e69", "#373247", 1.0);
  }

  const bH = wallH + 0.36;
  [[zEdge, zEdge], [zEdge, 1.45], [1.45, zEdge]].forEach(([bx, by]) => {
    isoStoneBox(ctx, iso, bx - 0.34, by - 0.34, 0, bx + 0.34, by + 0.34, bH, PAL_STONE, 4, 3, rng, 0.06);
    if (totalLvl >= 16) {
      const bp = iso(bx, by, bH + 0.06);
      ctx.fillStyle = "#b45309";
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(bp.x, bp.y, u * 0.18, u * 0.09, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  });
}

// =========================================================================
// 5 АКТУАЛЬНЫХ ТЕКСТУРИРОВАННЫХ ПОСТРОЕК (Ур. 0–4)
// =========================================================================

// 1. ТАВЕРНА «ПОСЛЕДНЯЯ ГРАНЬ» (-2.05, -2.05)
function drawTavern(ctx, iso, u, lv, rng) {
  const cx = -2.05, cy = -2.05;
  drawIsoShadow(ctx, iso, u, cx, cy, lv === 0 ? 1.25 : 1.60, lv === 0 ? 1.10 : 1.44);

  if (lv === 0) {
    // Каменный фундамент с кладкой, остаток очага, обугленные балки и разбитая бочка
    isoStoneBox(ctx, iso, cx - 0.96, cy - 0.76, 0, cx + 0.96, cy + 0.76, 0.24, PAL_RUIN, 2, 4, rng, 0.28);
    isoStoneBox(ctx, iso, cx - 0.85, cy - 0.68, 0.24, cx - 0.36, cy - 0.24, 0.76, PAL_RUIN, 3, 2, rng, 0.26);
    isoStoneBox(ctx, iso, cx + 0.42, cy + 0.16, 0.24, cx + 0.82, cy + 0.56, 0.48, PAL_RUIN, 2, 2, rng, 0.30);
    // Упавшие обугленные стропила
    const b0 = iso(cx - 0.52, cy - 0.28, 0.56), b1 = iso(cx + 0.42, cy + 0.28, 0.26);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
    ctx.strokeStyle = "#4d301d"; ctx.lineWidth = 2.4; ctx.stroke();
    return;
  }

  const w = lv >= 3 ? 1.10 : 0.96;
  const d = lv >= 3 ? 0.84 : 0.74;
  const h1 = lv >= 2 ? 0.86 : 0.80;

  if (lv === 1) {
    // Каменный цоколь + бревенчатый сруб (тёплое дерево, а не гладкий серый куб!)
    isoStoneBox(ctx, iso, cx - w, cy - d, 0, cx + w, cy + d, 0.26, PAL_STONE, 1, 5, rng, 0.16);
    const p001 = iso(cx - w, cy - d, h1), p101 = iso(cx + w, cy - d, h1), p111 = iso(cx + w, cy + d, h1), p011 = iso(cx - w, cy + d, h1);
    const p100 = iso(cx + w, cy - d, 0.26), p110 = iso(cx + w, cy + d, 0.26), p010 = iso(cx - w, cy + d, 0.26);
    isoWoodFace(ctx, p011, p111, p110, p010, 4, "#6e462b", "#4f311d", rng);
    isoWoodFace(ctx, p111, p101, p100, p110, 4, "#52331f", "#382214", rng);
    // Тесовая крыша с гонтом и мхом
    const r0 = iso(cx - w - 0.12, cy, 1.54), r1 = iso(cx + w + 0.12, cy, 1.54);
    const a = iso(cx - w - 0.12, cy - d - 0.10, h1 - 0.04), b = iso(cx + w + 0.12, cy - d - 0.10, h1 - 0.04);
    const c = iso(cx + w + 0.12, cy + d + 0.10, h1 - 0.04), dd = iso(cx - w - 0.12, cy + d + 0.10, h1 - 0.04);
    polyPts(ctx, [a, b, r1, r0], "#382419", INK, 1.25);
    isoShingleRoofSlope(ctx, r0, r1, c, dd, 4, 7, "#694127", "#4a2d1b", rng, 0.14);
    polyPts(ctx, [b, c, r1], "#573722", INK, 1.3);
    // Каменная труба камина с кладкой
    isoStoneBox(ctx, iso, cx + w * 0.36, cy - d * 0.50, h1, cx + w * 0.70, cy - d * 0.16, 1.72, PAL_STONE, 3, 2, rng, 0.08);
    // Дубовые бочки у входа
    const br = iso(cx - w * 0.68, cy + d + 0.22, 0.14);
    ctx.fillStyle = "#6e4324"; ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.ellipse(br.x, br.y, u * 0.14, u * 0.17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    // Ур. 2–4: каменный первый этаж + нависающий фахверковый второй этаж + черепичная крыша!
    isoStoneBox(ctx, iso, cx - w, cy - d, 0, cx + w, cy + d, h1, PAL_STONE, 3, 5, rng, 0.08);
    const h2 = lv >= 4 ? 1.66 : 1.50;
    const ox = 0.08;
    const p001 = iso(cx - w - ox, cy - d - ox, h2), p101 = iso(cx + w + ox, cy - d - ox, h2), p111 = iso(cx + w + ox, cy + d + ox, h2), p011 = iso(cx - w - ox, cy + d + ox, h2);
    const p100 = iso(cx + w + ox, cy - d - ox, h1), p110 = iso(cx + w + ox, cy + d + ox, h1), p010 = iso(cx - w - ox, cy + d + ox, h1);
    isoTimberFace(ctx, p011, p111, p110, p010, "#b8a484", "#362012", 4);
    isoTimberFace(ctx, p111, p101, p100, p110, "#8f7d62", "#26160c", 3);

    const peak = lv >= 4 ? 2.42 : 2.22;
    const r0 = iso(cx - w - 0.16, cy, peak), r1 = iso(cx + w + 0.16, cy, peak);
    const a = iso(cx - w - 0.16, cy - d - 0.16, h2 - 0.04), b = iso(cx + w + 0.16, cy - d - 0.16, h2 - 0.04);
    const c = iso(cx + w + 0.16, cy + d + 0.16, h2 - 0.04), dd = iso(cx - w - 0.16, cy + d + 0.16, h2 - 0.04);
    polyPts(ctx, [a, b, r1, r0], "#471c22", INK, 1.25);
    isoShingleRoofSlope(ctx, r0, r1, c, dd, 5, 8, lv >= 4 ? "#992d3c" : "#783135", lv >= 4 ? "#691d28" : "#542126", rng, 0.05);
    polyPts(ctx, [b, c, r1], "#6e5a44", INK, 1.3);
    if (lv >= 4) {
      ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(r0.x, r0.y); ctx.lineTo(r1.x, r1.y); ctx.stroke();
    }
    isoStoneBox(ctx, iso, cx + w * 0.40, cy - d * 0.56, h2, cx + w * 0.74, cy - d * 0.22, peak + 0.24, PAL_STONE, 3, 2, rng, 0.04);
  }

  // Светящиеся окна с переплётом и дубовая дверь под козырьком
  const drawPanedWin = (gx, gz, col) => {
    const p1 = iso(gx - 0.16, cy + d + (gz > h1 ? 0.09 : 0.02), gz + 0.25);
    const p2 = iso(gx + 0.16, cy + d + (gz > h1 ? 0.09 : 0.02), gz + 0.25);
    const p3 = iso(gx + 0.16, cy + d + (gz > h1 ? 0.09 : 0.02), gz);
    const p4 = iso(gx - 0.16, cy + d + (gz > h1 ? 0.09 : 0.02), gz);
    polyPts(ctx, [p1, p2, p3, p4], col, INK, 1.15);
    ctx.strokeStyle = "#362012"; ctx.lineWidth = 0.85;
    const h0 = bilerp(p1, p2, p3, p4, 0, 0.5), h2p = bilerp(p1, p2, p3, p4, 1, 0.5);
    const v0 = bilerp(p1, p2, p3, p4, 0.5, 0), v2p = bilerp(p1, p2, p3, p4, 0.5, 1);
    ctx.beginPath(); ctx.moveTo(h0.x, h0.y); ctx.lineTo(h2p.x, h2p.y); ctx.moveTo(v0.x, v0.y); ctx.lineTo(v2p.x, v2p.y); ctx.stroke();
  };
  drawPanedWin(cx - 0.48, 0.32, "#fbbf24");
  drawPanedWin(cx + 0.48, 0.32, "#fbbf24");
  if (lv >= 2) {
    drawPanedWin(cx - 0.46, 1.04, lv >= 4 ? "#fef08a" : "#fbbf24");
    drawPanedWin(cx + 0.46, 1.04, lv >= 4 ? "#fef08a" : "#fbbf24");
  }
  // Входная дверь и козырёк
  polyPts(ctx, [
    iso(cx - 0.16, cy + d + 0.02, 0.58), iso(cx + 0.16, cy + d + 0.02, 0.58),
    iso(cx + 0.16, cy + d + 0.02, 0.02), iso(cx - 0.16, cy + d + 0.02, 0.02)
  ], "#472916", INK, 1.25);
  if (lv >= 3) {
    [-0.24, 0.24].forEach((ox) => {
      const top = iso(cx + ox, cy + d + 0.10, 0.78);
      const bot = iso(cx + ox, cy + d + 0.10, 0.22);
      ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(bot.x, bot.y); ctx.stroke();
    });
  }
}

// 2. КУЗНИЦА МАСТЕРА (-3.05, 0.50) — L-образный открытый двор с домной и наковальней
function drawForge(ctx, iso, u, lv, rng) {
  const cx = -3.05, cy = 0.50;
  drawIsoShadow(ctx, iso, u, cx, cy, lv === 0 ? 1.15 : 1.48, lv === 0 ? 1.02 : 1.34);

  // Каменный мощёный двор с плитами
  isoStoneBox(ctx, iso, cx - 0.98, cy - 0.98, 0, cx + 0.98, cy + 0.98, 0.14, lv === 0 ? PAL_RUIN : PAL_STONE, 1, 5, rng, lv === 0 ? 0.30 : 0.08);

  if (lv === 0) {
    // Разрушенный каменный очаг, обломки кирпича, остывшая куча шлака и поваленная колода
    isoStoneBox(ctx, iso, cx - 0.80, cy - 0.80, 0.14, cx - 0.06, cy - 0.10, 0.64, PAL_RUIN, 3, 3, rng, 0.30);
    // Провал-зольник с пеплом
    polyPts(ctx, [
      iso(cx - 0.52, cy - 0.08, 0.42), iso(cx - 0.16, cy - 0.08, 0.42),
      iso(cx - 0.16, cy - 0.08, 0.16), iso(cx - 0.52, cy - 0.08, 0.16)
    ], "#14111a", INK, 1.1);
    const ash = iso(cx + 0.26, cy + 0.30, 0.16);
    drawRock(ctx, ash.x, ash.y, u * 0.28, u * 0.14, "#383444", "#1b1824", true);
    isoBox(ctx, iso, cx - 0.55, cy + 0.35, 0.14, cx - 0.10, cy + 0.60, 0.30, "#593720", "#301d10", "#422817", 1.0);
    return;
  }

  // Текстурированная каменная печь / домна и высокая труба
  const furnH = lv >= 4 ? 1.30 : lv >= 3 ? 1.12 : 0.90;
  isoStoneBox(ctx, iso, cx - 0.90, cy - 0.90, 0.14, cx + 0.20, cy - 0.06, furnH, PAL_STONE, 3, 4, rng, 0.08);
  const chimH = lv >= 4 ? 2.18 : lv >= 3 ? 1.94 : 1.58;
  isoStoneBox(ctx, iso, cx - 0.80, cy - 0.80, furnH, cx - 0.28, cy - 0.28, chimH, PAL_STONE, 4, 2, rng, 0.04);

  if (lv >= 4) {
    // Позолоченные стяжные обручи домны
    [chimH - 0.24, chimH - 0.52].forEach((hz) => {
      const r0 = iso(cx - 0.80, cy - 0.28, hz), r1 = iso(cx - 0.28, cy - 0.28, hz), r2 = iso(cx - 0.28, cy - 0.80, hz);
      ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(r0.x, r0.y); ctx.lineTo(r1.x, r1.y); ctx.lineTo(r2.x, r2.y); ctx.stroke();
    });
  }

  // Арочное пылающее устье горна
  polyPts(ctx, [
    iso(cx - 0.56, cy - 0.04, 0.62), iso(cx - 0.04, cy - 0.04, 0.62),
    iso(cx - 0.04, cy - 0.04, 0.16), iso(cx - 0.56, cy - 0.04, 0.16)
  ], lv >= 4 ? "#fef08a" : "#fb923c", INK, 1.25);

  // L-крыло навеса (Ур. 2+) с дранковой / шиферной крышей
  if (lv >= 2) {
    const p011 = iso(cx - 0.88, cy + 0.88, 0.86), p111 = iso(cx - 0.20, cy + 0.88, 0.86);
    const p101 = iso(cx - 0.20, cy - 0.06, 0.86), p100 = iso(cx - 0.20, cy - 0.06, 0.14);
    const p110 = iso(cx - 0.20, cy + 0.88, 0.14), p010 = iso(cx - 0.88, cy + 0.88, 0.14);
    isoWoodFace(ctx, p011, p111, p110, p010, 3, "#5e3b24", "#3d2515", rng);
    isoWoodFace(ctx, p111, p101, p100, p110, 3, "#472c1a", "#2e1c10", rng);

    const r0 = iso(cx - 0.54, cy - 0.10, 1.34), r1 = iso(cx - 0.54, cy + 0.94, 1.34);
    const a = iso(cx - 0.96, cy - 0.10, 0.84), b = iso(cx - 0.14, cy - 0.10, 0.84);
    const c = iso(cx - 0.14, cy + 0.94, 0.84), dd = iso(cx - 0.96, cy + 0.94, 0.84);
    polyPts(ctx, [a, dd, r1, r0], "#362216", INK, 1.2);
    isoShingleRoofSlope(ctx, r0, r1, c, b, 3, 5, lv >= 4 ? "#526075" : "#664026", lv >= 4 ? "#333d4d" : "#452a19", rng, 0.08);
    polyPts(ctx, [dd, c, r1], "#472c1a", INK, 1.25);
  }

  // Наковальня на дубовой колоде в открытом углу двора
  isoBox(ctx, iso, cx + 0.24, cy + 0.26, 0.14, cx + 0.56, cy + 0.58, 0.38, "#6e4427", "#3b2314", "#52321c", 1.0);
  isoBox(ctx, iso, cx + 0.16, cy + 0.28, 0.38, cx + 0.64, cy + 0.54, 0.54, lv >= 4 ? "#e2e8f0" : "#94a3b8", "#475569", "#64748b", 1.15);

  if (lv >= 3) {
    isoBox(ctx, iso, cx + 0.36, cy - 0.56, 0.14, cx + 0.78, cy - 0.16, 0.44, lv >= 4 ? "#f97316" : "#38bdf8", "#3d281a", "#523522", 1.05);
  }
}

// 3. РОТОНДА ИСПЫТАНИЙ (0.75, -2.85) — полукруглая колоннада + песчаный ринг + ажурный купол
function drawRotunda(ctx, iso, u, lv, rng) {
  const cx = 0.75, cy = -2.85;
  drawIsoShadow(ctx, iso, u, cx, cy, 1.48, 1.38);

  // Каменный бордюр и песчаная арена с фактурой
  const c0 = iso(cx, cy, 0.04);
  ctx.fillStyle = "#2d283b";
  ctx.strokeStyle = INK; ctx.lineWidth = 1.65;
  ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * 1.22, u * 0.58, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Сегментные камни бордюра
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bp = { x: c0.x + Math.cos(a) * u * 1.10, y: c0.y + Math.sin(a) * u * 0.51 };
    ctx.fillStyle = i % 2 === 0 ? "#4f4961" : "#3d384c";
    ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(bp.x, bp.y, u * 0.16, u * 0.08, a + 1.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  ctx.fillStyle = lv === 0 ? "#363136" : lv >= 3 ? "#806747" : "#614e39";
  ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * 0.98, u * 0.45, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (lv === 0) {
    // Лужа в центре заросшего ринга и упавший барабан колонны
    ctx.fillStyle = "rgba(22, 38, 64, 0.85)";
    ctx.beginPath(); ctx.ellipse(c0.x - 4, c0.y + 2, u * 0.36, u * 0.14, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(148,186,232,0.28)"; ctx.lineWidth = 0.85; ctx.stroke();
  } else if (lv >= 4) {
    ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * 0.46, u * 0.21, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c0.x - u * 0.46, c0.y); ctx.lineTo(c0.x + u * 0.46, c0.y);
    ctx.moveTo(c0.x, c0.y - u * 0.21); ctx.lineTo(c0.x, c0.y + u * 0.21);
    ctx.stroke();
  }

  const colAngs = [Math.PI * 0.86, Math.PI * 1.09, Math.PI * 1.32, Math.PI * 1.54, Math.PI * 1.76];
  const R = 0.96;

  if (lv === 0) {
    colAngs.forEach((a, i) => {
      const gx = cx + Math.cos(a) * R, gy = cy + Math.sin(a) * R;
      const sh = 0.26 + ((i * 7) % 3) * 0.16;
      isoStoneBox(ctx, iso, gx - 0.13, gy - 0.13, 0.05, gx + 0.13, gy + 0.13, sh, PAL_RUIN, 2, 1, rng, 0.34);
    });
    return;
  }

  if (lv === 1) {
    const gx = cx - 0.72, gy = cy - 0.42;
    isoStoneBox(ctx, iso, gx - 0.17, gy - 0.17, 0.05, gx + 0.17, gy + 0.17, 0.50, PAL_STONE, 2, 2, rng, 0.14);
    const p0 = iso(gx, gy, 0.50), p1 = iso(gx, gy, 1.50);
    ctx.strokeStyle = "#6e4426"; ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    polyPts(ctx, [p1, { x: p1.x + u * 0.46, y: p1.y + 3 }, { x: p1.x, y: p1.y + 8.5 }], "#b91c1c", INK, 1.05);
    return;
  }

  const colH = lv >= 3 ? 1.26 : 1.08;
  const colTops = [];
  colAngs.forEach((a) => {
    const gx = cx + Math.cos(a) * R, gy = cy + Math.sin(a) * R;
    isoStoneBox(ctx, iso, gx - 0.13, gy - 0.13, 0.05, gx + 0.13, gy + 0.13, colH, PAL_STONE, 4, 1, rng, 0.06);
    colTops.push(iso(gx, gy, colH));
  });

  ctx.strokeStyle = INK; ctx.lineWidth = 6.4; ctx.lineCap = "round";
  ctx.beginPath();
  colTops.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.strokeStyle = lv >= 4 ? "#8a809c" : "#6f6782"; ctx.lineWidth = 3.8;
  ctx.stroke();
  if (lv >= 4) { ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 1.4; ctx.stroke(); }

  const bColors = ["#2563eb", "#ea580c", null, "#eab308", "#9333ea"];
  colTops.forEach((p, idx) => {
    const col = bColors[idx];
    if (!col || (lv < 4 && (idx === 0 || idx === 4))) return;
    ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.fillRect(p.x - 2.6, p.y + 3, 5.2, 13);
    ctx.strokeRect(p.x - 2.6, p.y + 3, 5.2, 13);
  });

  if (lv >= 4) {
    const peak = iso(cx, cy, 2.12);
    colTops.forEach((p) => {
      const mx = (p.x + peak.x) * 0.5;
      const my = Math.min(p.y, peak.y) - 3;
      ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(mx, my, peak.x, peak.y); ctx.stroke();
      ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 1.55;
      ctx.stroke();
    });
    polyPts(ctx, [
      { x: peak.x, y: peak.y - 7 }, { x: peak.x + 5, y: peak.y - 1 },
      { x: peak.x, y: peak.y + 5 }, { x: peak.x - 5, y: peak.y - 1 }
    ], "#fef08a", "#f5c556", 1.2);
  }
}

// 4. СТОРОЖЕВАЯ БАШНЯ «ДОЗОР РУБЕЖЕЙ» (2.75, -0.05)
function drawWatchtower(ctx, iso, u, lv, rng) {
  const cx = 2.75, cy = -0.05;
  drawIsoShadow(ctx, iso, u, cx, cy, 1.15, 1.05);

  // Каменный утёс-фундамент с кладкой
  isoStoneBox(ctx, iso, cx - 0.76, cy - 0.76, 0, cx + 0.76, cy + 0.76, 0.24, lv === 0 ? PAL_RUIN : PAL_STONE, 2, 4, rng, lv === 0 ? 0.30 : 0.10);

  if (lv === 0) {
    // Разрушенное каменное основание с рваной стеной и торчащими обломками брёвен!
    isoStoneBox(ctx, iso, cx - 0.56, cy - 0.56, 0.24, cx + 0.08, cy + 0.10, 0.70, PAL_RUIN, 3, 2, rng, 0.32);
    isoStoneBox(ctx, iso, cx + 0.08, cy - 0.44, 0.24, cx + 0.52, cy + 0.48, 0.46, PAL_RUIN, 2, 2, rng, 0.28);
    // Сломанные дозорные балки, торчащие из руин
    const t0 = iso(cx - 0.10, cy + 0.06, 0.54), t1 = iso(cx + 0.22, cy - 0.20, 1.02);
    const t2 = iso(cx + 0.16, cy + 0.18, 0.44), t3 = iso(cx - 0.22, cy + 0.34, 0.88);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(t0.x, t0.y); ctx.lineTo(t1.x, t1.y); ctx.moveTo(t2.x, t2.y); ctx.lineTo(t3.x, t3.y); ctx.stroke();
    ctx.strokeStyle = "#543520"; ctx.lineWidth = 2.1; ctx.stroke();
    return;
  }

  if (lv === 1) {
    const corners = [[-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42]];
    corners.forEach(([ox, oy]) => {
      const a = iso(cx + ox, cy + oy, 0.24), b = iso(cx + ox, cy + oy, 1.50);
      ctx.strokeStyle = INK; ctx.lineWidth = 4.0;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = "#694126"; ctx.lineWidth = 2.0; ctx.stroke();
    });
    const d1 = iso(cx - 0.42, cy + 0.42, 0.30), d2 = iso(cx + 0.42, cy + 0.42, 1.34);
    const d3 = iso(cx + 0.42, cy + 0.42, 0.30), d4 = iso(cx - 0.42, cy + 0.42, 1.34);
    ctx.strokeStyle = "#4d2f1a"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(d1.x, d1.y); ctx.lineTo(d2.x, d2.y); ctx.moveTo(d3.x, d3.y); ctx.lineTo(d4.x, d4.y); ctx.stroke();
    isoBox(ctx, iso, cx - 0.54, cy - 0.54, 1.38, cx + 0.54, cy + 0.54, 1.52, "#754a2c", "#3f2616", "#56351e", 1.15);
    const r0 = iso(cx - 0.58, cy, 2.12), r1 = iso(cx + 0.58, cy, 2.12);
    const a = iso(cx - 0.58, cy - 0.58, 1.76), b = iso(cx + 0.58, cy - 0.58, 1.76);
    const c = iso(cx + 0.58, cy + 0.58, 1.76), dd = iso(cx - 0.58, cy + 0.58, 1.76);
    polyPts(ctx, [a, b, r1, r0], "#36251d", INK, 1.2);
    isoShingleRoofSlope(ctx, r0, r1, c, dd, 3, 4, "#5c4132", "#3f2c22", rng, 0.12);
    polyPts(ctx, [b, c, r1], "#4a3326", INK, 1.2);
    return;
  }

  const h = lv === 2 ? 1.54 : lv === 3 ? 1.90 : 2.12;
  const r = lv >= 4 ? 0.58 : 0.52;
  isoStoneBox(ctx, iso, cx - r, cy - r, 0.24, cx + r, cy + r, h, PAL_STONE, lv >= 3 ? 6 : 5, 3, rng, 0.08);

  [0.74, 1.28].forEach((bz) => {
    if (bz > h - 0.25) return;
    const p1 = iso(cx, cy + r + 0.02, bz + 0.24), p2 = iso(cx, cy + r + 0.02, bz);
    ctx.strokeStyle = "#fb923c"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  });

  if (lv === 2) {
    const pr = r + 0.14;
    const p011 = iso(cx - pr, cy + pr, h + 0.36), p111 = iso(cx + pr, cy + pr, h + 0.36);
    const p101 = iso(cx + pr, cy - pr, h + 0.36), p100 = iso(cx + pr, cy - pr, h);
    const p110 = iso(cx + pr, cy + pr, h), p010 = iso(cx - pr, cy + pr, h);
    isoWoodFace(ctx, p011, p111, p110, p010, 3, "#6b4327", "#472c1a", rng);
    isoWoodFace(ctx, p111, p101, p100, p110, 3, "#4f311c", "#331f12", rng);
    const r0 = iso(cx - pr - 0.06, cy, h + 0.80), r1 = iso(cx + pr + 0.06, cy, h + 0.80);
    const a = iso(cx - pr - 0.06, cy - pr - 0.06, h + 0.36), b = iso(cx + pr + 0.06, cy - pr - 0.06, h + 0.36);
    const c = iso(cx + pr + 0.06, cy + pr + 0.06, h + 0.36), dd = iso(cx - pr - 0.06, cy + pr + 0.06, h + 0.36);
    polyPts(ctx, [a, b, r1, r0], "#302b32", INK, 1.2);
    isoShingleRoofSlope(ctx, r0, r1, c, dd, 3, 5, "#504752", "#38323b", rng, 0.08);
    polyPts(ctx, [b, c, r1], "#3f3842", INK, 1.2);
  } else {
    const pr = r + 0.16;
    isoStoneBox(ctx, iso, cx - pr, cy - pr, h, cx + pr, cy + pr, h + 0.28, PAL_STONE, 2, 4, rng, 0.04);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
      const mx = cx + sx * (pr - 0.12), my = cy + sy * (pr - 0.12);
      isoBox(ctx, iso, mx - 0.11, my - 0.11, h + 0.28, mx + 0.11, my + 0.11, h + 0.48, "#857e99", "#4a445e", "#605975", 1.0);
    });
    const r0 = iso(cx - 0.38, cy, h + 0.90), r1 = iso(cx + 0.38, cy, h + 0.90);
    const a = iso(cx - 0.38, cy - 0.38, h + 0.58), b = iso(cx + 0.38, cy - 0.38, h + 0.58);
    const c = iso(cx + 0.38, cy + 0.38, h + 0.58), dd = iso(cx - 0.38, cy + 0.38, h + 0.58);
    polyPts(ctx, [a, b, r1, r0], "#2b3545", INK, 1.15);
    isoShingleRoofSlope(ctx, r0, r1, c, dd, 2, 4, "#52627a", "#374354", rng, 0.04);
    polyPts(ctx, [b, c, r1], "#3b4759", INK, 1.15);
    if (lv >= 4) {
      const b1 = iso(cx - 0.26, cy + pr + 0.04, h + 0.14);
      const b2 = iso(cx + 0.26, cy + pr + 0.04, h + 0.14);
      ctx.fillStyle = "#2563eb"; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
      ctx.fillRect(b1.x - 2.6, b1.y, 5.2, 11); ctx.strokeRect(b1.x - 2.6, b1.y, 5.2, 11);
      ctx.fillStyle = "#9333ea";
      ctx.fillRect(b2.x - 2.6, b2.y, 5.2, 11); ctx.strokeRect(b2.x - 2.6, b2.y, 5.2, 11);
    }
  }
}

// 5. СВЯТИЛИЩЕ ФОКУСА (-0.75, 2.55) — открытое каменное капище с расколотым/целым обелиском
function drawShrine(ctx, iso, u, lv, rng) {
  const cx = -0.75, cy = 2.55;
  drawIsoShadow(ctx, iso, u, cx, cy, 1.28, 1.18);

  // Каменная круглая платформа со швами плит
  const c0 = iso(cx, cy, 0.06);
  ctx.fillStyle = "#1d2133";
  ctx.strokeStyle = INK; ctx.lineWidth = 1.65;
  ctx.beginPath(); ctx.ellipse(c0.x, c0.y + 3, u * 1.08, u * 0.52, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.fillStyle = lv === 0 ? "#282c3e" : "#2f3752";
  ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * 1.04, u * 0.49, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Радиальные стыки плит на платформе
  ctx.strokeStyle = "rgba(8, 6, 14, 0.55)"; ctx.lineWidth = 0.85;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    ctx.beginPath();
    ctx.moveTo(c0.x + Math.cos(a) * u * 0.30, c0.y + Math.sin(a) * u * 0.14);
    ctx.lineTo(c0.x + Math.cos(a) * u * 1.02, c0.y + Math.sin(a) * u * 0.48);
    ctx.stroke();
  }

  if (lv >= 1) {
    ctx.strokeStyle = lv >= 4 ? "#bae6fd" : "#38bdf8";
    ctx.lineWidth = lv >= 3 ? 1.8 : 1.3;
    ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * (0.62 + lv * 0.08), u * (0.29 + lv * 0.036), 0, 0, Math.PI * 2); ctx.stroke();
  }

  // Малые рунные столпы (Ур. 2: 2 шт, Ур. 3–4: 4 шт)
  const pillars = lv === 2 ? [[-0.68, 0.0], [0.68, 0.0]]
    : lv >= 3 ? [[-0.68, -0.30], [0.68, -0.30], [-0.58, 0.45], [0.58, 0.45]] : [];
  pillars.forEach(([ox, oy]) => {
    isoStoneBox(ctx, iso, cx + ox - 0.11, cy + oy - 0.11, 0.08, cx + ox + 0.11, cy + oy + 0.11, 0.70, PAL_SHRINE, 3, 1, rng, 0.05);
  });

  if (lv === 0) {
    // РАСКОЛОТЫЙ СУЖАЮЩИЙСЯ ОБЕЛИСК (не куб!) + упавшая пирамидальная вершина рядом + лужа!
    const bL = iso(cx - 0.28, cy + 0.28, 0.08), bF = iso(cx + 0.28, cy + 0.28, 0.08), bR = iso(cx + 0.28, cy - 0.28, 0.08);
    const tL = iso(cx - 0.20, cy + 0.20, 0.84), tF = iso(cx + 0.20, cy + 0.20, 0.64), tR = iso(cx + 0.20, cy - 0.20, 0.78);
    const tB = iso(cx - 0.20, cy - 0.20, 0.72);
    isoStoneFace(ctx, tL, tF, bF, bL, 3, 2, "#394059", "#4b5575", "#222738", rng, 0.28);
    isoStoneFace(ctx, tF, tR, bR, bF, 3, 2, "#282e42", "#363e59", "#181c29", rng, 0.24);
    polyPts(ctx, [tB, tR, tF, tL], "#525c7d", INK, 1.25);

    // Упавший обломок вершины обелиска слева на плитах
    const cap = iso(cx - 0.52, cy + 0.26, 0.10);
    polyPts(ctx, [
      { x: cap.x - 10, y: cap.y + 4 }, { x: cap.x - 2, y: cap.y - 6 },
      { x: cap.x + 9, y: cap.y - 1 }, { x: cap.x + 2, y: cap.y + 7 }
    ], "#434c69", INK, 1.2);
    // Тонкая тлеющая голубая трещина на разломе
    ctx.strokeStyle = "rgba(56, 189, 248, 0.62)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(tL.x + 2, tL.y + 2); ctx.lineTo(tF.x - 2, tF.y - 1); ctx.stroke();
    return;
  }

  // Ур. 1–4: Целый или вознесённый обелиск с каменной фактурой и рунами
  const obH = lv === 1 ? 1.40 : lv === 2 ? 1.60 : lv === 3 ? 1.76 : 1.42;
  isoStoneBox(ctx, iso, cx - 0.25, cy - 0.25, 0.08, cx + 0.25, cy + 0.25, obH, PAL_SHRINE, 5, 2, rng, 0.05);
  if (lv <= 3) {
    const pk = iso(cx, cy, obH + 0.36);
    const a = iso(cx - 0.25, cy + 0.25, obH), b = iso(cx + 0.25, cy + 0.25, obH), c = iso(cx + 0.25, cy - 0.25, obH);
    polyPts(ctx, [a, b, pk], "#404d73", INK, 1.2);
    polyPts(ctx, [b, c, pk], "#5a6b9e", INK, 1.2);
  }
  const r0 = iso(cx, cy + 0.27, 0.48), r1 = iso(cx, cy + 0.27, obH - 0.18);
  ctx.strokeStyle = lv >= 4 ? "#e0f2fe" : "#38bdf8"; ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.moveTo(r0.x, r0.y); ctx.lineTo(r1.x, r1.y); ctx.stroke();

  if (lv >= 2) {
    isoStoneBox(ctx, iso, cx - 0.32, cy + 0.38, 0.08, cx + 0.32, cy + 0.68, 0.38, PAL_SHRINE, 2, 3, rng, 0.04);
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

  // 1. НОЧНОЕ НЕБО + ЗВЁЗДЫ + ОБЛАКА + ЛУНА + ДВУХСЛОЙНЫЕ ГОРЫ
  const skyG = ctx.createLinearGradient(0, 0, 0, h);
  skyG.addColorStop(0, "#050710");
  skyG.addColorStop(0.36, totalLvl === 0 ? "#0d1220" : "#11172c");
  skyG.addColorStop(1, "#14141f");
  ctx.fillStyle = skyG;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 58; i++) {
    ctx.fillStyle = `rgba(220,234,255,${(0.18 + rng() * 0.54).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(rng() * w, rng() * h * 0.38, 0.55 + rng() * 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ночные облака
  ctx.fillStyle = "rgba(32, 40, 64, 0.24)";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(w * (0.15 + i * 0.24), h * (0.17 + (i % 2) * 0.06), w * 0.16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Лунный серп (слева сверху, под плашкой ресурсов)
  const mx = w * 0.14, my = Math.max(52, h * 0.22);
  const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 46);
  mg.addColorStop(0, "rgba(210,228,255,0.24)");
  mg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(mx, my, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e0eaf7";
  ctx.beginPath(); ctx.arc(mx, my, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#0a0f1e";
  ctx.beginPath(); ctx.arc(mx - 4.5, my - 1.5, 11, 0, Math.PI * 2); ctx.fill();

  // Дальняя и ближняя гряды гор (перекрывают линию горизонта без резких углов)
  ctx.fillStyle = "#0e1220";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.36); ctx.lineTo(w * 0.16, h * 0.24); ctx.lineTo(w * 0.32, h * 0.31);
  ctx.lineTo(w * 0.52, h * 0.19); ctx.lineTo(w * 0.72, h * 0.29); ctx.lineTo(w * 0.89, h * 0.23);
  ctx.lineTo(w, h * 0.34); ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#090c16";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.42); ctx.lineTo(w * 0.12, h * 0.32); ctx.lineTo(w * 0.28, h * 0.39);
  ctx.lineTo(w * 0.48, h * 0.26); ctx.lineTo(w * 0.66, h * 0.36); ctx.lineTo(w * 0.85, h * 0.30);
  ctx.lineTo(w, h * 0.41); ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // 2. ПОЛНОЭКРАННЫЙ ОРГАНИЧНЫЙ ЛАНДШАФТ ПЛАТО (никакого плоского ромба и пустых чёрных углов!)
  const pBack = iso(-4.4, -4.4, 0);
  const horizonY = Math.max(h * 0.33, pBack.y - 6);
  const landG = ctx.createRadialGradient(cx, cy, u * 0.6, cx, cy, Math.max(w, h) * 0.74);
  landG.addColorStop(0, totalLvl >= 6 ? "#302a3d" : "#252332");
  landG.addColorStop(0.55, "#1a1926");
  landG.addColorStop(1, "#0d0d16");
  ctx.fillStyle = landG;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, horizonY + h * 0.15);
  ctx.quadraticCurveTo(w * 0.24, horizonY + h * 0.04, cx, horizonY);
  ctx.quadraticCurveTo(w * 0.76, horizonY + h * 0.04, w, horizonY + h * 0.15);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Рельефные пятна мха, сланца, тёплой вытоптанной земли и гравюрная штриховка
  for (let i = 0; i < 42; i++) {
    const gx = (rng() - 0.5) * 9.8;
    const gy = (rng() - 0.5) * 8.6;
    const p = iso(gx, gy, 0);
    if (p.y < horizonY + 12) continue;
    ctx.fillStyle = i % 3 === 0 ? "rgba(38, 66, 42, 0.26)" : i % 3 === 1 ? "rgba(62, 56, 78, 0.25)" : "rgba(44, 34, 36, 0.24)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, u * (0.38 + rng() * 0.62), u * (0.16 + rng() * 0.26), (rng() - 0.5) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(8, 6, 14, 0.38)";
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 64; i++) {
    const gx = (rng() - 0.5) * 9.6;
    const gy = (rng() - 0.5) * 8.4;
    const p = iso(gx, gy, 0);
    if (p.y < horizonY + 14) continue;
    const len = 5 + rng() * 10;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + len, p.y + len * 0.40); ctx.stroke();
  }
  // Пучки ночной травы по краям
  ctx.strokeStyle = "rgba(52, 82, 48, 0.62)";
  ctx.lineWidth = 1.0;
  for (let i = 0; i < 34; i++) {
    const gx = (rng() - 0.5) * 9.2;
    const gy = (rng() - 0.5) * 8.0;
    if (Math.hypot(gx, gy) < 2.2) continue;
    const p = iso(gx, gy, 0);
    if (p.y < horizonY + 18) continue;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 2.5, p.y - 4.5);
    ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 1.8, p.y - 5.2);
    ctx.stroke();
  }

  // 3. СИММЕТРИЧНЫЙ V-ПЕРИМЕТР УКРЕПЛЕНИЙ + БОГАТАЯ ЛЕСНАЯ/СКАЛЬНАЯ РАМКА ПО ФЛАНГАМ
  const backPines = [
    [-4.8, -3.2, 0.95], [-4.5, -1.8, 0.88], [-4.9, -0.3, 1.02], [-5.2, 1.4, 0.96],
    [-3.1, -4.5, 0.88], [-1.3, -4.6, 0.86], [2.2, -4.3, 0.92],  [3.4, -3.5, 1.00],
    [4.4, -2.2, 0.94],  [4.8, -0.8, 0.98],  [4.7, 1.2, 0.90]
  ];
  backPines.forEach(([gx, gy, sc]) => {
    const p = iso(gx, gy, 0);
    drawPineTree(ctx, p.x, p.y, sc * (u / 28), "#1c2e27", "#121f1c", rng);
  });

  drawPerimeterWalls(ctx, iso, u, totalLvl, rng);

  // Скальные выступы и мшистые валуны по всему периметру
  [[-4.4, 1.8, 0.34], [-3.7, 2.9, 0.28], [-2.5, 3.6, 0.30], [3.8, -1.7, 0.32], [3.9, 1.6, 0.30], [2.6, 2.9, 0.26]].forEach(([gx, gy, r]) => {
    const p = iso(gx, gy, 0);
    drawRock(ctx, p.x, p.y, u * r, u * r * 0.58, "#4c475e", "#1e1b29", true);
  });
  // Корявое дерево слева от Святилища (атмосферный ориентир уже с Ур. 0!)
  const gt = iso(-2.55, 2.55, 0);
  drawGnarledTree(ctx, gt.x, gt.y, u / 28);

  // 4. ОРГАНИЧНЫЕ КАМЕННЫЕ ТРОПЫ ОТ КОСТРА КО ВСЕМ 5 ЗДАНИЯМ И НА ЮЖНУЮ ДОРОГУ
  const paved = totalLvl >= 3;
  drawOrganicPath(ctx, iso, u, 0, 0, -1.6, -1.5, 6, rng, paved);
  drawOrganicPath(ctx, iso, u, 0, 0, -2.1,  0.4, 6, rng, paved);
  drawOrganicPath(ctx, iso, u, 0, 0,  0.5, -1.9, 6, rng, paved);
  drawOrganicPath(ctx, iso, u, 0, 0, -0.5,  1.8, 6, rng, paved);
  drawOrganicPath(ctx, iso, u, 0, 0,  1.8,  0.0, 6, rng, paved);
  drawOrganicPath(ctx, iso, u, 0, 0,  2.2,  2.6, 8, rng, paved);

  // 5. ЦЕНТРАЛЬНАЯ ПЛОЩАДЬ КОСТРА
  const c0 = iso(0, 0, 0.02);
  if (totalLvl >= 6) {
    ctx.fillStyle = "#312c3f";
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * 1.12, u * 0.51, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (totalLvl >= 16) {
    ctx.strokeStyle = "rgba(245, 197, 86, 0.54)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(c0.x, c0.y, u * 0.84, u * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Кольцо камней кострища + скрещённые поленья
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = iso(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.03);
    ctx.fillStyle = totalLvl === 0 ? "#2e2b36" : "#5e566e";
    ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, u * 0.12, u * 0.065, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // Брёвна-скамьи у костра (1+)
  if (totalLvl >= 1) {
    isoBox(ctx, iso, -0.84, 0.50, 0, -0.22, 0.70, 0.16, "#6e4427", "#3b2314", "#52321c", 1.05);
    isoBox(ctx, iso,  0.48, -0.78, 0,  0.68, -0.18, 0.16, "#6e4427", "#3b2314", "#52321c", 1.05);
  }
  // Тренога с котлом (9+)
  if (totalLvl >= 9) {
    const top = iso(0, 0, 0.64);
    [[-0.28, -0.22], [0.28, -0.22], [0, 0.32]].forEach(([ox, oy]) => {
      const f = iso(ox, oy, 0.04);
      ctx.strokeStyle = "#2b303e"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    });
    const pot = iso(0, 0, 0.30);
    ctx.fillStyle = "#1e2430"; ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(pot.x, pot.y, u * 0.14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // 6. АТМОСФЕРНЫЙ ДЕКОР ПО ВСЕМУ ПЕРИМЕТРУ (часть уже с Ур. 1, остальное добавляется по прокачке!)
  // Ящики и дрова у Таверны / Кузницы
  if (b.tavern >= 1) {
    isoBox(ctx, iso, -0.86, -1.62, 0, -0.52, -1.30, 0.28, "#754a2b", "#452a17", "#5c3920", 1.0);
  }
  if (b.forge >= 1 || totalLvl >= 2) {
    isoBox(ctx, iso, -2.55, 1.55, 0, -2.08, 1.86, 0.25, "#613d22", "#362011", "#4a2e19", 1.0);
  }
  // Дорожный указатель у южной дороги (уже с 1+, задаёт направление в спуск)
  if (totalLvl >= 1) {
    const s0 = iso(1.55, 1.58, 0), s1 = iso(1.55, 1.58, 0.58);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(s0.x, s0.y); ctx.lineTo(s1.x, s1.y); ctx.stroke();
    ctx.strokeStyle = "#664026"; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.fillStyle = "#855736"; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.fillRect(s1.x - 1, s1.y + 1, 11, 4.2); ctx.strokeRect(s1.x - 1, s1.y + 1, 11, 4.2);
  }
  // Фонарные столбы вдоль троп (3+)
  if (totalLvl >= 3) {
    [[-1.15, -0.95], [1.05, -1.05], [-0.95, 1.15], [1.22, 0.92]].forEach(([gx, gy]) => {
      const p0 = iso(gx, gy, 0), p1 = iso(gx, gy, 0.54);
      ctx.strokeStyle = "#2b303e"; ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      ctx.fillStyle = "#fde047"; ctx.fillRect(p1.x - 2, p1.y - 2, 4, 4);
    });
  }
  // Торговая повозка (6+)
  if (totalLvl >= 6) {
    isoBox(ctx, iso, -1.78, 1.08, 0.14, -1.12, 1.52, 0.44, "#7a4d2c", "#472b17", "#5e3a20", 1.0);
    const r0 = iso(-1.80, 1.30, 0.74), r1 = iso(-1.10, 1.30, 0.74);
    const c = iso(-1.10, 1.54, 0.44), dd = iso(-1.80, 1.54, 0.44), b2 = iso(-1.10, 1.06, 0.44);
    polyPts(ctx, [dd, c, r1, r0], "#c7b99e", INK, 1.1);
    polyPts(ctx, [b2, c, r1], "#998c74", INK, 1.1);
  }
  // Мишень у Ротонды (5+)
  if (b.guild >= 1 || totalLvl >= 5) {
    const tp = iso(2.05, -2.15, 0.26);
    ctx.fillStyle = "#e8dcc4"; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.arc(tp.x, tp.y, u * 0.16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#b91c1c";
    ctx.beginPath(); ctx.arc(tp.x, tp.y, u * 0.08, 0, Math.PI * 2); ctx.fill();
  }

  // 7. ВСЕ 5 ТЕКСТУРИРОВАННЫХ ПОСТРОЕК В ПРАВИЛЬНОМ Z-ПОРЯДКЕ (сзади вперёд)
  drawTavern(ctx, iso, u, b.tavern, rng);
  drawForge(ctx, iso, u, b.forge, rng);
  drawRotunda(ctx, iso, u, b.guild, rng);
  drawShrine(ctx, iso, u, b.shrine, rng);
  drawWatchtower(ctx, iso, u, b.tower, rng);

  // 8. ЮЖНЫЕ КАМЕННЫЕ ВОРОТА ПО ОБЕ СТОРОНЫ ДОРОГИ В СПУСК (16+)
  if (totalLvl >= 16) {
    isoStoneBox(ctx, iso, 0.90, 2.22, 0, 1.32, 2.64, 0.90, PAL_STONE, 3, 2, rng, 0.05);
    isoStoneBox(ctx, iso, 2.12, 1.30, 0, 2.54, 1.72, 0.90, PAL_STONE, 3, 2, rng, 0.05);
  }

  // Передние хвойные лапы по нижним углам (рамка диорамы!)
  const fgPines = [[-4.1, 3.8, 0.85], [4.2, 2.8, 0.88]];
  fgPines.forEach(([gx, gy, sc]) => {
    const p = iso(gx, gy, 0);
    drawPineTree(ctx, p.x, p.y, sc * (u / 28), "#15231e", "#0e1714", rng);
  });

  // 9. МЯГКАЯ ВИНЬЕТКА ПО КРАЯМ (запечена в статике!)
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.55, Math.min(w, h) * 0.34, w * 0.5, h * 0.54, Math.max(w, h) * 0.72);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(4,3,9,0.58)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  return off;
}

// =========================================================================
// ЖИВОЙ СЛОЙ КАРТЫ ЗАСТАВЫ (огонь, свечения, магия, ТОЛЬКО маячок ▲ доступного апгрейда!)
// =========================================================================
export function drawIsoHubLive(ctx, w, h, t, buildings = {}, canUpgrade = {}) {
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

  // 2. Живые силуэты путников у костра (9+)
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
    const tp = iso(-1.42, -2.42, b.tavern >= 2 ? 2.48 : 1.78);
    for (let i = 0; i < 3; i++) {
      const cyc = (t * 0.24 + i / 3) % 1;
      const sx = tp.x + cyc * 14 + Math.sin(t * 1.4 + i) * 2.5;
      const sy = tp.y - cyc * 24;
      const sz = 10 + cyc * 14;
      ctx.save();
      ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.24;
      ctx.drawImage(glow.smoke, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
      ctx.restore();
    }
  }
  if (b.forge >= 1) {
    const ch = iso(-3.58, -0.04, b.forge >= 4 ? 2.22 : b.forge >= 3 ? 1.98 : 1.64);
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

  // 4. Пламя бастионов (16+) и Сторожевой Башни (3+)
  if (totalLvl >= 16) {
    const bH = 1.32;
    [[-3.85, -3.85], [-3.85, 1.45], [1.45, -3.85]].forEach(([bx, by], idx) => {
      const bp = iso(bx, by, bH);
      drawTinyFlame(bp.x, bp.y, 0.72 * (u / 28), idx * 1.7);
    });
  }
  if (b.tower >= 3) {
    const th = b.tower >= 4 ? 2.56 : 2.34;
    const lp = iso(2.22, -0.58, th);
    drawTinyFlame(lp.x, lp.y, 0.76 * (u / 28), 2.1);
    if (b.tower >= 4) {
      const rp = iso(3.28, 0.46, th);
      drawTinyFlame(rp.x, rp.y, 0.76 * (u / 28), 3.4);
    }
  }

  // 5. Магия Святилища Фокуса (Ур. 3–4)
  if (b.shrine >= 3) {
    const sp = iso(-0.75, 2.55, b.shrine >= 4 ? 1.90 : 1.58);
    ctx.save();
    ctx.translate(sp.x, sp.y + Math.sin(t * 2.6) * 2.2);
    ctx.strokeStyle = "rgba(186, 230, 253, 0.80)";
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
    ctx.globalAlpha = 0.50 * flk;
    const rad = u * 2.7;
    ctx.drawImage(glow.fire, fp.x - rad * 0.5, fp.y - rad * 0.46, rad, rad * 0.76);
  }
  if (b.tavern >= 1) {
    // Тёплый свет от окон Таверны на землю
    const tw = iso(-2.05, -1.25, 0.35);
    ctx.globalAlpha = 0.34 * flk;
    ctx.drawImage(glow.amber, tw.x - u * 1.1, tw.y - u * 0.7, u * 2.2, u * 1.4);
  }
  if (totalLvl >= 3) {
    ctx.globalAlpha = 0.28 * flk;
    [[-1.15, -0.95], [1.05, -1.05], [-0.95, 1.15], [1.22, 0.92]].forEach(([gx, gy]) => {
      const p = iso(gx, gy, 0.54);
      ctx.drawImage(glow.amber, p.x - 16, p.y - 16, 32, 32);
    });
  }
  if (b.forge >= 1) {
    const fg = iso(-3.30, 0.45, 0.38);
    ctx.globalAlpha = 0.46 * flk;
    ctx.drawImage(glow.fire, fg.x - 28, fg.y - 24, 56, 48);
  }
  if (b.shrine >= 1) {
    const sg = iso(-0.75, 2.55, b.shrine >= 4 ? 1.68 : 1.08);
    ctx.globalAlpha = (b.shrine >= 4 ? 0.54 : 0.36) * (0.9 + Math.sin(t * 2.8) * 0.1);
    ctx.drawImage(glow.cyan, sg.x - 32, sg.y - 32, 64, 64);
  }
  if (b.guild >= 4) {
    const gg = iso(0.75, -2.85, 2.12);
    ctx.globalAlpha = 0.46 * (0.9 + Math.sin(t * 2.4) * 0.1);
    ctx.drawImage(glow.gold, gg.x - 24, gg.y - 24, 48, 48);
  }
  ctx.restore();

  // 7. Светлячки (16+) или косой дождь на руинах (0)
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

  // 8. МИНИМАЛЬНЫЙ МАЯЧОК ГОТОВНОСТИ АПГРЕЙДА (▲) — ТОЛЬКО над зданиями, на которые хватает ресурсов!
  // Никаких текстовых плашек и загромождения!
  for (let i = 0; i < HUB_SPOTS.length; i++) {
    const spot = HUB_SPOTS[i];
    if (!canUpgrade || !canUpgrade[spot.id]) continue;
    const lv = b[spot.id] || 0;
    const pt = iso(spot.gx, spot.gy, spot.beaconZ(lv));
    const bx = Math.max(16, Math.min(w - 16, pt.x));
    const by = Math.max(46, pt.y) + Math.sin(t * 3.4 + i * 1.2) * 2.4;
    const pulse = 0.86 + Math.sin(t * 4.2 + i) * 0.14;

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.55 * pulse;
    ctx.drawImage(glow.gold, bx - 16, by - 16, 32, 32);
    ctx.restore();

    ctx.save();
    ctx.translate(bx, by);
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(22, 16, 10, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "#f5c556";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Чёткая золотая стрелка вверх ▲
    ctx.beginPath();
    ctx.moveTo(0, -4.0);
    ctx.lineTo(4.0, 2.8);
    ctx.lineTo(-4.0, 2.8);
    ctx.closePath();
    ctx.fillStyle = "#fef08a";
    ctx.fill();
    ctx.restore();
  }
}

// =========================================================================
// ХИТ-ТЕСТ КЛИКА ПО ЛЮБОМУ ИЗ 5 ЗДАНИЙ НА КАРТЕ ЗАСТАВЫ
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

  const frontOrder = ["tower", "shrine", "guild", "forge", "tavern"];
  for (let i = 0; i < frontOrder.length; i++) {
    const spot = HUB_SPOTS.find((s) => s.id === frontOrder[i]);
    const lv = b[spot.id] || 0;
    const centerZ = lv >= 2 ? 0.95 : 0.50;
    const pt = iso(spot.gx, spot.gy, centerZ);
    const rx = Math.max(30, u * spot.rx);
    const ry = Math.max(26, u * spot.ry * 0.85);
    const dx = (lx - pt.x) / rx;
    const dy = (ly - pt.y) / ry;
    if (dx * dx + dy * dy <= 1.0) return spot.id;
  }

  return null;
}
