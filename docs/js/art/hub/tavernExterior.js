// =========================================================================
// ТАВЕРНА «ПОСЛЕДНЯЯ ГРАНЬ» — ВЕКТОРНЫЙ ФАСАД (v3.0, Ур. 0–4)
// Стиль Darkest Dungeon / Майка Миньолы: 8-угольные скошенные камни,
// 11-клинчатый портал d6, веерная брусчатка, фахверк, эркер, колокольня и Витраж-Роза.
// 100% статики запекается в 2x offscreen-кэш + дешёвый живой слой (0 shadowBlur).
// =========================================================================

export const SCENE_W = 600;
export const SCENE_H = 760;

const INK = "#08060c";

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
function drawStone(ctx, x, y, w, h, rng, colTop, colBot, mossChance = 0.25, rimTop = false) {
  const cut = Math.min(4.2, w * 0.14, h * 0.22);
  const jx = (rng() - 0.5) * 1.4;
  const jy = (rng() - 0.5) * 1.1;
  ctx.save();
  ctx.translate(jx, jy);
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
  g.addColorStop(0, colTop);
  g.addColorStop(1, colBot);
  ctx.fillStyle = g;
  ctx.fill();

  // Внутренняя нижне-правая тень скола
  ctx.fillStyle = "rgba(8,6,12,0.34)";
  ctx.beginPath();
  ctx.moveTo(x + w - cut * 0.6, y + cut);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x + cut, y + h - 3);
  ctx.lineTo(x + w - 3.5, y + h - 3);
  ctx.closePath();
  ctx.fill();

  // Верхний лунный/тёплый блик кромки
  if (rimTop || rng() < 0.45) {
    ctx.strokeStyle = rimTop ? "rgba(186,214,255,0.34)" : "rgba(255,232,196,0.16)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x + cut + 1, y + 1.3);
    ctx.lineTo(x + w - cut - 1, y + 1.3);
    ctx.stroke();
  }

  // Гравюрная тушевая штриховка и микротрещина
  ctx.strokeStyle = "rgba(8,6,12,0.52)";
  ctx.lineWidth = 0.9;
  if (rng() < 0.6) {
    const sx = x + w * (0.2 + rng() * 0.45);
    const sy = y + h * (0.25 + rng() * 0.4);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + w * 0.16, sy + h * 0.22);
    ctx.stroke();
  }
  if (rng() < 0.28) {
    const cx = x + w * (0.25 + rng() * 0.5);
    ctx.beginPath();
    ctx.moveTo(cx, y + 1);
    ctx.lineTo(cx + (rng() - 0.5) * 5, y + h * 0.55);
    ctx.lineTo(cx + (rng() - 0.5) * 7, y + h - 2);
    ctx.stroke();
  }

  // Пучок сырого мха в стыке
  if (rng() < mossChance) {
    ctx.fillStyle = "#2b4a26";
    ctx.beginPath();
    ctx.ellipse(x + w * (0.2 + rng() * 0.6), y + h * 0.88, 3.8 + rng() * 3.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4c7a36";
    ctx.beginPath();
    ctx.ellipse(x + w * (0.25 + rng() * 0.5), y + h * 0.85, 2.2, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.stroke();
  ctx.restore();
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
      const lx = x + (w * i) / lines + (rng() - 0.5) * 1.2;
      ctx.moveTo(lx, y + 1);
      ctx.quadraticCurveTo(lx + (rng() - 0.5) * 2.5, y + h * 0.5, lx, y + h - 1);
    } else {
      const ly = y + (h * i) / lines + (rng() - 0.5) * 1.2;
      ctx.moveTo(x + 1, ly);
      ctx.quadraticCurveTo(x + w * 0.5, ly + (rng() - 0.5) * 2.5, x + w - 1, ly);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.strokeRect(x, y, w, h);
}

function drawShingleRoof(ctx, xL, xR, yTop, yBot, slant, lvl, rng) {
  // Тёмная подложка крыши с провисающим коньком
  ctx.beginPath();
  ctx.moveTo(xL + slant, yTop);
  ctx.quadraticCurveTo((xL + xR) * 0.5, yTop + (lvl === 0 ? 7 : 3), xR - slant, yTop);
  ctx.lineTo(xR, yBot);
  ctx.lineTo(xL, yBot);
  ctx.closePath();
  const baseG = ctx.createLinearGradient(0, yTop, 0, yBot);
  baseG.addColorStop(0, lvl >= 3 ? "#3b1724" : "#1c1f2e");
  baseG.addColorStop(1, "#0d0b14");
  ctx.fillStyle = baseG;
  ctx.fill();

  const rows = lvl >= 2 ? 9 : 8;
  const rowH = (yBot - yTop) / rows;

  ctx.save();
  ctx.clip();

  for (let r = 0; r < rows; r++) {
    const t0 = r / rows;
    const t1 = (r + 1) / rows;
    const ly0 = yTop + r * rowH;
    const lx0 = xL + slant * (1 - t0);
    const rx0 = xR - slant * (1 - t0);
    const span = rx0 - lx0;
    const cols = Math.max(9, Math.floor(span / 16));
    const colW = span / cols;

    for (let c = 0; c < cols; c++) {
      // На Ур. 0 пролом в центре крыши!
      if (lvl === 0 && r >= 0 && r <= 4 && c >= Math.floor(cols * 0.34) && c <= Math.floor(cols * 0.63)) {
        continue;
      }
      const sx = lx0 + c * colW + (r % 2 ? colW * 0.32 : 0) - colW * 0.2;
      const sy = ly0 + (rng() - 0.5) * 1.4;
      const sw = colW + 1.2;
      const sh = rowH + 3.2;

      // Палитра гонтов черепицы зависит от уровня здания
      let fill;
      const v = rng();
      if (lvl >= 3) {
        fill = v < 0.32 ? "#6e2432" : v < 0.65 ? "#521a28" : v < 0.85 ? "#7f2d38" : "#3a1520";
      } else if (lvl === 2) {
        fill = v < 0.35 ? "#5c342e" : v < 0.7 ? "#432829" : "#332836";
      } else if (lvl === 1) {
        fill = v < 0.3 ? "#6b5038" : v < 0.65 ? "#4a5368" : "#394154";
      } else {
        fill = v < 0.5 ? "#384152" : v < 0.82 ? "#2c3342" : "#4a4338";
      }

      // Тень под каждым гонтом
      ctx.fillStyle = "rgba(8,6,12,0.55)";
      ctx.fillRect(sx, sy + sh - 2, sw, 3.2);

      // Закруглённый нижний край черепички
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + sw, sy);
      ctx.lineTo(sx + sw, sy + sh - 3.5);
      ctx.quadraticCurveTo(sx + sw * 0.5, sy + sh + 1.5, sx, sy + sh - 3.5);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();

      // Лунный блик на верхней грани верхних рядов
      if (r <= 2 && rng() < 0.55) {
        ctx.strokeStyle = "rgba(186,214,255,0.24)";
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(sx + 2, sy + 1.4);
        ctx.lineTo(sx + sw - 2, sy + 1.4);
        ctx.stroke();
      }

      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.stroke();
    }
  }
  ctx.restore();

  // Внешний контур крыши и конёк
  ctx.beginPath();
  ctx.moveTo(xL + slant, yTop);
  ctx.quadraticCurveTo((xL + xR) * 0.5, yTop + (lvl === 0 ? 7 : 3), xR - slant, yTop);
  ctx.lineTo(xR, yBot);
  ctx.lineTo(xL, yBot);
  ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.0;
  ctx.stroke();

  // Золочёный/кованый конёк на Ур. 3–4
  if (lvl >= 3) {
    ctx.strokeStyle = lvl === 4 ? "#f5c556" : "#b89352";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(xL + slant, yTop + 1);
    ctx.quadraticCurveTo((xL + xR) * 0.5, yTop + 4, xR - slant, yTop + 1);
    ctx.stroke();

    // Кованый гребень с крестиками вдоль конька
    ctx.strokeStyle = lvl === 4 ? "#ffe494" : "#9c855e";
    ctx.lineWidth = 1.6;
    for (let kx = xL + slant + 16; kx < xR - slant - 14; kx += 22) {
      ctx.beginPath();
      ctx.moveTo(kx, yTop + 1);
      ctx.lineTo(kx, yTop - 10);
      ctx.moveTo(kx - 4, yTop - 6);
      ctx.lineTo(kx + 4, yTop - 6);
      ctx.stroke();
    }
  }

  // На Ур. 0 — торчащие обломки стропил в проломе крыши
  if (lvl === 0) {
    const cx = (xL + xR) * 0.5;
    ctx.save();
    ctx.fillStyle = "#3a2419";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 26, yTop + 56);
    ctx.lineTo(cx - 6, yTop - 16);
    ctx.lineTo(cx + 2, yTop - 13);
    ctx.lineTo(cx - 17, yTop + 58);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + 22, yTop + 52);
    ctx.lineTo(cx + 6, yTop - 12);
    ctx.lineTo(cx + 15, yTop - 14);
    ctx.lineTo(cx + 31, yTop + 50);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

function drawArchWindow(ctx, cx, cy, w, h, lit, boarded, rng) {
  const hw = w * 0.5;
  const archY = cy - h * 0.14;
  ctx.save();
  // Глубокий каменный откос
  ctx.beginPath();
  ctx.moveTo(cx - hw - 5, cy + h * 0.5 + 3);
  ctx.lineTo(cx - hw - 5, archY);
  ctx.arc(cx, archY, hw + 5, Math.PI, 0);
  ctx.lineTo(cx + hw + 5, cy + h * 0.5 + 3);
  ctx.closePath();
  ctx.fillStyle = "#16131f";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Само окно
  ctx.beginPath();
  ctx.moveTo(cx - hw, cy + h * 0.5);
  ctx.lineTo(cx - hw, archY);
  ctx.arc(cx, archY, hw, Math.PI, 0);
  ctx.lineTo(cx + hw, cy + h * 0.5);
  ctx.closePath();

  if (lit) {
    const wg = ctx.createRadialGradient(cx, cy + 4, 3, cx, cy, h * 0.72);
    wg.addColorStop(0, "#fff8d1");
    wg.addColorStop(0.45, "#f9b842");
    wg.addColorStop(1, "#8c3d12");
    ctx.fillStyle = wg;
  } else {
    const wg = ctx.createLinearGradient(0, cy - h * 0.5, 0, cy + h * 0.5);
    wg.addColorStop(0, "#121728");
    wg.addColorStop(1, "#080912");
    ctx.fillStyle = wg;
  }
  ctx.fill();

  // Переплёт (свинцовая расстекловка)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(cx, archY - hw); ctx.lineTo(cx, cy + h * 0.5);
  ctx.moveTo(cx - hw, cy + 3); ctx.lineTo(cx + hw, cy + 3);
  ctx.moveTo(cx - hw * 0.72, archY - hw * 0.68); ctx.lineTo(cx + hw * 0.72, cy + h * 0.45);
  ctx.moveTo(cx + hw * 0.72, archY - hw * 0.68); ctx.lineTo(cx - hw * 0.72, cy + h * 0.45);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - hw, cy + h * 0.5);
  ctx.lineTo(cx - hw, archY);
  ctx.arc(cx, archY, hw, Math.PI, 0);
  ctx.lineTo(cx + hw, cy + h * 0.5);
  ctx.closePath();
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Подоконник
  drawStone(ctx, cx - hw - 8, cy + h * 0.5, w + 16, 8, rng, "#524c5c", "#262230", 0.1, true);

  // Заколоченные доски на Ур. 0
  if (boarded) {
    ctx.save();
    ctx.translate(cx, cy + 4);
    ctx.rotate(-0.18);
    drawWoodPlank(ctx, -hw - 8, -9, w + 16, 8, "#4f3220", "#26160e", rng);
    ctx.rotate(0.38);
    drawWoodPlank(ctx, -hw - 8, 2, w + 16, 8, "#452b1b", "#20120b", rng);
    ctx.restore();
  }
  ctx.restore();
}

function drawBarrel(ctx, x, y, r, h, rng) {
  ctx.save();
  ctx.translate(x, y);
  // Тень под бочкой
  ctx.fillStyle = "rgba(6,5,10,0.68)";
  ctx.beginPath();
  ctx.ellipse(2, h * 0.48, r * 1.25, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-r * 0.84, -h * 0.5);
  ctx.quadraticCurveTo(-r * 1.14, 0, -r * 0.84, h * 0.5);
  ctx.lineTo(r * 0.84, h * 0.5);
  ctx.quadraticCurveTo(r * 1.14, 0, r * 0.84, -h * 0.5);
  ctx.closePath();
  const bg = ctx.createLinearGradient(-r, 0, r, 0);
  bg.addColorStop(0, "#704628");
  bg.addColorStop(0.45, "#4d2f1a");
  bg.addColorStop(1, "#22130a");
  ctx.fillStyle = bg;
  ctx.fill();

  // Клёпки
  ctx.strokeStyle = "rgba(8,5,10,0.65)";
  ctx.lineWidth = 1.2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * r * 0.44, -h * 0.48);
    ctx.quadraticCurveTo(i * r * 0.58, 0, i * r * 0.44, h * 0.48);
    ctx.stroke();
  }

  // Железные обручи
  ctx.strokeStyle = "#4b5563";
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(-r * 0.96, -h * 0.25); ctx.quadraticCurveTo(0, -h * 0.16, r * 0.96, -h * 0.25);
  ctx.moveTo(-r * 0.96, h * 0.24); ctx.quadraticCurveTo(0, h * 0.32, r * 0.96, h * 0.24);
  ctx.stroke();

  // Верхняя крышка
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.5, r * 0.84, 4.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#593821";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Внешний контур
  ctx.beginPath();
  ctx.moveTo(-r * 0.84, -h * 0.5);
  ctx.quadraticCurveTo(-r * 1.14, 0, -r * 0.84, h * 0.5);
  ctx.lineTo(r * 0.84, h * 0.5);
  ctx.quadraticCurveTo(r * 1.14, 0, r * 0.84, -h * 0.5);
  ctx.stroke();
  ctx.restore();
}

function drawRoseWindow(ctx, cx, cy, R) {
  ctx.save();
  ctx.translate(cx, cy);
  // Каменное резное кольцо
  ctx.beginPath();
  ctx.arc(0, 0, R + 6, 0, Math.PI * 2);
  ctx.fillStyle = "#2b2738";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  const segColors = ["#e11d48", "#f59e0b", "#38bdf8", "#8b5cf6", "#ef4444", "#fbbf24", "#22d3ee", "#a855f7", "#f43f5e", "#f59e0b", "#60a5fa", "#c084fc"];
  for (let i = 0; i < 12; i++) {
    const a0 = (i * Math.PI * 2) / 12;
    const a1 = ((i + 1) * Math.PI * 2) / 12;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R, a0, a1);
    ctx.closePath();
    ctx.fillStyle = segColors[i];
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Внутренний золотой круг и символ d6
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = "#fef3c7";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Изометрический шестиугольник-кубик d6 в центре витража
  const dr = R * 0.34;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    const px = Math.cos(a) * dr;
    const py = Math.sin(a) * dr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = "#f59e0b";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * dr, Math.sin(a) * dr);
  }
  ctx.stroke();
  ctx.restore();
}

function drawStaticExterior(ctx, lvl) {
  const rng = mulberry32(4207 + lvl * 131);

  // 1. НОЧНОЕ НЕБО + СЛОИСТЫЕ ОБЛАКА + ЛУНА
  const skyG = ctx.createLinearGradient(0, 0, 0, 560);
  if (lvl === 0) {
    skyG.addColorStop(0, "#05070e");
    skyG.addColorStop(0.55, "#0d1322");
    skyG.addColorStop(1, "#181d2b");
  } else if (lvl <= 2) {
    skyG.addColorStop(0, "#060814");
    skyG.addColorStop(0.55, "#11172b");
    skyG.addColorStop(1, "#1e2030");
  } else {
    skyG.addColorStop(0, "#08091a");
    skyG.addColorStop(0.5, "#171836");
    skyG.addColorStop(1, "#2a2038");
  }
  ctx.fillStyle = skyG;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  // Звёзды
  for (let i = 0; i < 62; i++) {
    const sx = rng() * SCENE_W;
    const sy = rng() * 340;
    const sr = 0.6 + rng() * 1.4;
    ctx.fillStyle = `rgba(226, 238, 255, ${(0.22 + rng() * 0.55).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Облака на небе
  ctx.fillStyle = "rgba(26, 34, 58, 0.34)";
  for (let i = 0; i < 6; i++) {
    const cx = 60 + i * 95 + (rng() - 0.5) * 35;
    const cy = 92 + (i % 3) * 38 + (rng() - 0.5) * 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 78 + rng() * 44, 15 + rng() * 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Лунный серп справа сверху (высокий контраст)
  const mx = 472, my = 126;
  const mGlow = ctx.createRadialGradient(mx, my, 12, mx, my, 118);
  mGlow.addColorStop(0, "rgba(210, 228, 255, 0.22)");
  mGlow.addColorStop(0.55, "rgba(125, 162, 232, 0.07)");
  mGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = mGlow;
  ctx.beginPath();
  ctx.arc(mx, my, 118, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(mx, my, 34, 0, Math.PI * 2);
  ctx.fillStyle = "#dce6f5";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx - 12, my - 5, 30, 0, Math.PI * 2);
  ctx.fillStyle = lvl === 0 ? "#080c17" : "#0b0f21";
  ctx.fill();
  ctx.restore();

  // 2. ЦЕЛЬНЫЕ ДАЛЬНИЕ СКАЛЫ И КОРЯВЫЕ СИЛУЭТЫ ДЕРЕВЬЕВ ПО БОКАМ (БЕЗ АРТЕФАКТОВ!)
  ctx.fillStyle = "#0a0c16";
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(0, 390);
  ctx.lineTo(68, 354);
  ctx.lineTo(132, 412);
  ctx.lineTo(240, 446);
  ctx.lineTo(395, 438);
  ctx.lineTo(488, 384);
  ctx.lineTo(548, 342);
  ctx.lineTo(600, 376);
  ctx.lineTo(600, 560);
  ctx.closePath();
  ctx.fill();

  // Силуэты мрачных корявых деревьев на заднем плане слева и справа
  function drawDeadTree(tx, ty, scale, flip) {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(scale * flip, scale);
    ctx.fillStyle = "#070810";
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.quadraticCurveTo(-7, -64, -3, -128);
    ctx.lineTo(4, -128);
    ctx.quadraticCurveTo(8, -64, 12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#070810";
    ctx.lineCap = "round";
    [[-2, -96, -42, -138, 6], [2, -108, 38, -148, 5], [-1, -68, -36, -98, 5], [3, -78, 34, -104, 4.5]].forEach(([x0, y0, x1, y1, lw]) => {
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5, y0 - 8, x1, y1);
      ctx.stroke();
    });
    ctx.restore();
  }
  drawDeadTree(46, 535, 1.05, 1);
  drawDeadTree(556, 535, 1.08, -1);

  // 3. КАМЕННАЯ ПЛОЩАДЬ И ВЕЕРНАЯ БРУСЧАТКА НА ПЕРЕДНЕМ ПЛАНЕ
  const groundY = 532;
  const gBase = ctx.createLinearGradient(0, groundY, 0, SCENE_H);
  gBase.addColorStop(0, "#1c1926");
  gBase.addColorStop(0.55, "#110f18");
  gBase.addColorStop(1, "#07060b");
  ctx.fillStyle = gBase;
  ctx.fillRect(0, groundY, SCENE_W, SCENE_H - groundY);

  // Кладка перспективной брусчатки рядами
  for (let r = 0; r < 11; r++) {
    const ry = groundY + r * 20.5;
    const rh = 19.5 + r * 0.9;
    const cols = 13 - Math.floor(r * 0.35);
    const cw = (SCENE_W + 40) / cols;
    for (let c = 0; c < cols; c++) {
      const cx = -20 + c * cw + (r % 2 ? cw * 0.45 : 0);
      const distCenter = Math.abs(cx + cw * 0.5 - 295);
      const warm = lvl >= 1 && distCenter < 130 && r < 6;
      const cTop = warm ? "#4c392f" : "#2f2c3c";
      const cBot = warm ? "#261b18" : "#15131f";
      drawStone(ctx, cx, ry, cw - 1.5, rh, rng, cTop, cBot, lvl === 0 ? 0.38 : 0.16, r === 0);
    }
  }

  // Тёмные влажные лужи на площади перед крыльцом (в них отражается свет окон!)
  const puddles = [
    { x: 205, y: 608, rx: 52, ry: 12 },
    { x: 382, y: 626, rx: 46, ry: 10.5 }
  ];
  puddles.forEach((p) => {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    const pg = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.rx);
    pg.addColorStop(0, lvl >= 1 ? "rgba(76, 56, 42, 0.85)" : "rgba(22, 34, 58, 0.85)");
    pg.addColorStop(1, "rgba(10, 12, 20, 0.92)");
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 178, 224, 0.25)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  });

  // 4. КОРПУС ТАВЕРНЫ В 3/4 ПЕРСПЕКТИВЕ (Фронт + Правая боковая стена)
  const frontL = 164;
  const frontR = 426;
  const sideR = 502;
  const baseY = 542;
  const f1H = 122;
  const f1Top = baseY - f1H;

  // Глубокая контактная тень здания на площади
  ctx.fillStyle = "rgba(5, 4, 9, 0.78)";
  ctx.beginPath();
  ctx.ellipse(322, baseY + 12, 198, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- [4A] КОЛОКОЛЬНЯ СЛЕВА (только на Ур. 4 — Зал Героев!) ---
  if (lvl >= 4) {
    const tL = 88, tR = 170, tTop = 258;
    // Каменный ствол башни
    ctx.fillStyle = "#100e17";
    ctx.fillRect(tL, tTop, tR - tL, baseY - tTop);
    for (let ry = tTop; ry < baseY; ry += 20) {
      const shift = Math.floor((ry - tTop) / 20) % 2 ? 12 : 0;
      for (let rx = tL - shift; rx < tR; rx += 26) {
        const bx = Math.max(tL, rx);
        const bw = Math.min(tR, rx + 26) - bx;
        if (bw > 5) drawStone(ctx, bx, ry, bw, 20, rng, "#4a4559", "#242030", 0.14);
      }
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.strokeRect(tL, tTop, tR - tL, baseY - tTop);

    // Арочная ниша колокола наверху башни
    ctx.beginPath();
    ctx.moveTo(tL + 16, tTop + 62);
    ctx.lineTo(tL + 16, tTop + 26);
    ctx.arc((tL + tR) * 0.5, tTop + 26, 25, Math.PI, 0);
    ctx.lineTo(tR - 16, tTop + 62);
    ctx.closePath();
    ctx.fillStyle = "#09070f";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Башенные часы с римскими рисками
    const clkX = (tL + tR) * 0.5, clkY = tTop + 98;
    ctx.beginPath();
    ctx.arc(clkX, clkY, 21, 0, Math.PI * 2);
    ctx.fillStyle = "#f2e5c6";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.0;
    ctx.stroke();
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(clkX + Math.cos(a) * 14, clkY + Math.sin(a) * 14);
      ctx.lineTo(clkX + Math.cos(a) * 18, clkY + Math.sin(a) * 18);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(clkX, clkY); ctx.lineTo(clkX, clkY - 12);
    ctx.moveTo(clkX, clkY); ctx.lineTo(clkX + 8, clkY + 4);
    ctx.stroke();

    // Узкое светящееся окошко ниже часов
    drawArchWindow(ctx, clkX, tTop + 162, 24, 38, true, false, rng);

    // Высокий конусный багровый шпиль с флюгером
    const spX = (tL + tR) * 0.5;
    ctx.beginPath();
    ctx.moveTo(spX, tTop - 104);
    ctx.lineTo(tR + 12, tTop + 6);
    ctx.lineTo(tL - 12, tTop + 6);
    ctx.closePath();
    const spG = ctx.createLinearGradient(tL, tTop - 104, tR, tTop + 6);
    spG.addColorStop(0, "#7f2336");
    spG.addColorStop(0.55, "#4c1522");
    spG.addColorStop(1, "#220a12");
    ctx.fillStyle = spG;
    ctx.fill();
    // Полосы черепицы на шпиле
    ctx.strokeStyle = "rgba(8,6,12,0.58)";
    ctx.lineWidth = 1.4;
    for (let sy = tTop - 76; sy < tTop; sy += 15) {
      const frac = (sy - (tTop - 104)) / 110;
      ctx.beginPath();
      ctx.moveTo(spX - 52 * frac, sy);
      ctx.lineTo(spX + 52 * frac, sy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(spX, tTop - 104);
    ctx.lineTo(tR + 12, tTop + 6);
    ctx.lineTo(tL - 12, tTop + 6);
    ctx.closePath();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Золотой шпиль и флажок
    ctx.strokeStyle = "#f5c556";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(spX, tTop - 104);
    ctx.lineTo(spX, tTop - 134);
    ctx.stroke();
    ctx.fillStyle = "#d97706";
    ctx.beginPath();
    ctx.moveTo(spX, tTop - 132);
    ctx.lineTo(spX + 18, tTop - 125);
    ctx.lineTo(spX, tTop - 118);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Плющ на стене башни
    ctx.fillStyle = "#2b4d24";
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.ellipse(tL + 6 + (i % 3) * 8, tTop + 124 + i * 11, 5, 3.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- [4B] ПЕРВЫЙ ЭТАЖ (каменный, 3/4 перспектива) ---
  // Фронтальная каменная стена
  ctx.fillStyle = "#0e0c14";
  ctx.fillRect(frontL, f1Top, frontR - frontL, f1H);
  for (let ry = f1Top; ry < baseY; ry += 20) {
    const shift = Math.floor((ry - f1Top) / 20) % 2 ? 15 : 0;
    for (let rx = frontL - shift; rx < frontR; rx += 32) {
      const bx = Math.max(frontL, rx);
      const bw = Math.min(frontR, rx + 32) - bx;
      if (bw > 6) {
        drawStone(ctx, bx, ry, bw, 20, rng,
          lvl >= 3 ? "#544c5c" : "#444052",
          lvl >= 3 ? "#27222e" : "#1f1c29",
          lvl === 0 ? 0.36 : 0.14);
      }
    }
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.strokeRect(frontL, f1Top, frontR - frontL, f1H);

  // Правая боковая стена в 3/4 перспективе (уходит вверх-вправо)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(frontR, f1Top);
  ctx.lineTo(sideR, f1Top - 22);
  ctx.lineTo(sideR, baseY - 22);
  ctx.lineTo(frontR, baseY);
  ctx.closePath();
  ctx.fillStyle = "#0b0910";
  ctx.fill();
  ctx.clip();
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 4; c++) {
      const t0 = c / 4;
      const sx = frontR + t0 * (sideR - frontR);
      const sy = f1Top + r * 20 - t0 * 22;
      drawStone(ctx, sx, sy, 22, 19, rng, "#322d3e", "#16131f", lvl === 0 ? 0.35 : 0.14);
    }
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(frontR, f1Top);
  ctx.lineTo(sideR, f1Top - 22);
  ctx.lineTo(sideR, baseY - 22);
  ctx.lineTo(frontR, baseY);
  ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Угловой каменный руст на стыке стен
  for (let ry = f1Top + 4; ry < baseY - 6; ry += 24) {
    drawStone(ctx, frontL - 4, ry, 18, 22, rng, "#5e5768", "#2a2534", 0.08, true);
    drawStone(ctx, frontR - 14, ry, 18, 22, rng, "#4a4354", "#211d29", 0.08);
  }

  // --- [4C] ЦЕНТРАЛЬНЫЙ 11-КЛИНЧАТЫЙ КАМЕННЫЙ ПОРТАЛ + ДУБОВАЯ ДВЕРЬ + КРЫЛЬЦО ---
  const doorCX = (frontL + frontR) * 0.5;
  const doorW = 62, doorH = 82;
  const doorArchY = baseY - doorH + 26;

  // 11 радиальных клинчатых камней портала (главный акцент входа!)
  for (let i = 0; i < 11; i++) {
    const a0 = Math.PI + (i / 11) * Math.PI;
    const a1 = Math.PI + ((i + 1) / 11) * Math.PI;
    const rIn = doorW * 0.5 + 1;
    const rOut = doorW * 0.5 + (i === 5 ? 16 : 12.5);
    ctx.beginPath();
    ctx.arc(doorCX, doorArchY, rOut, a0, a1);
    ctx.arc(doorCX, doorArchY, rIn, a1, a0, true);
    ctx.closePath();
    const vg = ctx.createLinearGradient(0, doorArchY - rOut, 0, doorArchY);
    vg.addColorStop(0, i === 5 ? "#7a7086" : "#5e576b");
    vg.addColorStop(1, "#2a2534");
    ctx.fillStyle = vg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.stroke();
  }
  // Замковый знак d6 на центральном клинчатом камне
  ctx.fillStyle = lvl >= 3 ? "#f5c556" : "#94a3b8";
  ctx.beginPath();
  ctx.arc(doorCX, doorArchY - doorW * 0.5 - 8, 3.0, 0, Math.PI * 2);
  ctx.fill();

  // Массивная дубовая дверь с коваными петлями и кольцом
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(doorCX - doorW * 0.5, baseY);
  ctx.lineTo(doorCX - doorW * 0.5, doorArchY);
  ctx.arc(doorCX, doorArchY, doorW * 0.5, Math.PI, 0);
  ctx.lineTo(doorCX + doorW * 0.5, baseY);
  ctx.closePath();
  ctx.fillStyle = "#3a2214";
  ctx.fill();
  ctx.clip();
  for (let px = doorCX - doorW * 0.5; px < doorCX + doorW * 0.5; px += 12.5) {
    drawWoodPlank(ctx, px, doorArchY - doorW * 0.5, 12.5, doorH + 10, "#5e3820", "#29160d", rng, true);
  }
  // Кованые железные полосы
  ctx.fillStyle = "#222633";
  ctx.fillRect(doorCX - doorW * 0.5, doorArchY + 8, doorW, 6);
  ctx.fillRect(doorCX - doorW * 0.5, baseY - 22, doorW, 6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(doorCX - doorW * 0.5, doorArchY + 8, doorW, 6);
  ctx.strokeRect(doorCX - doorW * 0.5, baseY - 22, doorW, 6);
  ctx.restore();

  // Внешний контур двери и кольцо-ручка
  ctx.beginPath();
  ctx.moveTo(doorCX - doorW * 0.5, baseY);
  ctx.lineTo(doorCX - doorW * 0.5, doorArchY);
  ctx.arc(doorCX, doorArchY, doorW * 0.5, Math.PI, 0);
  ctx.lineTo(doorCX + doorW * 0.5, baseY);
  ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.strokeStyle = lvl >= 3 ? "#f5c556" : "#9ca3af";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(doorCX + 16, baseY - 34, 5.5, 0, Math.PI * 2);
  ctx.stroke();

  // На Ур. 0 дверь заколочена крест-накрест
  if (lvl === 0) {
    ctx.save();
    ctx.translate(doorCX, baseY - 38);
    ctx.rotate(-0.22);
    drawWoodPlank(ctx, -40, -10, 80, 9, "#4d301d", "#24140c", rng);
    ctx.rotate(0.42);
    drawWoodPlank(ctx, -40, 2, 80, 9, "#432818", "#1e100a", rng);
    ctx.restore();
  }

  // Навес-козырёк над входом на Ур. 3–4
  if (lvl >= 3) {
    drawShingleRoof(ctx, doorCX - 54, doorCX + 54, f1Top - 6, f1Top + 18, 12, lvl, rng);
  }

  // Каменные ступени крыльца
  drawStone(ctx, doorCX - 48, baseY - 2, 96, 11, rng, "#5e5768", "#2b2636", 0.08, true);
  drawStone(ctx, doorCX - 58, baseY + 9, 116, 12, rng, "#4e4859", "#211d2a", 0.14, true);

  // Два арочных окна первого этажа
  drawArchWindow(ctx, frontL + 46, baseY - 54, 36, 48, lvl >= 1, lvl === 0, rng);
  drawArchWindow(ctx, frontR - 46, baseY - 54, 36, 48, lvl >= 1, lvl === 0, rng);

  // Кованый фонарь справа у входа (на Ур. 1+)
  if (lvl >= 1) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(doorCX + 38, f1Top + 42);
    ctx.lineTo(doorCX + 52, f1Top + 42);
    ctx.lineTo(doorCX + 52, f1Top + 49);
    ctx.stroke();
    ctx.fillStyle = "#ffe58a";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.fillRect(doorCX + 46, f1Top + 49, 12, 16);
    ctx.strokeRect(doorCX + 46, f1Top + 49, 12, 16);
  }

  // --- [4D] ВТОРОЙ ФАХВЕРКОВЫЙ ЭТАЖ (на Ур. 2–4!) ---
  let roofBaseY = f1Top + 4;
  if (lvl >= 2) {
    const f2L = frontL - 10;
    const f2R = frontR + 10;
    const f2SideR = sideR + 8;
    const f2H = 104;
    const f2Top = f1Top - f2H;
    roofBaseY = f2Top + 4;

    // Резные деревянные кронштейны, держащие нависающий второй этаж
    for (let kx = frontL + 16; kx < frontR; kx += 48) {
      ctx.fillStyle = "#3a2316";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(kx - 5, f1Top);
      ctx.lineTo(kx + 5, f1Top);
      ctx.lineTo(kx + 3, f1Top + 14);
      ctx.lineTo(kx - 5, f1Top + 10);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Фронтальная штукатурная стена 2-го этажа
    const stG = ctx.createLinearGradient(0, f2Top, 0, f1Top);
    stG.addColorStop(0, lvl >= 4 ? "#8d7c64" : "#786854");
    stG.addColorStop(1, "#45392f");
    ctx.fillStyle = stG;
    ctx.fillRect(f2L, f2Top, f2R - f2L, f2H);

    // Гравюрная диагональная фактура штукатурки
    ctx.strokeStyle = "rgba(8,6,12,0.16)";
    ctx.lineWidth = 1.0;
    for (let hx = f2L - 40; hx < f2R + 40; hx += 12) {
      ctx.beginPath();
      ctx.moveTo(hx, f2Top);
      ctx.lineTo(hx + 34, f1Top);
      ctx.stroke();
    }

    // Правая стена 2-го этажа в 3/4 перспективе
    ctx.beginPath();
    ctx.moveTo(f2R, f2Top);
    ctx.lineTo(f2SideR, f2Top - 22);
    ctx.lineTo(f2SideR, f1Top - 22);
    ctx.lineTo(f2R, f1Top);
    ctx.closePath();
    ctx.fillStyle = "#4c3e33";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Фахверковые дубовые балки (вертикальные, горизонтальные и косые раскосы)
    drawWoodPlank(ctx, f2L, f2Top, f2R - f2L, 10, "#54341e", "#2b190e", rng);
    drawWoodPlank(ctx, f2L, f1Top - 10, f2R - f2L, 10, "#4f301c", "#26150c", rng);
    [f2L, f2L + 92, f2R - 102, f2R - 10].forEach((bx) => {
      drawWoodPlank(ctx, bx, f2Top, 10, f2H, "#52331e", "#26150c", rng, true);
    });

    // Косые раскосы
    ctx.strokeStyle = "#3a2214";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(f2L + 8, f1Top - 10); ctx.lineTo(f2L + 42, f2Top + 10);
    ctx.moveTo(f2R - 8, f1Top - 10); ctx.lineTo(f2R - 42, f2Top + 10);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.strokeRect(f2L, f2Top, f2R - f2L, f2H);

    // Два окна второго этажа со ставнями
    const drawShutterWin = (wx, wy) => {
      drawWoodPlank(ctx, wx - 33, wy - 18, 13, 38, "#52321d", "#29170d", rng, true);
      drawWoodPlank(ctx, wx + 20, wy - 18, 13, 38, "#52321d", "#29170d", rng, true);
      drawArchWindow(ctx, wx, wy, 36, 40, true, false, rng);
    };
    drawShutterWin(f2L + 50, f2Top + 52);
    drawShutterWin(f2R - 50, f2Top + 52);

    // Багрово-золотые парадные знамёна на Ур. 4
    if (lvl >= 4) {
      [f2L + 10, f2R - 26].forEach((bx) => {
        ctx.beginPath();
        ctx.moveTo(bx, f2Top + 12);
        ctx.lineTo(bx + 18, f2Top + 12);
        ctx.lineTo(bx + 18, f1Top + 52);
        ctx.lineTo(bx + 9, f1Top + 66);
        ctx.lineTo(bx, f1Top + 52);
        ctx.closePath();
        const flG = ctx.createLinearGradient(0, f2Top + 12, 0, f1Top + 66);
        flG.addColorStop(0, "#b91c1c");
        flG.addColorStop(1, "#5c0e14");
        ctx.fillStyle = flG;
        ctx.fill();
        ctx.strokeStyle = "#f5c556";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.stroke();
      });
    }
  }

  // --- [4E] КАМЕННЫЕ ДЫМОХОДЫ ЗА КРЫШЕЙ (на Ур. 1+) ---
  if (lvl >= 1) {
    const drawChimney = (cx, cy, w, h) => {
      ctx.fillStyle = "#120f1a";
      ctx.fillRect(cx, cy, w, h);
      for (let ry = cy; ry < cy + h; ry += 12) {
        drawStone(ctx, cx, ry, w, 12, rng, "#524c5c", "#24202e", 0.08);
      }
      drawStone(ctx, cx - 5, cy - 8, w + 10, 9, rng, "#686076", "#2e2938", 0.05, true);
    };
    drawChimney(372, roofBaseY - 128, 30, 74);
    if (lvl >= 4) drawChimney(428, roofBaseY - 118, 26, 66);
  }

  // --- [4F] ОСНОВНАЯ ДВУСКАТНАЯ ЧЕРЕПИЧНАЯ КРЫША + ПРАВЫЙ ФРОНТОН ---
  const roofH = lvl >= 2 ? 126 : 114;
  const roofL = lvl >= 2 ? frontL - 22 : frontL - 14;
  const roofR = lvl >= 2 ? frontR + 22 : frontR + 14;
  const roofTop = roofBaseY - roofH;

  // Боковой (правый) фронтон крыши в 3/4 перспективе
  ctx.beginPath();
  ctx.moveTo(roofR - 30, roofTop);
  ctx.lineTo(sideR + 14, roofBaseY - 22);
  ctx.lineTo(roofR, roofBaseY);
  ctx.closePath();
  ctx.fillStyle = "#161320";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  drawShingleRoof(ctx, roofL, roofR, roofTop, roofBaseY, 32, lvl, rng);

  // --- [4G] ЦЕНТРАЛЬНЫЙ ФРОНТОН-ЭРКЕР (Ур. 3) И ВИТРАЖ-РОЗА (Ур. 4) ---
  if (lvl >= 3) {
    const gW = lvl === 4 ? 146 : 108;
    const gL = doorCX - gW * 0.5;
    const gR = doorCX + gW * 0.5;
    const gPeakY = roofTop - (lvl === 4 ? 22 : 6);
    const gBaseY = roofBaseY + 2;

    ctx.beginPath();
    ctx.moveTo(doorCX, gPeakY);
    ctx.lineTo(gR, gPeakY + 52);
    ctx.lineTo(gR, gBaseY);
    ctx.lineTo(gL, gBaseY);
    ctx.lineTo(gL, gPeakY + 52);
    ctx.closePath();
    const gbG = ctx.createLinearGradient(0, gPeakY, 0, gBaseY);
    gbG.addColorStop(0, "#5c5368");
    gbG.addColorStop(1, "#2a2536");
    ctx.fillStyle = gbG;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.0;
    ctx.stroke();

    // Золотистая накладка фронтона
    ctx.strokeStyle = lvl === 4 ? "#f5c556" : "#b89352";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(gL - 6, gPeakY + 56);
    ctx.lineTo(doorCX, gPeakY);
    ctx.lineTo(gR + 6, gPeakY + 56);
    ctx.stroke();

    if (lvl === 4) {
      drawRoseWindow(ctx, doorCX, gPeakY + 72, 39);
    } else {
      drawArchWindow(ctx, doorCX, gPeakY + 72, 42, 52, true, false, rng);
    }
  }

  // --- [4H] ДЕТАЛИ ДВОРА: БОЧКИ, КОЗЛЫ/ОГРАДА, КОШКА/ВОРОН ---
  if (lvl === 0) {
    // Покосившийся ящик/бочка и сломанная ограда
    drawBarrel(ctx, 444, 540, 17, 36, rng);
  } else {
    drawBarrel(ctx, 134, 542, 16, 36, rng);
    drawBarrel(ctx, 456, 538, 17, 38, rng);
    if (lvl >= 3) drawBarrel(ctx, 484, 544, 15, 34, rng);
  }

  // Низкая деревянная коновязь слева на переднем плане
  drawWoodPlank(ctx, 64, 570, 9, 44, "#4a2e1c", "#21120a", rng, true);
  drawWoodPlank(ctx, 140, 574, 9, 42, "#4a2e1c", "#21120a", rng, true);
  drawWoodPlank(ctx, 56, 576, 98, 7, "#5a3822", "#26160c", rng);

  // Мягкая виньетка по краям кадра (в статике!)
  const vig = ctx.createRadialGradient(SCENE_W * 0.5, SCENE_H * 0.48, 170, SCENE_W * 0.5, SCENE_H * 0.5, 470);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(4,3,8,0.68)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
}

export function createTavernExterior() {
  const glowAmber = makeGlowSprite(255, 178, 68);
  const glowRose  = makeGlowSprite(255, 198, 128);
  const glowSmoke = makeGlowSprite(196, 206, 228);

  let bakedCanvas = null;
  let bakedLvl = -1;

  // Капли дождя для Ур. 0–1 (плоский пул без аллокаций в кадре)
  const drops = [];
  for (let i = 0; i < 48; i++) {
    drops.push({ x: (i * 41) % SCENE_W, y: (i * 73) % SCENE_H, len: 12 + (i % 4) * 5, spd: 320 + (i % 5) * 35 });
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
    drawStaticExterior(ctx, lvl);
    bakedLvl = lvl;
  }

  function drawSignD6(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    // Кованый кронштейн
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(22, 0); ctx.lineTo(-16, 0);
    ctx.moveTo(22, 16); ctx.lineTo(4, 0);
    ctx.stroke();

    ctx.rotate(angle);
    // Золотая щит-вывеска
    ctx.beginPath();
    ctx.moveTo(-20, 6); ctx.lineTo(20, 6);
    ctx.lineTo(20, 38); ctx.lineTo(0, 50); ctx.lineTo(-20, 38);
    ctx.closePath();
    ctx.fillStyle = "#1c1522";
    ctx.fill();
    ctx.strokeStyle = "#f5c556";
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Кубик d6 на вывеске
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      const px = Math.cos(a) * 11;
      const py = 26 + Math.sin(a) * 11;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  return {
    w: SCENE_W,
    h: SCENE_H,

    draw(ctx, t, lvl = 0) {
      ensureBaked(lvl);
      ctx.drawImage(bakedCanvas, 0, 0, SCENE_W, SCENE_H);

      const flk = 0.88 + Math.sin(t * 7.2) * 0.07 + Math.sin(t * 15.1) * 0.04;

      // 1. Живое свечение окон, фонаря и отражения в лужах (0 shadowBlur!)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      if (lvl === 0) {
        ctx.globalAlpha = 0.32 * flk;
        ctx.drawImage(glowAmber, 160, 480, 72, 72);
      } else {
        ctx.globalAlpha = 0.42 * flk;
        ctx.drawImage(glowAmber, 152, 434, 116, 116);
        ctx.drawImage(glowAmber, 322, 434, 116, 116);
        // Свет фонаря у двери и тёплый разлив на ступенях
        ctx.globalAlpha = 0.56 * flk;
        ctx.drawImage(glowAmber, 294, 434, 108, 108);
        ctx.globalAlpha = 0.34 * flk;
        ctx.drawImage(glowAmber, 200, 498, 190, 128);

        if (lvl >= 2) {
          ctx.globalAlpha = 0.36 * flk;
          ctx.drawImage(glowAmber, 146, 314, 114, 114);
          ctx.drawImage(glowAmber, 330, 314, 114, 114);
        }
        if (lvl >= 4) {
          ctx.globalAlpha = 0.52 * (0.9 + Math.sin(t * 2.6) * 0.1);
          ctx.drawImage(glowRose, 208, 166, 174, 174);
        }

        // Дрожащие отражения в мокрых лужах
        ctx.globalAlpha = (0.28 + Math.sin(t * 4.5) * 0.06);
        ctx.drawImage(glowAmber, 164, 594, 82, 28);
        ctx.drawImage(glowAmber, 344, 613, 76, 26);
      }
      ctx.restore();

      // 2. Дым из дымохода (Ур. 1+)
      if (lvl >= 1) {
        const smokeTopY = lvl >= 2 ? 174 : 284;
        for (let i = 0; i < 6; i++) {
          const cyc = (t * 0.24 + i / 6) % 1;
          const sx = 387 + cyc * 34 + Math.sin(t * 1.5 + i) * 6;
          const sy = smokeTopY - cyc * 72;
          const sz = 22 + cyc * 38;
          ctx.save();
          ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.24;
          ctx.drawImage(glowSmoke, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
          ctx.restore();
        }
      }

      // 3. Качающаяся золотая вывеска d6 (Ур. 3–4) и бронзовый колокол (Ур. 4)
      if (lvl >= 3) {
        const signX = lvl === 4 ? 114 : 144;
        const signY = lvl === 4 ? 410 : 418;
        drawSignD6(ctx, signX, signY, Math.sin(t * 2.1) * 0.07);
      }
      if (lvl >= 4) {
        ctx.save();
        ctx.translate(129, 274);
        ctx.rotate(Math.sin(t * 1.6) * 0.08);
        ctx.fillStyle = "#d99b38";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-7, 0); ctx.lineTo(7, 0);
        ctx.quadraticCurveTo(10, 14, 15, 22);
        ctx.lineTo(-15, 22);
        ctx.quadraticCurveTo(-10, 14, -7, 0);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // 4. Косой дождь и круги в лужах (Ур. 0–1)
      if (lvl <= 1) {
        ctx.save();
        ctx.strokeStyle = lvl === 0 ? "rgba(176, 206, 245, 0.34)" : "rgba(176, 206, 245, 0.16)";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        const count = lvl === 0 ? 48 : 20;
        for (let i = 0; i < count; i++) {
          const d = drops[i];
          const py = (d.y + t * d.spd) % SCENE_H;
          const px = (d.x - py * 0.14 + SCENE_W * 2) % SCENE_W;
          ctx.moveTo(px, py);
          ctx.lineTo(px - d.len * 0.14, py + d.len);
        }
        ctx.stroke();

        // Круги от капель в лужах
        ctx.strokeStyle = "rgba(186, 214, 255, 0.32)";
        ctx.lineWidth = 1.1;
        for (let i = 0; i < 3; i++) {
          const p = (t * 0.9 + i * 0.33) % 1;
          const rx = (i === 0 ? 196 : i === 1 ? 218 : 378);
          const ry = (i === 2 ? 626 : 608);
          ctx.globalAlpha = (1 - p) * 0.55;
          ctx.beginPath();
          ctx.ellipse(rx, ry, 2 + p * 14, 0.8 + p * 3.8, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Тёмный силуэт ворона справа внизу с мигающим золотым глазом
      ctx.save();
      ctx.translate(486, 636);
      const headBob = Math.sin(t * 2.2) * 0.08;
      ctx.fillStyle = "#08070e";
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 9, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(-8, -7);
      ctx.rotate(headBob);
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-5, -1); ctx.lineTo(-13, 1); ctx.lineTo(-5, 3);
      ctx.closePath();
      ctx.fill();
      if ((t % 4.5) > 0.16) {
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(-2, -1, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
    },

    dispose() {
      if (bakedCanvas) {
        bakedCanvas.width = 1;
        bakedCanvas.height = 1;
        bakedCanvas = null;
      }
      glowAmber.width = 1; glowAmber.height = 1;
      glowRose.width = 1; glowRose.height = 1;
      glowSmoke.width = 1; glowSmoke.height = 1;
    }
  };
}
