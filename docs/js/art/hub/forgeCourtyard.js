import {
  INK, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, inkShape, drawInkHatch
} from "../artKit.js?v=14";

export const SCENE_W = 600;
export const SCENE_H = 760;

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

function makeGlowSprite(r, g, b) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.92)`);
  grad.addColorStop(0.32, `rgba(${r},${g},${b},0.42)`);
  grad.addColorStop(0.7, `rgba(${r},${g},${b},0.10)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

// Скошенный 8-угольный тёсаный камень со штриховкой, трещинами и мхом
function drawStone(ctx, x, y, w, h, rng, cTop, cBot, mossChance = 0.14, rimTop = false) {
  const cut = Math.min(3.8, w * 0.14, h * 0.22);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();

  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, cTop);
  g.addColorStop(1, cBot);
  ctx.fillStyle = g;
  ctx.fill();

  // Внутренняя нижне-правая тень скола
  ctx.fillStyle = "rgba(8,6,12,0.34)";
  ctx.beginPath();
  ctx.moveTo(x + w - 3.2, y + cut);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x + cut, y + h - 2.8);
  ctx.lineTo(x + w - 3.2, y + h - 2.8);
  ctx.closePath();
  ctx.fill();

  if (rimTop || rng() < 0.36) {
    ctx.strokeStyle = rimTop ? "rgba(186,214,255,0.28)" : "rgba(255,212,164,0.14)";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x + cut + 1, y + 1.2);
    ctx.lineTo(x + w - cut - 1, y + 1.2);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(8,6,12,0.5)";
  ctx.lineWidth = 0.85;
  if (rng() < 0.52) {
    const sx = x + w * (0.2 + rng() * 0.45);
    const sy = y + h * (0.25 + rng() * 0.38);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + w * 0.16, sy + h * 0.22);
    ctx.stroke();
  }
  if (rng() < 0.22) {
    const cx = x + w * (0.25 + rng() * 0.5);
    ctx.beginPath();
    ctx.moveTo(cx, y + 1);
    ctx.lineTo(cx + (rng() - 0.5) * 4.5, y + h * 0.55);
    ctx.lineTo(cx + (rng() - 0.5) * 6, y + h - 2);
    ctx.stroke();
  }

  if (rng() < mossChance) {
    ctx.fillStyle = "#2b4a26";
    ctx.beginPath();
    ctx.ellipse(x + w * (0.25 + rng() * 0.5), y + h * 0.88, 3.2 + rng() * 2.4, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

function fillClippedStone(ctx, pathFn, x0, y0, x1, y1, stepX, stepY, rng, cTop, cBot, mossChance = 0.12) {
  ctx.save();
  ctx.beginPath();
  pathFn(ctx);
  ctx.closePath();
  ctx.fillStyle = "#0a0810";
  ctx.fill();
  ctx.clip();
  let row = 0;
  for (let y = y0 - 2; y < y1 + stepY; y += stepY) {
    const shift = (row % 2) * (stepX * 0.48);
    for (let x = x0 - shift - 2; x < x1 + stepX; x += stepX) {
      drawStone(ctx, x, y, stepX, stepY, rng, cTop, cBot, mossChance);
    }
    row++;
  }
  ctx.restore();

  ctx.beginPath();
  pathFn(ctx);
  ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke();
}

function drawWoodPlank(ctx, x, y, w, h, c1, c2, rng, vertical = false) {
  const g = vertical
    ? ctx.createLinearGradient(x, y, x + w, y)
    : ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = "rgba(8,5,10,0.42)";
  ctx.lineWidth = 0.9;
  const lines = vertical ? Math.max(2, Math.floor(w / 5)) : Math.max(2, Math.floor(h / 5));
  for (let i = 1; i < lines; i++) {
    ctx.beginPath();
    if (vertical) {
      const lx = x + (w * i) / lines;
      ctx.moveTo(lx, y + 1); ctx.lineTo(lx, y + h - 1);
    } else {
      const ly = y + (h * i) / lines;
      ctx.moveTo(x + 1, ly); ctx.lineTo(x + w - 1, ly);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.strokeRect(x, y, w, h);
}

// Крыша из деревянных/сланцевых гонтов (Ур. 0–3) или клёпаных стальных листов (Ур. 4)
function drawRoofSlope(ctx, pathFn, x0, y0, x1, y1, lvl, rng, brokenCenter = false) {
  ctx.save();
  ctx.beginPath();
  pathFn(ctx);
  ctx.closePath();
  ctx.fillStyle = lvl >= 4 ? "#161d29" : "#16141f";
  ctx.fill();
  ctx.clip();

  if (lvl >= 4) {
    // Клёпаные стальные листы «Горна Богов»
    const rows = 5;
    const rh = (y1 - y0) / rows;
    const cols = Math.max(5, Math.floor((x1 - x0) / 34));
    const cw = (x1 - x0) / cols;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = x0 + c * cw + (r % 2 ? cw * 0.35 : 0) - cw * 0.2;
        const py = y0 + r * rh;
        const pg = ctx.createLinearGradient(px, py, px, py + rh);
        pg.addColorStop(0, r < 2 ? "#475569" : "#334155");
        pg.addColorStop(1, "#1e293b");
        ctx.fillStyle = pg;
        ctx.fillRect(px, py, cw, rh);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(px, py, cw, rh);
        // Бронзовые заклёпки по углам листа
        ctx.fillStyle = "#d99b38";
        ctx.beginPath();
        ctx.arc(px + 4, py + 4, 1.3, 0, Math.PI * 2);
        ctx.arc(px + cw - 4, py + 4, 1.3, 0, Math.PI * 2);
        ctx.arc(px + 4, py + rh - 4, 1.3, 0, Math.PI * 2);
        ctx.arc(px + cw - 4, py + rh - 4, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    const rows = 7;
    const rh = (y1 - y0) / rows;
    const cols = Math.max(7, Math.floor((x1 - x0) / 18));
    const cw = (x1 - x0) / cols;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (brokenCenter && r <= 3 && c >= Math.floor(cols * 0.34) && c <= Math.floor(cols * 0.66)) {
          continue;
        }
        const sx = x0 + c * cw + (r % 2 ? cw * 0.4 : 0) - cw * 0.2;
        const sy = y0 + r * rh;
        const v = rng();
        const fill = lvl === 0
          ? (v < 0.5 ? "#333947" : "#272c38")
          : lvl >= 2
            ? (v < 0.35 ? "#57483d" : v < 0.7 ? "#414959" : "#333845")
            : (v < 0.45 ? "#4a4338" : "#383e4d");
        ctx.fillStyle = fill;
        ctx.fillRect(sx, sy, cw + 1, rh + 1.5);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(sx, sy, cw + 1, rh + 1.5);
      }
    }
  }
  ctx.restore();

  ctx.beginPath();
  pathFn(ctx);
  ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.stroke();
}

function drawLitWindow(ctx, x, y, w, h, lit, lvl) {
  ctx.save();
  ctx.fillStyle = "#16131f";
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);

  if (lit) {
    const wg = ctx.createRadialGradient(x + w * 0.5, y + h * 0.5, 2, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.8);
    wg.addColorStop(0, "#fff8d6");
    wg.addColorStop(0.5, "#fb923c");
    wg.addColorStop(1, "#9a3412");
    ctx.fillStyle = wg;
  } else {
    ctx.fillStyle = "#0b0e18";
  }
  ctx.fillRect(x, y, w, h);

  // Решётка-переплёт
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y); ctx.lineTo(x + w * 0.5, y + h);
  ctx.moveTo(x, y + h * 0.5); ctx.lineTo(x + w, y + h * 0.5);
  ctx.stroke();
  ctx.strokeRect(x, y, w, h);

  if (lvl >= 4) {
    ctx.strokeStyle = "#d99b38";
    ctx.lineWidth = 1.3;
    ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
  }
  ctx.restore();
}

function drawBarrel(ctx, x, y, r, h, waterTop = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(6,5,10,0.65)";
  ctx.beginPath();
  ctx.ellipse(2, h * 0.48, r * 1.22, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-r * 0.86, -h * 0.5);
  ctx.quadraticCurveTo(-r * 1.12, 0, -r * 0.86, h * 0.5);
  ctx.lineTo(r * 0.86, h * 0.5);
  ctx.quadraticCurveTo(r * 1.12, 0, r * 0.86, -h * 0.5);
  ctx.closePath();
  const bg = ctx.createLinearGradient(-r, 0, r, 0);
  bg.addColorStop(0, "#6e4427");
  bg.addColorStop(0.5, "#4a2d19");
  bg.addColorStop(1, "#21120a");
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.strokeStyle = "#4b5563";
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-r * 0.96, -h * 0.22); ctx.quadraticCurveTo(0, -h * 0.14, r * 0.96, -h * 0.22);
  ctx.moveTo(-r * 0.96, h * 0.24); ctx.quadraticCurveTo(0, h * 0.32, r * 0.96, h * 0.24);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, -h * 0.5, r * 0.86, 5.0, 0, 0, Math.PI * 2);
  ctx.fillStyle = waterTop ? "#2563eb" : "#54341e";
  ctx.fill();
  if (waterTop) {
    ctx.fillStyle = "rgba(186,230,253,0.45)";
    ctx.beginPath();
    ctx.ellipse(-2, -h * 0.5, r * 0.52, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-r * 0.86, -h * 0.5);
  ctx.quadraticCurveTo(-r * 1.12, 0, -r * 0.86, h * 0.5);
  ctx.lineTo(r * 0.86, h * 0.5);
  ctx.quadraticCurveTo(r * 1.12, 0, r * 0.86, -h * 0.5);
  ctx.stroke();
  ctx.restore();
}

function drawGear(ctx, cx, cy, rOuter, rInner, teeth, rot, col1, col2) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.35) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.85) / teeth) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
    else ctx.lineTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
    ctx.lineTo(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter);
    ctx.lineTo(Math.cos(a2) * rOuter, Math.sin(a2) * rOuter);
    ctx.lineTo(Math.cos(a3) * rInner, Math.sin(a3) * rInner);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(-rOuter, -rOuter, rOuter, rOuter);
  g.addColorStop(0, col1);
  g.addColorStop(1, col2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.stroke();

  // Внутреннее отверстие и спицы
  ctx.beginPath();
  ctx.arc(0, 0, rInner * 0.58, 0, Math.PI * 2);
  ctx.fillStyle = "#0e0c14";
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = col1;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * -rInner * 0.56, Math.sin(a) * -rInner * 0.56);
    ctx.lineTo(Math.cos(a) * rInner * 0.56, Math.sin(a) * rInner * 0.56);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, rInner * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = "#fde68a";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

// Рисует кристаллы материалов на постаментах справа внизу (Тир 1 -> Тир 2 -> Тир 3)
function drawOrePedestals(ctx, lvl, rng) {
  if (lvl < 1) return;

  // Скамья со слитками
  drawWoodPlank(ctx, 370, 650, 56, 12, "#5c3920", "#29160b", rng);
  drawWoodPlank(ctx, 376, 662, 8, 18, "#472b18", "#1d0f08", rng, true);
  drawWoodPlank(ctx, 412, 662, 8, 18, "#472b18", "#1d0f08", rng, true);
  // 3 металлических слитка
  for (let i = 0; i < 3; i++) {
    const ix = 376 + i * 16;
    ctx.fillStyle = lvl >= 4 ? "#cbd5e1" : "#94a3b8";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ix, 650); ctx.lineTo(ix + 3, 643); ctx.lineTo(ix + 11, 643); ctx.lineTo(ix + 14, 650);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // Набор камней-кристаллов по уровню Кузницы
  const presets =
    lvl === 1 ? [["#94a3b8", "#e2e8f0"]] :
    lvl === 2 ? [["#94a3b8", "#e2e8f0"], ["#f59e0b", "#fef08a"]] :
    lvl === 3 ? [["#6366f1", "#c7d2fe"], ["#ef4444", "#fca5a5"], ["#38bdf8", "#cffafe"]] :
                [["#f97316", "#fef08a"], ["#e11d48", "#fda4af"], ["#38bdf8", "#ffffff"]];

  presets.forEach(([cMid, cHi], i) => {
    const px = 452 + i * 44;
    const py = 656 - i * 16;
    // Каменный постамент
    drawStone(ctx, px - 14, py, 28, 34, rng, "#4a4457", "#201c2a", 0.05, true);
    // Гранёный кристалл сверху
    ctx.beginPath();
    ctx.moveTo(px, py - 24);
    ctx.lineTo(px + 10, py - 8);
    ctx.lineTo(px + 6, py);
    ctx.lineTo(px - 6, py);
    ctx.lineTo(px - 10, py - 8);
    ctx.closePath();
    const cg = ctx.createLinearGradient(px - 10, py - 24, px + 10, py);
    cg.addColorStop(0, cHi);
    cg.addColorStop(0.55, cMid);
    cg.addColorStop(1, "#1e1b2e");
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  });
}

// =========================================================================
// СТАТИЧНАЯ СЦЕНА КУЗНИЦЫ (Ур. 0–4) — 100% запекается в 2x оффскрин-холст
// =========================================================================
function drawStaticForge(ctx, lvl) {
  const rng = mulberry32(5519 + lvl * 197);

  // 1. НОЧНОЕ НЕБО + ВУЛКАНИЧЕСКОЕ ЗАРЕВО (на Ур. 3–4) + ЛУНА
  const skyG = ctx.createLinearGradient(0, 0, 0, 560);
  if (lvl === 0) {
    skyG.addColorStop(0, "#05070e");
    skyG.addColorStop(0.6, "#0d1220");
    skyG.addColorStop(1, "#181d2b");
  } else if (lvl <= 2) {
    skyG.addColorStop(0, "#070812");
    skyG.addColorStop(0.58, "#131729");
    skyG.addColorStop(1, "#261d24");
  } else {
    skyG.addColorStop(0, "#080712");
    skyG.addColorStop(0.55, "#1a1426");
    skyG.addColorStop(1, "#3b1b18");
  }
  ctx.fillStyle = skyG;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  // Звёзды
  for (let i = 0; i < 54; i++) {
    const sx = rng() * SCENE_W;
    const sy = rng() * 310;
    ctx.fillStyle = `rgba(226,238,255,${(0.2 + rng() * 0.5).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.6 + rng() * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Облака
  ctx.fillStyle = "rgba(32, 34, 52, 0.30)";
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(80 + i * 110, 96 + (i % 2) * 34, 86, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Лунный серп справа сверху
  const mx = 420, my = 148;
  const mGlow = ctx.createRadialGradient(mx, my, 10, mx, my, 96);
  mGlow.addColorStop(0, "rgba(210,228,255,0.20)");
  mGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = mGlow;
  ctx.beginPath(); ctx.arc(mx, my, 96, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx, my, 29, 0, Math.PI * 2); ctx.fillStyle = "#dce6f5"; ctx.fill();
  ctx.beginPath(); ctx.arc(mx - 10, my - 4, 25, 0, Math.PI * 2); ctx.fillStyle = lvl === 0 ? "#080c17" : "#0e101f"; ctx.fill();

  // Дальние силуэты скал и холмов (чистые края, без артефактов!)
  ctx.fillStyle = "#0a0b13";
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(0, 410); ctx.lineTo(84, 378); ctx.lineTo(188, 434);
  ctx.lineTo(350, 444); ctx.lineTo(486, 392); ctx.lineTo(564, 368); ctx.lineTo(600, 398);
  ctx.lineTo(600, 560);
  ctx.closePath();
  ctx.fill();

  // 2. БАЗАЛЬТОВАЯ МОСТОВАЯ ДВОРА НА ПЕРЕДНЕМ ПЛАНЕ
  const groundY = 514;
  const gBase = ctx.createLinearGradient(0, groundY, 0, SCENE_H);
  gBase.addColorStop(0, "#1d1822");
  gBase.addColorStop(0.55, "#121018");
  gBase.addColorStop(1, "#07060b");
  ctx.fillStyle = gBase;
  ctx.fillRect(0, groundY, SCENE_W, SCENE_H - groundY);

  for (let r = 0; r < 12; r++) {
    const ry = groundY + r * 20.5;
    const rh = 19.5 + r * 0.8;
    const cols = 13 - Math.floor(r * 0.35);
    const cw = (SCENE_W + 40) / cols;
    for (let c = 0; c < cols; c++) {
      const cx = -20 + c * cw + (r % 2 ? cw * 0.45 : 0);
      const nearForge = lvl >= 1 && cx > 190 && cx < 470 && r < 7;
      const cTop = nearForge ? "#4f362a" : "#302c3b";
      const cBot = nearForge ? "#261814" : "#15131e";
      drawStone(ctx, cx, ry, cw - 1.4, rh, rng, cTop, cBot, lvl === 0 ? 0.34 : 0.10, r === 0);
    }
  }

  // Лужи на Ур. 0
  if (lvl === 0) {
    [[210, 616, 48, 11], [392, 628, 44, 10]].forEach(([px, py, rx, ry]) => {
      ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(18, 28, 50, 0.85)"; ctx.fill();
      ctx.strokeStyle = "rgba(148, 178, 224, 0.25)"; ctx.lineWidth = 1.2; ctx.stroke();
    });
  }

  // Каналы расплавленного металла в мостовой (Ур. 3 — один канал, Ур. 4 — Y-канал с решётками!)
  if (lvl >= 3) {
    const drawChannel = (pts, w) => {
      ctx.save();
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeStyle = INK;
      ctx.lineWidth = w + 6;
      ctx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();

      const cg = ctx.createLinearGradient(0, 515, 0, 665);
      cg.addColorStop(0, "#fff3b0");
      cg.addColorStop(0.45, "#fb923c");
      cg.addColorStop(1, "#dc2626");
      ctx.strokeStyle = cg;
      ctx.lineWidth = w;
      ctx.stroke();
      ctx.restore();
    };

    drawChannel([[418, 514], [398, 548], [362, 578], [408, 636]], 10);
    if (lvl >= 4) {
      drawChannel([[362, 578], [312, 624]], 8);
    }
    // Чугунные решётки поверх канала
    const drawGrate = (gx, gy, gw, gh) => {
      ctx.fillStyle = "#1f2430";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(gx, gy, gw, gh);
      ctx.strokeStyle = "#374151";
      ctx.lineWidth = 2.2;
      for (let x = gx + 4; x < gx + gw; x += 6) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy + gh); ctx.stroke();
      }
    };
    drawGrate(376, 540, 32, 14);
    drawGrate(388, 616, 34, 14);
    if (lvl >= 4) drawGrate(308, 608, 28, 12);
  }

  // 3. ДЕРЕВЯННЫЙ ЗАБОР И ТЕЛЕЖНОЕ КОЛЕСО НА ЗАДНЕМ ПЛАНЕ СПРАВА (Ур. 2–4)
  if (lvl >= 2) {
    for (let fx = 280; fx < 582; fx += 18) {
      drawWoodPlank(ctx, fx, 444, 15, 76, "#452c1c", "#1e120b", rng, true);
    }
    drawWoodPlank(ctx, 276, 466, 310, 8, "#523420", "#24140b", rng);
    // Тележное колесо справа у забора
    ctx.save();
    ctx.translate(524, 488);
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#5c3920"; ctx.lineWidth = 3.6;
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); ctx.stroke();
    }
    ctx.restore();
  }

  // 4. ПРАВОЕ КРЫЛО — ДОМЕННАЯ БАШНЯ (Ур. 3–4), ГОРН И НАВЕС (Ур. 1–4)
  const forgeCX = 418;
  const forgeBaseY = 516;

  // Ступенчатая доменная башня позади горна (Ур. 3 — одна высокая башня, Ур. 4 — двойная со стяжкой!)
  if (lvl >= 3) {
    const drawTower = (tx, tw, tTop) => {
      fillClippedStone(
        ctx,
        (c) => {
          c.moveTo(tx, tTop);
          c.lineTo(tx + tw, tTop);
          c.lineTo(tx + tw + 8, 390);
          c.lineTo(tx - 8, 390);
        },
        tx - 10, tTop, tx + tw + 10, 390, 22, 16, rng,
        "#4d4659", "#211d2b", 0.04
      );
      // Железные обручи и светящиеся щели жара
      for (let by = tTop + 26; by < 365; by += 36) {
        ctx.fillStyle = lvl >= 4 ? "#b45309" : "#334155";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.fillRect(tx - 6, by, tw + 12, 6);
        ctx.strokeRect(tx - 6, by, tw + 12, 6);
        // Щель жара
        ctx.fillStyle = "#fb923c";
        ctx.fillRect(tx + tw * 0.34, by - 16, tw * 0.32, 10);
        ctx.strokeRect(tx + tw * 0.34, by - 16, tw * 0.32, 10);
      }
      // Козырёк дымохода
      ctx.beginPath();
      ctx.moveTo(tx - 10, tTop); ctx.lineTo(tx + tw * 0.5, tTop - 18); ctx.lineTo(tx + tw + 10, tTop);
      ctx.closePath();
      ctx.fillStyle = "#334155"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    };
    drawTower(390, 56, lvl >= 4 ? 196 : 228);
    if (lvl >= 4) {
      drawTower(462, 46, 234);
      // Стальной мостик-стяжка между башнями
      drawWoodPlank(ctx, 444, 286, 24, 9, "#64748b", "#1e293b", rng);
    }
  } else if (lvl >= 1) {
    // Обычная невысокая каменная труба горна на Ур. 1–2
    fillClippedStone(ctx, (c) => c.rect(396, 322, 44, 70), 394, 322, 442, 392, 22, 16, rng, "#4a4457", "#211d29", 0.08);
  }

  // Каменный сводчатый горн справа под навесом (есть на всех уровнях, но на Ур. 0 он потухший и заросший!)
  fillClippedStone(
    ctx,
    (c) => {
      c.moveTo(forgeCX - 62, forgeBaseY);
      c.lineTo(forgeCX - 54, 426);
      c.lineTo(forgeCX - 34, 392);
      c.lineTo(forgeCX + 34, 392);
      c.lineTo(forgeCX + 54, 426);
      c.lineTo(forgeCX + 62, forgeBaseY);
    },
    forgeCX - 64, 390, forgeCX + 64, forgeBaseY, 26, 20, rng,
    lvl === 0 ? "#3c3948" : "#5e5058",
    lvl === 0 ? "#1a1822" : "#261d24",
    lvl === 0 ? 0.42 : 0.06
  );

  // 11 клинчатых камней арки горна + светящиеся руны на Ур. 4!
  const archCY = 472;
  for (let i = 0; i < 11; i++) {
    const a0 = Math.PI + (i / 11) * Math.PI;
    const a1 = Math.PI + ((i + 1) / 11) * Math.PI;
    ctx.beginPath();
    ctx.arc(forgeCX, archCY, 46, a0, a1);
    ctx.arc(forgeCX, archCY, 33, a1, a0, true);
    ctx.closePath();
    ctx.fillStyle = lvl >= 4 ? "#594854" : i % 2 ? "#5e5669" : "#4a4354";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.stroke();

    if (lvl >= 4) {
      const am = (a0 + a1) * 0.5;
      const rx = forgeCX + Math.cos(am) * 39.5;
      const ry = archCY + Math.sin(am) * 39.5;
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Пасть горна
  ctx.beginPath();
  ctx.moveTo(forgeCX - 33, forgeBaseY - 12);
  ctx.lineTo(forgeCX - 33, archCY);
  ctx.arc(forgeCX, archCY, 33, Math.PI, 0);
  ctx.lineTo(forgeCX + 33, forgeBaseY - 12);
  ctx.closePath();
  ctx.fillStyle = lvl === 0 ? "#0a0810" : "#5c1708";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Сливная арка под горном на Ур. 3–4
  if (lvl >= 3) {
    ctx.beginPath();
    ctx.moveTo(forgeCX - 22, forgeBaseY);
    ctx.lineTo(forgeCX - 22, forgeBaseY - 10);
    ctx.arc(forgeCX, forgeBaseY - 10, 22, Math.PI, 0);
    ctx.lineTo(forgeCX + 22, forgeBaseY);
    ctx.closePath();
    ctx.fillStyle = "#fb923c";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // Навес над кузнечным двором (Ур. 0 — только сломанный обломок столба; Ур. 1–2 — дерево; Ур. 3–4 — каменная колонна + металл!)
  if (lvl === 0) {
    drawWoodPlank(ctx, 514, 462, 13, 56, "#3c2618", "#1a0f0a", rng, true);
  } else {
    const shedTop = 342;
    const shedBot = 408;

    // Правая опора навеса (Ур. 1–2 деревянный столб, Ур. 3–4 каменная колонна!)
    if (lvl >= 3) {
      fillClippedStone(ctx, (c) => c.rect(510, shedBot, 24, forgeBaseY - shedBot), 508, shedBot, 536, forgeBaseY, 24, 18, rng, "#595266", "#252130", 0.04);
      // Железная несущая балка
      drawWoodPlank(ctx, 258, shedBot - 4, 282, 11, "#475569", "#1e293b", rng);
    } else {
      drawWoodPlank(ctx, 516, shedBot, 13, forgeBaseY - shedBot, "#52321d", "#24140b", rng, true);
      // Косые подкосы
      ctx.strokeStyle = "#422716"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(516, shedBot + 26); ctx.lineTo(494, shedBot + 4); ctx.stroke();
      drawWoodPlank(ctx, 260, shedBot - 3, 276, 10, "#5c3921", "#26160c", rng);
    }

    // Скат крыши навеса (сланцевые гонты на Ур. 1–3, клёпаная сталь на Ур. 4!)
    drawRoofSlope(
      ctx,
      (c) => {
        c.moveTo(260, shedTop);
        c.lineTo(526, shedTop);
        c.lineTo(548, shedBot);
        c.lineTo(256, shedBot);
      },
      256, shedTop, 548, shedBot, lvl, rng, false
    );

    // Бронзовый гребень навеса и короб под привод шестерён на Ур. 4
    if (lvl >= 4) {
      ctx.strokeStyle = "#f5c556";
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(262, shedTop + 1); ctx.lineTo(524, shedTop + 1); ctx.stroke();
      // Бронзовая надстройка-короб с символом скрещённых молотов
      ctx.fillStyle = "#2b2434";
      ctx.strokeStyle = "#f5c556";
      ctx.lineWidth = 2.2;
      ctx.fillRect(398, shedTop - 32, 36, 32);
      ctx.strokeRect(398, shedTop - 32, 36, 32);
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(408, shedTop - 8); ctx.lineTo(424, shedTop - 24);
      ctx.moveTo(424, shedTop - 8); ctx.lineTo(408, shedTop - 24);
      ctx.stroke();
    }
  }

  // 5. ЛЕВОЕ КРЫЛО — ЖИЛОЙ И СКЛАДСКОЙ КОРПУС (1 этаж на Ур. 0–1 -> 2 этажа с фахверком на Ур. 2–4!)
  const hL = 62, hMid = 194, hSideR = 266;
  const hBaseY = 516;
  const isTwoStory = lvl >= 2;
  const hWallTop = isTwoStory ? 356 : 412;

  // Фронтальная каменная стена дома
  fillClippedStone(
    ctx,
    (c) => c.rect(hL, hWallTop, hMid - hL, hBaseY - hWallTop),
    hL, hWallTop, hMid, hBaseY, 28, 19, rng,
    lvl === 0 ? "#3f3b4a" : "#564f61",
    lvl === 0 ? "#1b1824" : "#25202e",
    lvl === 0 ? 0.36 : 0.10
  );

  // Правая боковая стена дома в 3/4 перспективе (выходит прямо во двор кузницы!)
  fillClippedStone(
    ctx,
    (c) => {
      c.moveTo(hMid, hWallTop);
      c.lineTo(hSideR, hWallTop + 8);
      c.lineTo(hSideR, hBaseY - 6);
      c.lineTo(hMid, hBaseY);
    },
    hMid, hWallTop, hSideR, hBaseY, 24, 19, rng,
    lvl === 0 ? "#2f2c38" : "#423c4d",
    "#191621",
    lvl === 0 ? 0.32 : 0.08
  );

  // Разделительный карниз между 1 и 2 этажами (Ур. 2–4)
  if (isTwoStory) {
    drawWoodPlank(ctx, hL - 4, 418, hMid - hL + 8, 8, "#5c3921", "#26150b", rng);
    // Два светящихся окна второго этажа на фасаде и одно на боковой стене
    drawLitWindow(ctx, hL + 22, 376, 26, 28, true, lvl);
    drawLitWindow(ctx, hMid - 48, 376, 26, 28, true, lvl);
    drawLitWindow(ctx, hMid + 22, 378, 24, 28, true, lvl);
  } else {
    // На Ур. 0–1 — одно окно на первом этаже сбоку
    drawLitWindow(ctx, hMid + 20, 444, 26, 28, lvl >= 1, lvl);
  }

  // Арочная дверь дома + каменные ступени крыльца
  const dCX = (hL + hMid) * 0.5;
  ctx.beginPath();
  ctx.moveTo(dCX - 22, hBaseY);
  ctx.lineTo(dCX - 22, hBaseY - 46);
  ctx.arc(dCX, hBaseY - 46, 22, Math.PI, 0);
  ctx.lineTo(dCX + 22, hBaseY);
  ctx.closePath();
  ctx.fillStyle = "#4d2f1a";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  if (lvl === 0) {
    // Заколоченные доски двери на Ур. 0
    ctx.save();
    ctx.translate(dCX, hBaseY - 30);
    ctx.rotate(-0.2);
    drawWoodPlank(ctx, -28, -8, 56, 7, "#472c1a", "#21120a", rng);
    ctx.rotate(0.4);
    drawWoodPlank(ctx, -28, 2, 56, 7, "#402616", "#1c0f08", rng);
    ctx.restore();
  } else {
    ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(dCX + 10, hBaseY - 28, 4.0, 0, Math.PI * 2); ctx.stroke();
  }

  // Ступени крыльца
  drawStone(ctx, hL + 10, hBaseY - 2, 112, 10, rng, "#5e5769", "#2b2636", 0.08, true);
  drawStone(ctx, hL + 2, hBaseY + 8, 128, 11, rng, "#4e4859", "#211d2a", 0.14, true);

  // Каменный дымоход дома (Ур. 1+)
  if (lvl >= 1) {
    const chTop = isTwoStory ? 196 : 292;
    fillClippedStone(ctx, (c) => c.rect(182, chTop, 30, 88), 180, chTop, 214, chTop + 88, 18, 14, rng, "#595266", "#252130", 0.06);
    drawStone(ctx, 177, chTop - 7, 40, 8, rng, "#6c647a", "#2e2938", 0.04, true);
  }

  // Двускатная крыша дома и фахверковый фронтон!
  const peakY = isTwoStory ? 242 : 334;
  const eaveY = hWallTop + 6;
  const gCX = (hL + hMid) * 0.5;

  // Правый скат крыши дома (уходит к навесу)
  drawRoofSlope(
    ctx,
    (c) => {
      c.moveTo(gCX, peakY);
      c.lineTo(hSideR - 6, peakY + 14);
      c.lineTo(hSideR + 12, eaveY + 10);
      c.lineTo(hMid + 8, eaveY);
    },
    gCX, peakY, hSideR + 12, eaveY + 10, lvl, rng, lvl === 0
  );

  // Фронтон дома с фахверком (Ур. 2–4) или старой доской (Ур. 0–1)
  ctx.beginPath();
  ctx.moveTo(gCX, peakY);
  ctx.lineTo(hMid + 8, eaveY);
  ctx.lineTo(hL - 8, eaveY);
  ctx.closePath();
  const fg = ctx.createLinearGradient(0, peakY, 0, eaveY);
  fg.addColorStop(0, isTwoStory ? "#87765e" : "#4a3f38");
  fg.addColorStop(1, isTwoStory ? "#4c3f34" : "#241e1d");
  ctx.fillStyle = fg;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  if (isTwoStory) {
    // Фахверковые балки на фронтоне
    drawWoodPlank(ctx, gCX - 4, peakY + 6, 8, eaveY - peakY - 6, "#54341e", "#26150c", rng, true);
    drawWoodPlank(ctx, hL + 16, peakY + 64, hMid - hL - 32, 8, "#54341e", "#26150c", rng);
    ctx.strokeStyle = "#3a2315"; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(gCX, peakY + 64); ctx.lineTo(hL + 14, eaveY - 4);
    ctx.moveTo(gCX, peakY + 64); ctx.lineTo(hMid - 14, eaveY - 4);
    ctx.stroke();
    // На Ур. 4 — бронзовое арочное окно прямо в фронтоне + алые знамёна по бокам дома!
    if (lvl >= 4) {
      ctx.beginPath();
      ctx.moveTo(gCX - 16, peakY + 86);
      ctx.lineTo(gCX - 16, peakY + 56);
      ctx.arc(gCX, peakY + 56, 16, Math.PI, 0);
      ctx.lineTo(gCX + 16, peakY + 86);
      ctx.closePath();
      const aw = ctx.createRadialGradient(gCX, peakY + 62, 2, gCX, peakY + 62, 24);
      aw.addColorStop(0, "#fff8d1"); aw.addColorStop(0.6, "#fb923c"); aw.addColorStop(1, "#9a3412");
      ctx.fillStyle = aw; ctx.fill();
      ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();

      // Багрово-золотые знамёна кузнечной гильдии
      [hL + 4, hMid - 18].forEach((bx) => {
        ctx.beginPath();
        ctx.moveTo(bx, 424); ctx.lineTo(bx + 14, 424);
        ctx.lineTo(bx + 14, 478); ctx.lineTo(bx + 7, 488); ctx.lineTo(bx, 478);
        ctx.closePath();
        ctx.fillStyle = "#991b1b"; ctx.fill();
        ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
      });
    }
  } else if (lvl === 0) {
    // Торчащие сломанные стропила в проломе крыши на Ур. 0
    ctx.strokeStyle = "#3c2518"; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(164, 376); ctx.lineTo(186, 326);
    ctx.moveTo(214, 378); ctx.lineTo(200, 330);
    ctx.stroke();
  }

  // Нависающие стропила фронтона + бронзовый конёк на Ур. 4
  ctx.strokeStyle = lvl >= 4 ? "#f5c556" : "#4a2e1b";
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(hL - 12, eaveY + 4); ctx.lineTo(gCX, peakY - 4); ctx.lineTo(hMid + 12, eaveY + 4);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // 6. ПРОПСЫ ДВОРА (стойка инструментов, кадка закалки, точильный круг, дрова, фонарь)
  if (lvl >= 1) {
    // Уличный фонарь слева у крыльца
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(hL, 456); ctx.lineTo(hL - 18, 456); ctx.lineTo(hL - 18, 464); ctx.stroke();
    ctx.fillStyle = "#ffe58a"; ctx.fillRect(hL - 24, 464, 12, 16); ctx.strokeRect(hL - 24, 464, 12, 16);
    // Бочка и дрова слева
    drawBarrel(ctx, 42, 526, 15, 34, false);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = "#5c3820"; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(82 + (i % 3) * 8, 548 - Math.floor(i / 3) * 7, 3.6, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }

  if (lvl >= 2) {
    // Стойка с клещами и клинками на боковой стене дома
    drawWoodPlank(ctx, 206, 466, 52, 6, "#54341e", "#26150c", rng);
    [214, 228, 242].forEach((tx, idx) => {
      ctx.fillStyle = "#94a3b8"; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      ctx.fillRect(tx, 468, 4, 24 + idx * 3);
      ctx.strokeRect(tx, 468, 4, 24 + idx * 3);
    });
    // Бочка-кадка с водой для закалки клинков!
    drawBarrel(ctx, 232, 536, 18, 32, true);
    // Точильный круг на раме справа
    drawWoodPlank(ctx, 462, 536, 6, 26, "#4f311d", "#24140b", rng, true);
    drawWoodPlank(ctx, 488, 536, 6, 26, "#4f311d", "#24140b", rng, true);
    ctx.fillStyle = "#6b7280"; ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.ellipse(478, 532, 10, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // 7. ПОСТАМЕНТЫ МАТЕРИАЛОВ ИГРЫ (справа на переднем плане)
  drawOrePedestals(ctx, lvl, rng);

  // Мягкая виньетка по краям
  const vig = ctx.createRadialGradient(SCENE_W * 0.5, SCENE_H * 0.48, 175, SCENE_W * 0.5, SCENE_H * 0.5, 470);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(4,3,8,0.68)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
}

// =========================================================================
// НАКОВАЛЬНЯ НА ПЕРЕДНЕМ ПЛАНЕ (рисуется ПОВЕРХ ног Кузнеца!)
// =========================================================================
function drawAnvilForeground(ctx, lvl) {
  ctx.save();
  if (lvl === 0) {
    // Покосившаяся ржавая наковальня на Ур. 0
    ctx.translate(292, 586);
    ctx.rotate(0.24);
    inkShape(ctx, (c) => {
      c.moveTo(-26, -12); c.lineTo(28, -12); c.lineTo(42, -4);
      c.lineTo(18, 6); c.lineTo(22, 16); c.lineTo(-22, 16); c.lineTo(-18, 4); c.closePath();
    }, "#473532", INK, 2.4);
    ctx.restore();
    return;
  }

  const ax = 286, ay = 574;
  // Тень под колодой/пьедесталом
  ctx.fillStyle = "rgba(5,4,8,0.72)";
  ctx.beginPath(); ctx.ellipse(ax, ay + 46, 36, 11, 0, 0, Math.PI * 2); ctx.fill();

  if (lvl >= 4) {
    // Резной базальтовый пьедестал с бронзовыми ободами на Ур. 4
    inkShape(ctx, (c) => {
      c.moveTo(ax - 22, ay + 8); c.lineTo(ax + 22, ay + 8);
      c.lineTo(ax + 28, ay + 46); c.lineTo(ax - 28, ay + 46); c.closePath();
    }, gradV(ctx, ay + 8, ay + 46, [[0, "#4e475e"], [1, "#1e1a29"]]), INK, 2.5);
    ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(ax - 24, ay + 24); ctx.lineTo(ax + 24, ay + 24); ctx.stroke();
  } else {
    // Массивная дубовая колода с железными обручами
    inkShape(ctx, (c) => {
      c.moveTo(ax - 22, ay + 8); c.lineTo(ax + 22, ay + 8);
      c.lineTo(ax + 25, ay + 44); c.quadraticCurveTo(ax, ay + 50, ax - 25, ay + 44); c.closePath();
    }, gradL(ctx, ax - 24, ay, ax + 24, ay, [[0, "#6e4426"], [0.5, "#472a17"], [1, "#1f110a"]]), INK, 2.4);
    ctx.strokeStyle = "#4b5563"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(ax - 23, ay + 26); ctx.quadraticCurveTo(ax, ay + 31, ax + 23, ay + 26); ctx.stroke();
  }

  // Тело наковальни (рог слева, пятка справа)
  inkShape(ctx, (c) => {
    c.moveTo(ax - 44, ay - 6);
    c.lineTo(ax - 24, ay - 14);
    c.lineTo(ax + 34, ay - 14);
    c.lineTo(ax + 32, ay - 2);
    c.lineTo(ax + 18, ay + 4);
    c.lineTo(ax + 22, ay + 12);
    c.lineTo(ax - 22, ay + 12);
    c.lineTo(ax - 18, ay + 2);
    c.closePath();
  }, gradV(ctx, ay - 14, ay + 12, lvl >= 4
    ? [[0, "#94a3b8"], [0.5, "#475569"], [1, "#1e293b"]]
    : [[0, "#7c8699"], [0.55, "#3f4756"], [1, "#181c26"]]
  ), INK, 2.6);

  // Светящиеся древние руны на боку наковальни на Ур. 4!
  if (lvl >= 4) {
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 1.6;
    [-10, 0, 10].forEach((dx) => {
      ctx.beginPath();
      ctx.moveTo(ax + dx, ay - 9); ctx.lineTo(ax + dx + 3.5, ay - 4);
      ctx.lineTo(ax + dx, ay + 1); ctx.lineTo(ax + dx - 3.5, ay - 4);
      ctx.closePath(); ctx.stroke();
    });
  }

  // Раскалённая заготовка кубика d6 прямо на наковальне!
  inkShape(ctx, (c) => {
    c.roundRect(ax - 7, ay - 22, 14, 9, 2);
  }, gradV(ctx, ay - 22, ay - 13, [[0, "#ffffff"], [0.45, "#fde047"], [1, "#f97316"]]), INK, 1.5);
  ctx.restore();
}

// =========================================================================
// 2x СКЕЛЕТНЫЙ РИГ МАСТЕРА-КУЗНЕЦА У НАКОВАЛЬНИ
// =========================================================================
function createBlacksmithRig() {
  const parts = {};

  parts.body = bakePart(82, 74, 41, 48, (ctx) => {
    // Мускулистые плечи и кожаный проклёпанный фартук
    inkShape(ctx, (c) => {
      c.moveTo(-28, 18); c.lineTo(-32, -20); c.quadraticCurveTo(0, -30, 32, -20);
      c.lineTo(28, 18); c.closePath();
    }, gradV(ctx, -28, 18, [[0, "#c8865c"], [1, "#7c492d"]]), INK, 2.5);
    inkShape(ctx, (c) => {
      c.moveTo(-20, -20); c.lineTo(20, -20); c.lineTo(24, 18); c.lineTo(-24, 18); c.closePath();
    }, gradV(ctx, -20, 18, [[0, "#5c351c"], [1, "#26140a"]]), INK, 2.2);
    // Клёпки на фартуке
    ctx.fillStyle = "#d99b38";
    [[-14, -12], [14, -12], [-16, 4], [16, 4]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
    });
  });

  // Стальные наплечники для Ур. 4
  parts.pauldrons = bakePart(86, 42, 43, 24, (ctx) => {
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 14, -16); c.lineTo(s * 38, -10); c.lineTo(s * 36, 10); c.lineTo(s * 18, 6); c.closePath();
      }, gradV(ctx, -16, 10, [[0, "#cbd5e1"], [0.55, "#475569"], [1, "#1e293b"]]), INK, 2.2);
      ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(s * 18, -12); ctx.lineTo(s * 35, -7); ctx.stroke();
    }
  });

  parts.head = bakePart(54, 62, 27, 32, (ctx) => {
    inkShape(ctx, (c) => { c.roundRect(-14, -20, 28, 28, 6); },
      gradV(ctx, -20, 8, [[0, "#d49368"], [1, "#875336"]]), INK, 2.3);
    inkShape(ctx, (c) => {
      c.moveTo(-16, -12); c.quadraticCurveTo(0, -28, 16, -12);
      c.lineTo(14, -18); c.quadraticCurveTo(0, -23, -14, -18); c.closePath();
    }, "#9a3412", INK, 2.1);
    // Полоса глазниц
    inkShape(ctx, (c) => { c.roundRect(-11, -12, 22, 7.5, 3); }, "#07050a", INK, 1.4);
    ctx.fillStyle = "#fb923c";
    ctx.beginPath(); ctx.arc(-5.2, -8.2, 2.0, 0, Math.PI * 2); ctx.arc(5.2, -8.2, 2.0, 0, Math.PI * 2); ctx.fill();
    // Густая рыжая борода с латунной заколкой
    inkShape(ctx, (c) => {
      c.moveTo(-16, -2); c.lineTo(16, -2);
      c.bezierCurveTo(20, 12, 12, 24, 0, 28);
      c.bezierCurveTo(-12, 24, -20, 12, -16, -2); c.closePath();
    }, gradV(ctx, -2, 28, [[0, "#c2410c"], [0.6, "#9a3412"], [1, "#431407"]]), INK, 2.3);
    drawInkHatch(ctx, [[-10, 4, -6, 18], [0, 4, 0, 22], [10, 4, 6, 18]], "rgba(8,5,10,0.48)", 1.1);
    inkShape(ctx, (c) => { c.roundRect(-5, 16, 10, 4.5, 1.5); }, "#f5c556", INK, 1.3);
  });

  // Латунные кузнечные очки на лоб (Ур. 3–4)
  parts.goggles = bakePart(36, 18, 18, 9, (ctx) => {
    ctx.strokeStyle = "#451a03"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(15, 0); ctx.stroke();
    [-6.5, 6.5].forEach((gx) => {
      inkShape(ctx, (c) => { c.arc(gx, 0, 5.2, 0, Math.PI * 2); }, "#38bdf8", "#f5c556", 2.0);
    });
  });

  // Левая рука с железными клещами
  parts.tongsArm = bakePart(46, 36, 12, 12, (ctx) => {
    inkShape(ctx, (c) => { c.roundRect(-6, -4, 14, 20, 4); }, "#c8865c", INK, 2.0);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(4, 14); ctx.lineTo(28, 20); ctx.stroke();
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.8;
    ctx.stroke();
  });

  // Правая рука с боевым кузнечным молотом (обычный и рунический для Ур. 4)
  function makeHammerArm(runic) {
    return bakePart(68, 72, 18, 48, (ctx) => {
      // Рука и наруч
      inkShape(ctx, (c) => { c.roundRect(-6, -18, 15, 22, 4); }, "#c8865c", INK, 2.0);
      inkShape(ctx, (c) => { c.roundRect(-7, -14, 17, 10, 2); }, "#64748b", INK, 1.7);
      // Рукоять молота
      inkShape(ctx, (c) => { c.roundRect(4, -36, 7, 36, 2); }, "#6e4426", INK, 1.9);
      // Боёк молота
      inkShape(ctx, (c) => { c.roundRect(-8, -46, 32, 16, 3); },
        gradV(ctx, -46, -30, runic ? [[0, "#cbd5e1"], [0.5, "#475569"], [1, "#1e293b"]] : [[0, "#94a3b8"], [1, "#334155"]]),
        INK, 2.3);
      if (runic) {
        ctx.strokeStyle = "#fde047"; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(8, -43); ctx.lineTo(13, -38); ctx.lineTo(8, -33); ctx.lineTo(3, -38); ctx.closePath();
        ctx.stroke();
      }
    });
  }

  parts.hammerStd = makeHammerArm(false);
  parts.hammerRunic = makeHammerArm(true);

  return {
    // Возвращает strikeFlash (0..1) в момент удара молота по наковальне!
    draw(ctx, t, lvl) {
      if (lvl < 1) return 0;
      const x = 312, y = 556;
      const cyclePeriod = lvl >= 4 ? 1.55 : 1.95;
      const ph = (t % cyclePeriod) / cyclePeriod;

      // Плавный замах -> резкий удар -> отскок
      let armRot = -0.35;
      let strikeFlash = 0;
      if (ph < 0.45) {
        // Замах назад вверх
        const u = ph / 0.45;
        armRot = -0.25 + u * u * 1.15;
      } else if (ph < 0.56) {
        // Резкий сокрушительный удар вниз
        const u = (ph - 0.45) / 0.11;
        armRot = 0.90 - u * 1.92;
      } else if (ph < 0.72) {
        // Отскок после удара
        const u = (ph - 0.56) / 0.16;
        armRot = -1.02 + u * 0.77;
        strikeFlash = Math.max(0, 1 - u * 1.45);
      } else {
        // Пауза-передышка
        const u = (ph - 0.72) / 0.28;
        armRot = -0.25 + Math.sin(u * Math.PI) * 0.08;
      }

      const bob = Math.sin(t * 2.8) * 1.4 + (strikeFlash > 0 ? 2.5 : 0);

      withBone(ctx, x, y + bob, 0, 0.92, 0.92, () => {
        drawPart(ctx, parts.body);
        if (lvl >= 4) withBone(ctx, 0, -14, 0, 1, 1, () => drawPart(ctx, parts.pauldrons));
        withBone(ctx, -26, -12, 0.22, 1, 1, () => drawPart(ctx, parts.tongsArm));
        withBone(ctx, 0, -34, Math.sin(t * 2.1) * 0.04 + strikeFlash * 0.08, 1, 1, () => {
          drawPart(ctx, parts.head);
          if (lvl >= 3) withBone(ctx, 0, -17, 0, 1, 1, () => drawPart(ctx, parts.goggles));
        });
        // Правая рука с молотом (бьёт по наковальне слева!)
        withBone(ctx, 24, -14, armRot, 1, 1, () => {
          drawPart(ctx, lvl >= 4 ? parts.hammerRunic : parts.hammerStd);
        });
      });

      return strikeFlash;
    },

    dispose() {
      disposeParts(parts);
    }
  };
}

// =========================================================================
// ФАБРИКА ЖИВОЙ СЦЕНЫ КУЗНИЦЫ (Двор v4.0)
// =========================================================================
export function createForgeCourtyard() {
  const glowAmber = makeGlowSprite(255, 162, 48);
  const glowFire  = makeGlowSprite(255, 96, 28);
  const glowCyan  = makeGlowSprite(88, 214, 255);
  const glowSmoke = makeGlowSprite(194, 202, 222);

  const smith = createBlacksmithRig();

  let bakedCanvas = null;
  let bakedLvl = -1;

  // Фиксированный пул капель дождя (Ур. 0)
  const drops = [];
  for (let i = 0; i < 46; i++) {
    drops.push({ x: (i * 43) % SCENE_W, y: (i * 71) % SCENE_H, len: 12 + (i % 4) * 5, spd: 325 + (i % 5) * 32 });
  }

  // Фиксированный пул гравитационных искр от удара молота (0 аллокаций в кадре!)
  const sparks = [];
  for (let i = 0; i < 26; i++) {
    sparks.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.5 });
  }
  let lastStrikeState = false;
  let prevT = 0;

  function spawnSparkBurst(lvl) {
    const count = lvl >= 4 ? 22 : 13;
    let spawned = 0;
    for (let i = 0; i < sparks.length && spawned < count; i++) {
      const s = sparks[i];
      const ang = -Math.PI * (0.15 + Math.random() * 0.70);
      const spd = 75 + Math.random() * (lvl >= 4 ? 175 : 130);
      s.active = true;
      s.x = 286 + (Math.random() - 0.5) * 8;
      s.y = 553;
      s.vx = Math.cos(ang) * spd;
      s.vy = Math.sin(ang) * spd - 35;
      s.life = 0;
      s.maxLife = 0.36 + Math.random() * 0.34;
      spawned++;
    }
  }

  function ensureBaked(lvl) {
    if (bakedCanvas && bakedLvl === lvl) return;
    if (!bakedCanvas) {
      bakedCanvas = document.createElement("canvas");
      bakedCanvas.width = SCENE_W * 2;
      bakedCanvas.height = SCENE_H * 2;
    }
    const ctx = bakedCanvas.getContext("2d");
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, SCENE_W, SCENE_H);
    drawStaticForge(ctx, lvl);
    bakedLvl = lvl;
  }

  function drawForgeSign(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.stroke();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-15, 4); ctx.lineTo(15, 4); ctx.lineTo(15, 30); ctx.lineTo(0, 40); ctx.lineTo(-15, 30);
    ctx.closePath();
    ctx.fillStyle = "#1c1522"; ctx.fill();
    ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
    // Мини-наковальня и молот на вывеске
    ctx.fillStyle = "#fde68a";
    ctx.fillRect(-7, 22, 14, 5);
    ctx.strokeStyle = "#fb923c"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-5, 19); ctx.lineTo(5, 11); ctx.stroke();
    ctx.restore();
  }

  return {
    w: SCENE_W,
    h: SCENE_H,

    draw(ctx, t, lvl = 0) {
      ensureBaked(lvl);
      const dt = prevT > 0 ? Math.min(0.05, Math.max(0.001, t - prevT)) : 0.016;
      prevT = t;

      // 1. Запечённый 2x фон Кузницы
      ctx.drawImage(bakedCanvas, 0, 0, SCENE_W, SCENE_H);

      const flk = 0.88 + Math.sin(t * 8.6) * 0.08 + Math.sin(t * 17.2) * 0.04;

      // 2. Живые кожаные меха рядом с горном (Ур. 1–4)
      if (lvl >= 1) {
        const pump = Math.sin(t * 2.4) * 5.5;
        ctx.save();
        ctx.translate(344, 488);
        ctx.fillStyle = "#5c351e";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-26, -10 - pump * 0.6);
        ctx.lineTo(14, -4);
        ctx.lineTo(14, 6);
        ctx.lineTo(-26, 12 + pump * 0.4);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // 3. Живое пламя в сводчатом горне (Ур. 1–4)
      if (lvl >= 1) {
        const fx = 418, fy = 504;
        const hMul = lvl >= 4 ? 1.24 : lvl >= 3 ? 1.12 : 0.95;
        ctx.save();
        ctx.fillStyle = lvl >= 4 ? "#fb923c" : "#ea580c";
        ctx.beginPath();
        ctx.moveTo(fx - 26, fy);
        ctx.quadraticCurveTo(fx - 20, fy - 44 * hMul * flk, fx + Math.sin(t * 9.5) * 6, fy - 62 * hMul * flk);
        ctx.quadraticCurveTo(fx + 22, fy - 42 * hMul * flk, fx + 26, fy);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.moveTo(fx - 14, fy);
        ctx.quadraticCurveTo(fx - 10, fy - 24 * hMul * flk, fx - Math.sin(t * 12) * 3, fy - 38 * hMul * flk);
        ctx.quadraticCurveTo(fx + 12, fy - 24 * hMul * flk, fx + 14, fy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 4. Подвесной тигель-ковш с расплавом под навесом (Ур. 3–4)
      if (lvl >= 3) {
        const sw = Math.sin(t * 1.8) * 0.08;
        ctx.save();
        ctx.translate(332, 408);
        ctx.rotate(sw);
        ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 38); ctx.stroke();
        ctx.fillStyle = "#334155"; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-14, 38); ctx.lineTo(14, 38); ctx.quadraticCurveTo(12, 58, 0, 60); ctx.quadraticCurveTo(-12, 58, -14, 38);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fde047";
        ctx.beginPath(); ctx.ellipse(0, 38, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 5. Тройной вращающийся привод шестерён на коньке навеса (Ур. 4!)
      if (lvl >= 4) {
        drawGear(ctx, 416, 294, 17, 13, 8, t * 1.15, "#f5c556", "#92400e");
        drawGear(ctx, 442, 304, 12, 9, 6, -t * 1.55, "#cbd5e1", "#475569");
        drawGear(ctx, 392, 305, 11, 8, 6, -t * 1.55, "#cbd5e1", "#475569");
      }

      // 6. Качающаяся кованая вывеска на доме (Ур. 2–4)
      if (lvl >= 2) {
        drawForgeSign(ctx, 206, 428, Math.sin(t * 2.2) * 0.07);
      }

      // 7. Живой Мастер-Кузнец (Ур. 1–4) -> затем наковальня на переднем плане!
      const strikeFlash = smith.draw(ctx, t, lvl);
      const isStriking = strikeFlash > 0.72;
      if (isStriking && !lastStrikeState) {
        spawnSparkBurst(lvl);
      }
      lastStrikeState = isStriking;

      drawAnvilForeground(ctx, lvl);

      // 8. Живой дым из труб и пар из кадки закалки (0 shadowBlur)
      if (lvl >= 1) {
        const houseSmokeY = lvl >= 2 ? 186 : 284;
        for (let i = 0; i < 5; i++) {
          const cyc = (t * 0.24 + i / 5) % 1;
          const sx = 197 + cyc * 32 + Math.sin(t * 1.4 + i) * 5;
          const sy = houseSmokeY - cyc * 66;
          const sz = 20 + cyc * 34;
          ctx.save();
          ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.22;
          ctx.drawImage(glowSmoke, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
          ctx.restore();
        }
        // Дым доменной трубы
        const fSmokeY = lvl >= 4 ? 178 : lvl >= 3 ? 210 : 312;
        for (let i = 0; i < 6; i++) {
          const cyc = (t * 0.28 + i / 6) % 1;
          const sx = 418 + cyc * 38 + Math.sin(t * 1.7 + i) * 6;
          const sy = fSmokeY - cyc * 74;
          const sz = 24 + cyc * 42;
          ctx.save();
          ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.26;
          ctx.drawImage(glowSmoke, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
          ctx.restore();
        }
      }

      if (lvl >= 2) {
        // Пар над бочкой-кадкой для закалки
        for (let i = 0; i < 4; i++) {
          const cyc = (t * 0.42 + i / 4) % 1;
          const sx = 232 + Math.sin(t * 2.2 + i) * 6;
          const sy = 516 - cyc * 34;
          const sz = 16 + cyc * 20;
          ctx.save();
          ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.26;
          ctx.drawImage(glowSmoke, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
          ctx.restore();
        }
      }

      // 9. Световые ореолы (Screen blend, 0 shadowBlur!)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      if (lvl >= 1) {
        // Свет горна на двор и Кузнеца
        ctx.globalAlpha = (lvl >= 4 ? 0.68 : 0.52) * flk;
        ctx.drawImage(glowFire, 306, 386, 224, 210);
        ctx.globalAlpha = 0.36 * flk;
        ctx.drawImage(glowAmber, 226, 456, 280, 174);
        // Свет фонаря у крыльца
        ctx.globalAlpha = 0.48 * flk;
        ctx.drawImage(glowAmber, 4, 428, 84, 84);
        // Вспышка на наковальне в момент удара молота!
        if (strikeFlash > 0.05) {
          ctx.globalAlpha = strikeFlash * 0.85;
          ctx.drawImage(glowAmber, 234, 502, 104, 104);
        }
        // Подсветка тигля и каналов на Ур. 3–4
        if (lvl >= 3) {
          ctx.globalAlpha = 0.42 * flk;
          ctx.drawImage(glowAmber, 294, 412, 76, 76);
          ctx.globalAlpha = 0.34 * flk;
          ctx.drawImage(glowFire, 318, 526, 150, 130);
        }
        // Свечение Астрального кристалла на Ур. 3–4
        if (lvl >= 3) {
          ctx.globalAlpha = 0.42 * (0.85 + Math.sin(t * 3.4) * 0.15);
          ctx.drawImage(glowCyan, 514, 582, 54, 54);
        }
      }
      ctx.restore();

      // 10. Гравитационные искры от удара молота!
      if (lvl >= 1) {
        ctx.save();
        for (let i = 0; i < sparks.length; i++) {
          const s = sparks[i];
          if (!s.active) continue;
          s.life += dt;
          if (s.life >= s.maxLife) { s.active = false; continue; }
          s.vy += 320 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          const a = 1 - s.life / s.maxLife;
          ctx.globalAlpha = a;
          ctx.fillStyle = a > 0.5 ? "#fff7c2" : "#fb923c";
          ctx.beginPath();
          ctx.arc(s.x, s.y, 1.5 + a * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 11. Косой дождь на Ур. 0
      if (lvl === 0) {
        ctx.save();
        ctx.strokeStyle = "rgba(176, 206, 245, 0.34)";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let i = 0; i < drops.length; i++) {
          const d = drops[i];
          const py = (d.y + t * d.spd) % SCENE_H;
          const px = (d.x - py * 0.14 + SCENE_W * 2) % SCENE_W;
          ctx.moveTo(px, py);
          ctx.lineTo(px - d.len * 0.14, py + d.len);
        }
        ctx.stroke();

        ctx.strokeStyle = "rgba(186, 214, 255, 0.30)";
        ctx.lineWidth = 1.1;
        for (let i = 0; i < 2; i++) {
          const p = (t * 0.9 + i * 0.45) % 1;
          ctx.globalAlpha = (1 - p) * 0.55;
          ctx.beginPath();
          ctx.ellipse(i === 0 ? 210 : 392, i === 0 ? 616 : 628, 3 + p * 14, 1 + p * 3.8, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    },

    dispose() {
      smith.dispose();
      [bakedCanvas, glowAmber, glowFire, glowCyan, glowSmoke].forEach((c) => {
        if (c) { c.width = 1; c.height = 1; }
      });
      bakedCanvas = null;
    }
  };
}
