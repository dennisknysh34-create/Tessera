import {
  INK, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, inkShape, drawInkHatch, drawRimStroke, drawGlowEye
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

// Геометрия 6 колонн настоящей полукруглой эллиптической ротонды (3/4 перспектива)
const ROTUNDA_CX = 300;
const ARC_CY = 502;
const ARC_RX = 224;
const ARC_RY = 46;
const COL_ANGLES = [
  Math.PI * 0.94,
  Math.PI * 0.76,
  Math.PI * 0.59,
  Math.PI * 0.41,
  Math.PI * 0.24,
  Math.PI * 0.06
];
const COL_WIDTHS = [40, 36, 34, 34, 36, 40];
const COL_TOPS = [322, 310, 302, 302, 310, 322];

function getColumns() {
  return COL_ANGLES.map((ang, i) => {
    const x = ROTUNDA_CX + Math.cos(ang) * ARC_RX;
    const baseY = ARC_CY - Math.sin(ang) * ARC_RY;
    return {
      idx: i,
      ang,
      x,
      baseY,
      topY: COL_TOPS[i],
      w: COL_WIDTHS[i],
      h: baseY - COL_TOPS[i]
    };
  });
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
  ctx.lineTo(x + cut, y + h - 2.6);
  ctx.lineTo(x + w - 3.2, y + h - 2.6);
  ctx.closePath();
  ctx.fill();

  if (rimTop || rng() < 0.34) {
    ctx.strokeStyle = rimTop ? "rgba(186,214,255,0.28)" : "rgba(255,224,180,0.14)";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x + cut + 1, y + 1.2);
    ctx.lineTo(x + w - cut - 1, y + 1.2);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(8,6,12,0.48)";
  ctx.lineWidth = 0.85;
  if (rng() < 0.5) {
    const sx = x + w * (0.2 + rng() * 0.45);
    const sy = y + h * (0.25 + rng() * 0.38);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + w * 0.16, sy + h * 0.22);
    ctx.stroke();
  }
  if (rng() < 0.2) {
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
    ctx.ellipse(x + w * (0.25 + rng() * 0.5), y + h * 0.88, 3.2 + rng() * 2.2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.75;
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

function drawWoodPlank(ctx, x, y, w, h, c1, c2, vertical = false) {
  const g = vertical
    ? ctx.createLinearGradient(x, y, x + w, y)
    : ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = "rgba(8,5,10,0.4)";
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
  ctx.lineWidth = 1.9;
  ctx.strokeRect(x, y, w, h);
}

// Скульптурный череп дракона на дубовом щите (Ур. 3–4)
function drawDragonTrophy(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  // Резной дубовый щит-медальон
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(30, -20);
  ctx.lineTo(26, 12);
  ctx.lineTo(0, 32);
  ctx.lineTo(-26, 12);
  ctx.lineTo(-30, -20);
  ctx.closePath();
  const sg = ctx.createLinearGradient(0, -34, 0, 32);
  sg.addColorStop(0, "#5c361d");
  sg.addColorStop(1, "#24130a");
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.strokeStyle = "#d9a23d";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Изогнутые костяные рога
  ctx.fillStyle = "#c9bca4";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-12, -16); ctx.quadraticCurveTo(-30, -36, -38, -22); ctx.quadraticCurveTo(-24, -18, -16, -6); ctx.closePath();
  ctx.moveTo(12, -16); ctx.quadraticCurveTo(30, -36, 38, -22); ctx.quadraticCurveTo(24, -18, 16, -6); ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Скульптурный череп со штриховкой
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(18, -12);
  ctx.lineTo(20, 4);
  ctx.lineTo(11, 18);
  ctx.lineTo(6, 26);
  ctx.lineTo(-6, 26);
  ctx.lineTo(-11, 18);
  ctx.lineTo(-20, 4);
  ctx.lineTo(-18, -12);
  ctx.closePath();
  const bg = ctx.createLinearGradient(0, -24, 0, 26);
  bg.addColorStop(0, "#ede2cb");
  bg.addColorStop(0.55, "#c4b69d");
  bg.addColorStop(1, "#706556");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.stroke();

  // Гребень и штриховка скул
  drawInkHatch(ctx, [
    [-14, -4, -9, 6], [14, -4, 9, 6], [-10, 12, -6, 20], [10, 12, 6, 20], [-2, -20, 2, -10]
  ], "rgba(18,14,12,0.52)", 1.15);

  // Глубокие глазницы
  ctx.fillStyle = "#08060c";
  ctx.beginPath();
  ctx.ellipse(-8, -3, 4.8, 3.0, 0.25, 0, Math.PI * 2);
  ctx.ellipse(8, -3, 4.8, 3.0, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Носовые щели и острые клыки
  ctx.beginPath();
  ctx.moveTo(-3, 8); ctx.lineTo(-1, 14); ctx.lineTo(-5, 13); ctx.closePath();
  ctx.moveTo(3, 8); ctx.lineTo(1, 14); ctx.lineTo(5, 13); ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#f7f0e0";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  [-6, -2, 2, 6].forEach((tx, idx) => {
    const h = idx === 0 || idx === 3 ? 6.5 : 4.5;
    ctx.beginPath();
    ctx.moveTo(tx - 1.5, 22);
    ctx.lineTo(tx, 22 + h);
    ctx.lineTo(tx + 1.5, 22);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  });
  ctx.restore();
}

// 3D каменная колонна ротонды (боковая теневая грань + светлый фасад + база + капитель)
function drawRotundaColumn(ctx, col, lvl, rng) {
  const { x, baseY, topY, w, idx } = col;
  const sideDir = idx < 3 ? 1 : -1;
  const faceW = w * 0.72;
  const sideW = w * 0.28;
  const fL = sideDir > 0 ? x - w * 0.5 : x - w * 0.5 + sideW;

  // Затенённая внутренняя боковая грань колонны (даёт объём кольца!)
  const sL = sideDir > 0 ? fL + faceW : x - w * 0.5;
  ctx.fillStyle = "#181522";
  ctx.beginPath();
  ctx.moveTo(sL, topY);
  ctx.lineTo(sL + sideW, topY + 6);
  ctx.lineTo(sL + sideW, baseY - 6);
  ctx.lineTo(sL, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Лицевая каменная кладка ствола
  fillClippedStone(
    ctx,
    (c) => c.rect(fL, topY, faceW, baseY - topY),
    fL, topY, fL + faceW, baseY, Math.max(18, faceW * 0.85), 22, rng,
    lvl >= 4 ? "#655d73" : "#565063",
    lvl >= 4 ? "#2e283a" : "#242030",
    lvl <= 2 ? 0.14 : 0.05
  );

  // Каменный цоколь внизу
  drawStone(ctx, x - w * 0.62, baseY - 14, w * 1.24, 15, rng, "#6c647a", "#2b2536", 0.08, true);

  // Резная капитель наверху
  drawStone(ctx, x - w * 0.66, topY - 8, w * 1.32, 14, rng, lvl >= 4 ? "#857c94" : "#6c6578", "#2d2738", 0.04, true);
  if (lvl >= 4) {
    ctx.strokeStyle = "#f5c556";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.62, topY + 4);
    ctx.lineTo(x + w * 0.62, topY + 4);
    ctx.stroke();
  }
}

// Каменная арка с радиальными клинчатыми камнями между колоннами cA и cB
function drawSpanArch(ctx, cA, cB, lvl, rng, isCenter) {
  const xL = cA.x + cA.w * 0.36;
  const xR = cB.x - cB.w * 0.36;
  const midX = (xL + xR) * 0.5;
  const span = Math.max(24, xR - xL);
  const rx = span * 0.52;
  const springY = Math.max(cA.topY, cB.topY) + (isCenter ? 54 : 62);
  const ry = isCenter ? 52 : 44;
  const archW = isCenter ? 16 : 13;

  // Каменная пазуха над аркой до нижнего края карниза
  const topY = Math.min(cA.topY, cB.topY) - 6;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(xL - 6, topY);
  ctx.lineTo(xR + 6, topY);
  ctx.lineTo(xR + 6, springY);
  ctx.ellipse(midX, springY, rx, ry, 0, 0, Math.PI, true);
  ctx.lineTo(xL - 6, springY);
  ctx.closePath();
  ctx.fillStyle = "#161220";
  ctx.fill();
  ctx.clip();
  for (let y = topY; y < springY; y += 16) {
    for (let x = xL - 10; x < xR + 10; x += 22) {
      drawStone(ctx, x, y, 22, 16, rng, "#4b4559", "#221e2b", 0.08);
    }
  }
  ctx.restore();

  // Клинчатые камни архивольта
  const stones = isCenter ? 9 : 7;
  for (let i = 0; i < stones; i++) {
    const a0 = Math.PI + (i / stones) * Math.PI;
    const a1 = Math.PI + ((i + 1) / stones) * Math.PI;
    const extra = isCenter && i === Math.floor(stones / 2) ? 4 : 0;
    ctx.beginPath();
    ctx.ellipse(midX, springY, rx + archW + extra, ry + archW + extra, 0, a0, a1);
    ctx.ellipse(midX, springY, rx, ry, 0, a1, a0, true);
    ctx.closePath();
    const vg = ctx.createLinearGradient(0, springY - ry - archW, 0, springY);
    vg.addColorStop(0, i === Math.floor(stones / 2) ? "#7d748c" : "#5e576c");
    vg.addColorStop(1, "#2a2434");
    ctx.fillStyle = vg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.stroke();
  }

  // Золотой замковый камень на центральной арке на Ур. 3–4
  if (isCenter && lvl >= 3) {
    ctx.fillStyle = "#f5c556";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(midX, springY - ry - 9, 4.0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
}

// Доска контрактов на 2 столбах с пергаментами и печатью
function drawContractBoard(ctx, x, y, lvl, rng) {
  ctx.save();
  ctx.translate(x, y);
  // Контактная тень
  ctx.fillStyle = "rgba(5,4,9,0.68)";
  ctx.beginPath(); ctx.ellipse(0, 42, 42, 8, 0, 0, Math.PI * 2); ctx.fill();

  // Столбы
  drawWoodPlank(ctx, -30, -18, 8, 60, "#4f301c", "#21120a", true);
  drawWoodPlank(ctx, 22, -18, 8, 60, "#4f301c", "#21120a", true);

  // Доска с рамкой
  drawWoodPlank(ctx, -38, -22, 76, 46, "#694126", "#2b180c", false);
  ctx.fillStyle = "#331e12";
  ctx.fillRect(-32, -16, 64, 34);
  ctx.strokeStyle = lvl >= 3 ? "#f5c556" : INK;
  ctx.lineWidth = lvl >= 3 ? 1.8 : 1.6;
  ctx.strokeRect(-32, -16, 64, 34);

  // 3 листа контрактов с красной сургучной печатью
  const papers = lvl === 1 ? [[-18, -10, 18, 22], [6, -8, 16, 20]] : [[-26, -11, 16, 22], [-7, -13, 17, 25], [13, -9, 15, 20]];
  papers.forEach(([px, py, pw, ph]) => {
    ctx.fillStyle = "#f2e5c6";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeRect(px, py, pw, ph);
    ctx.strokeStyle = "rgba(42,26,14,0.62)";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(px + 3, py + 6); ctx.lineTo(px + pw - 3, py + 6);
    ctx.moveTo(px + 3, py + 11); ctx.lineTo(px + pw - 4, py + 11);
    ctx.moveTo(px + 3, py + 16); ctx.lineTo(px + pw - 5, py + 16);
    ctx.stroke();
    // Сургучная печать
    ctx.fillStyle = "#b91c1c";
    ctx.beginPath(); ctx.arc(px + pw * 0.5, py + 2, 2.2, 0, Math.PI * 2); ctx.fill();
  });

  // Двускатный козырёк на Ур. 2–4
  if (lvl >= 2) {
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(44, -22);
    ctx.lineTo(-44, -22);
    ctx.closePath();
    ctx.fillStyle = lvl >= 4 ? "#475569" : "#4a2e1b";
    ctx.fill();
    ctx.strokeStyle = lvl >= 4 ? "#f5c556" : INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    if (lvl >= 3) {
      // Золотой герб d6 на козырьке
      ctx.fillStyle = "#fde68a";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, -34, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}

// Тренировочный манекен (деревянный на Ур. 1–2, в стальных латах на Ур. 3–4)
function drawDummy(ctx, x, y, armored) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(5,4,9,0.52)";
  ctx.beginPath(); ctx.ellipse(0, 26, 20, 6, 0, 0, Math.PI * 2); ctx.fill();

  // Опора и перекладина
  drawWoodPlank(ctx, -4, -30, 8, 56, "#5c3920", "#26160b", true);
  drawWoodPlank(ctx, -20, -14, 40, 7, "#5c3920", "#26160b", false);

  if (armored) {
    // Стальная кираса, наплечники и рыцарский шлем
    inkShape(ctx, (c) => {
      c.moveTo(-13, -18); c.lineTo(13, -18); c.lineTo(10, 8); c.lineTo(-10, 8); c.closePath();
    }, gradL(ctx, -13, -18, 13, 8, [[0, "#94a3b8"], [0.55, "#475569"], [1, "#1e293b"]]), INK, 2.0);
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => { c.arc(s * 14, -14, 6.5, 0, Math.PI * 2); }, "#64748b", INK, 1.8);
    }
    inkShape(ctx, (c) => { c.roundRect(-8, -36, 16, 18, 4); }, "#94a3b8", INK, 2.0);
    ctx.fillStyle = INK;
    ctx.fillRect(-5, -29, 10, 3);
  } else {
    // Мешок с соломой
    inkShape(ctx, (c) => { c.roundRect(-11, -18, 22, 26, 5); }, "#a68a5c", INK, 1.9);
    inkShape(ctx, (c) => { c.arc(0, -28, 8.5, 0, Math.PI * 2); }, "#b89c6c", INK, 1.9);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-11, -4); ctx.lineTo(11, -4); ctx.stroke();
  }
  ctx.restore();
}

// Стойка с оружием (отдельно от манекена)
function drawWeaponRack(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(5,4,9,0.5)";
  ctx.beginPath(); ctx.ellipse(0, 24, 24, 6, 0, 0, Math.PI * 2); ctx.fill();

  drawWoodPlank(ctx, -20, -24, 6, 48, "#52321c", "#21120a", true);
  drawWoodPlank(ctx, 14, -24, 6, 48, "#52321c", "#21120a", true);
  drawWoodPlank(ctx, -22, -16, 44, 6, "#633c22", "#26160b", false);
  drawWoodPlank(ctx, -22, 14, 44, 6, "#633c22", "#26160b", false);

  // 2 меча и копьё
  [-10, 0, 10].forEach((ox, i) => {
    ctx.fillStyle = i === 1 ? "#cbd5e1" : "#94a3b8";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    if (i === 2) {
      ctx.fillStyle = "#5c3920";
      ctx.fillRect(ox - 1.5, -36, 3, 52);
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath(); ctx.moveTo(ox, -48); ctx.lineTo(ox + 4, -36); ctx.lineTo(ox - 4, -36); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else {
      ctx.fillRect(ox - 2, -32, 4, 46); ctx.strokeRect(ox - 2, -32, 4, 46);
      ctx.fillStyle = "#d99b38";
      ctx.fillRect(ox - 6, -24, 12, 3.5);
    }
  });
  ctx.restore();
}

// Мишень для стрельбы с двумя стрелами
function drawArcheryTarget(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(5,4,9,0.52)";
  ctx.beginPath(); ctx.ellipse(0, 26, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Тренога
  ctx.strokeStyle = "#4d2f1a"; ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(0, -14); ctx.lineTo(-14, 26);
  ctx.moveTo(0, -14); ctx.lineTo(14, 26);
  ctx.stroke();
  // Мишень в 3/4 перспективе
  ctx.save();
  ctx.scale(0.84, 1);
  [18, 12.5, 7, 3].forEach((r, idx) => {
    ctx.beginPath(); ctx.arc(0, -8, r, 0, Math.PI * 2);
    ctx.fillStyle = idx % 2 === 0 ? (idx === 0 ? "#e8dcc4" : "#b91c1c") : (idx === 1 ? "#b91c1c" : "#f5c556");
    ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
  });
  ctx.restore();
  // Две воткнутые стрелы с оперением
  ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1.5;
  [[-2, -9, -18, -22], [3, -5, -14, -14]].forEach(([x0, y0, x1, y1]) => {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath(); ctx.arc(x1, y1, 2.2, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
}

// Сундук с фиолетовыми Осколками (Ур. 4) или ящик с Камнем (Ур. 2–3)
function drawLootBox(ctx, x, y, isShardChest, rng) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(5,4,9,0.68)";
  ctx.beginPath(); ctx.ellipse(0, 20, 32, 8, 0, 0, Math.PI * 2); ctx.fill();

  if (!isShardChest) {
    drawWoodPlank(ctx, -24, -14, 48, 32, "#694126", "#2c180c", false);
    drawStone(ctx, -18, -24, 16, 12, rng, "#7d778c", "#3a3547", 0.05, true);
    drawStone(ctx, -2, -26, 18, 13, rng, "#6e687c", "#322e3d", 0.05, true);
  } else {
    // Пылающие фиолетовые Осколки в открытом кованом сундуке
    ctx.fillStyle = "#2b1610";
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.fillRect(-26, -12, 52, 30);
    ctx.strokeRect(-26, -12, 52, 30);
    // Откинутая крышка
    ctx.beginPath(); ctx.moveTo(-26, -12); ctx.lineTo(-22, -28); ctx.lineTo(22, -28); ctx.lineTo(26, -12); ctx.closePath();
    ctx.fillStyle = "#4d2a16"; ctx.fill(); ctx.stroke();
    // 3 сияющих фиолетовых кристалла-осколка
    [[-12, -16], [0, -24], [12, -18]].forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 10); ctx.lineTo(cx + 6, cy); ctx.lineTo(cx, cy + 8); ctx.lineTo(cx - 6, cy); ctx.closePath();
      ctx.fillStyle = "#e879f9"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    });
    // Золотые оковки сундука
    ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 2.4;
    ctx.strokeRect(-26, -12, 52, 30);
    ctx.fillStyle = "#f5c556";
    ctx.fillRect(-5, -2, 10, 8);
  }
  ctx.restore();
}

// =========================================================================
// СТАТИЧНАЯ СЦЕНА РОТОНДЫ (Ур. 0–4) — запекается в 2x оффскрин-кэш
// =========================================================================
function drawStaticGuild(ctx, lvl) {
  const rng = mulberry32(9311 + lvl * 211);
  const cols = getColumns();

  // 1. НОЧНОЕ НЕБО + ЗВЁЗДЫ + ОБЛАКА + ЛУНА
  const skyG = ctx.createLinearGradient(0, 0, 0, 560);
  if (lvl === 0) {
    skyG.addColorStop(0, "#05070e");
    skyG.addColorStop(0.6, "#0d1322");
    skyG.addColorStop(1, "#181d2b");
  } else if (lvl <= 2) {
    skyG.addColorStop(0, "#060916");
    skyG.addColorStop(0.58, "#121a30");
    skyG.addColorStop(1, "#1f2438");
  } else {
    skyG.addColorStop(0, "#070918");
    skyG.addColorStop(0.52, "#151936");
    skyG.addColorStop(1, "#2a2038");
  }
  ctx.fillStyle = skyG;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  // Звёзды (видны сквозь ажурный купол на Ур. 4!)
  for (let i = 0; i < 72; i++) {
    const sx = rng() * SCENE_W;
    const sy = rng() * 340;
    ctx.fillStyle = `rgba(226,238,255,${(0.22 + rng() * 0.56).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.6 + rng() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Облака
  ctx.fillStyle = "rgba(28, 36, 58, 0.30)";
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(75 + i * 112, 92 + (i % 3) * 32, 84, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Лунный серп справа сверху
  const mx = 478, my = 128;
  const mGlow = ctx.createRadialGradient(mx, my, 12, mx, my, 108);
  mGlow.addColorStop(0, "rgba(210,228,255,0.22)");
  mGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = mGlow;
  ctx.beginPath(); ctx.arc(mx, my, 108, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx, my, 30, 0, Math.PI * 2); ctx.fillStyle = "#dce6f5"; ctx.fill();
  ctx.beginPath(); ctx.arc(mx - 11, my - 4, 26, 0, Math.PI * 2); ctx.fillStyle = lvl === 0 ? "#080c17" : "#0b1022"; ctx.fill();

  // Дальние силуэты скал и корявых деревьев (чистые края!)
  ctx.fillStyle = "#090b13";
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(0, 408); ctx.lineTo(78, 376); ctx.lineTo(192, 434);
  ctx.lineTo(408, 434); ctx.lineTo(522, 374); ctx.lineTo(600, 402);
  ctx.lineTo(600, 560);
  ctx.closePath();
  ctx.fill();

  // 2. КАМЕННАЯ ТЕРРАСА ДВОРА
  const groundY = 486;
  const gBase = ctx.createLinearGradient(0, groundY, 0, SCENE_H);
  gBase.addColorStop(0, "#1c1926");
  gBase.addColorStop(0.55, "#110f18");
  gBase.addColorStop(1, "#07060b");
  ctx.fillStyle = gBase;
  ctx.fillRect(0, groundY, SCENE_W, SCENE_H - groundY);

  for (let r = 0; r < 14; r++) {
    const ry = groundY + r * 20;
    const rh = 19 + r * 0.8;
    const colsCnt = 13 - Math.floor(r * 0.35);
    const cw = (SCENE_W + 40) / colsCnt;
    for (let c = 0; c < colsCnt; c++) {
      const cx = -20 + c * cw + (r % 2 ? cw * 0.45 : 0);
      const warm = lvl >= 2 && Math.abs(cx + cw * 0.5 - 300) < 200 && r < 7;
      drawStone(ctx, cx, ry, cw - 1.4, rh, rng,
        warm ? "#443a47" : "#2f2c3c",
        warm ? "#201b26" : "#14121d",
        lvl === 0 ? 0.36 : 0.10,
        r === 0);
    }
  }

  // 3. КРУГЛЫЙ ПЕСЧАНЫЙ ТРЕНИРОВОЧНЫЙ РИНГ (Эллипс в центре!)
  const ringCX = 300, ringCY = 540, ringRX = 188, ringRY = 56;
  // Каменный бордюр вокруг ринга
  ctx.beginPath();
  ctx.ellipse(ringCX, ringCY + 4, ringRX + 14, ringRY + 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#181421";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.0;
  ctx.stroke();

  // Внешние бордюрные камни по периметру эллипса
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const bx = ringCX + Math.cos(a) * (ringRX + 6);
    const by = ringCY + Math.sin(a) * (ringRY + 5);
    ctx.beginPath();
    ctx.ellipse(bx, by, 14, 7, a + Math.PI * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = lvl >= 3 ? "#5a5368" : "#443f52";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Песчаная арена
  ctx.beginPath();
  ctx.ellipse(ringCX, ringCY, ringRX, ringRY, 0, 0, Math.PI * 2);
  const sandG = ctx.createRadialGradient(ringCX, ringCY - 10, 20, ringCX, ringCY, ringRX);
  if (lvl === 0) {
    sandG.addColorStop(0, "#3b3532");
    sandG.addColorStop(1, "#1e1b20");
  } else if (lvl <= 2) {
    sandG.addColorStop(0, "#6e5a42");
    sandG.addColorStop(0.7, "#4d3e30");
    sandG.addColorStop(1, "#29201c");
  } else {
    sandG.addColorStop(0, "#856c4c");
    sandG.addColorStop(0.68, "#574534");
    sandG.addColorStop(1, "#2b211e");
  }
  ctx.fillStyle = sandG;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Штриховка / круги следов на песке и золотой компас на Ур. 4!
  if (lvl >= 2) {
    ctx.strokeStyle = lvl >= 4 ? "#f5c556" : "rgba(22, 16, 12, 0.35)";
    ctx.lineWidth = lvl >= 4 ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.ellipse(ringCX, ringCY, ringRX * 0.42, ringRY * 0.46, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (lvl >= 4) {
      ctx.save();
      ctx.translate(ringCX, ringCY);
      ctx.scale(1, 0.32);
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(30, 24, 46, 0.68)";
      ctx.fill();
      ctx.strokeStyle = "#f5c556";
      ctx.lineWidth = 4.2;
      ctx.stroke();

      // 8-лучевая звезда-компас Гильдии
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const len = i % 2 === 0 ? 58 : 38;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.16) * 14, Math.sin(a - 0.16) * 14);
        ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        ctx.lineTo(Math.cos(a + 0.16) * 14, Math.sin(a + 0.16) * 14);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? "#fde047" : "#94a3b8";
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // На Ур. 0 — лужи, мшистые обломки колонн и поваленный флагшток!
  if (lvl === 0) {
    [[246, 548, 42, 12], [358, 536, 36, 10]].forEach(([px, py, rx, ry]) => {
      ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(22, 34, 58, 0.85)"; ctx.fill();
      ctx.strokeStyle = "rgba(148,178,224,0.28)"; ctx.lineWidth = 1.2; ctx.stroke();
    });
    // Разрушенные пни колонн по дуге
    cols.forEach((c, idx) => {
      const stumpH = 26 + ((idx * 19) % 44);
      fillClippedStone(
        ctx,
        (p) => p.rect(c.x - c.w * 0.45, c.baseY - stumpH, c.w * 0.9, stumpH),
        c.x - c.w * 0.45, c.baseY - stumpH, c.x + c.w * 0.45, c.baseY,
        20, 16, rng, "#403c4d", "#1c1926", 0.38
      );
    });
    // Упавший обломок балки и ржавый флагшток
    drawWoodPlank(ctx, 210, 560, 86, 8, "#472c1b", "#21120a", false);
  }

  // 4. Ур. 1 — ОДИНОЧНЫЙ ПИЛОН С ФЛАГШТОКОМ (ещё без полной аркады!)
  if (lvl === 1) {
    fillClippedStone(
      ctx,
      (p) => p.rect(122, 412, 34, 62),
      120, 412, 158, 474, 20, 18, rng, "#524c5f", "#242030", 0.14
    );
    drawStone(ctx, 116, 404, 46, 10, rng, "#686076", "#2c2638", 0.08, true);
    drawWoodPlank(ctx, 136, 260, 7, 148, "#5e3820", "#26150b", true);
    // Невысокие обломки остальных колонн на дуге (будущий фундамент Ротонды!)
    [2, 3, 4].forEach((i) => {
      const c = cols[i];
      drawStone(ctx, c.x - 16, c.baseY - 18, 32, 18, rng, "#4c4659", "#211d2b", 0.22, true);
    });
  }

  // 5. Ур. 2–4 — НАСТОЯЩАЯ ПОЛУКРУГЛАЯ РОТОНДА (6 КОЛОНН + 5 АРОК + ИЗОГНУТЫЙ КАРНИЗ!)
  if (lvl >= 2) {
    // 5А. Сначала рисуем арки между соседними колоннами (от центральных к крайним по глубине)
    drawSpanArch(ctx, cols[2], cols[3], lvl, rng, true);
    drawSpanArch(ctx, cols[1], cols[2], lvl, rng, false);
    drawSpanArch(ctx, cols[3], cols[4], lvl, rng, false);
    drawSpanArch(ctx, cols[0], cols[1], lvl, rng, false);
    drawSpanArch(ctx, cols[4], cols[5], lvl, rng, false);

    // 5Б. Сами 6 3D-колонн поверх стыков арок
    [2, 3, 1, 4, 0, 5].forEach((i) => drawRotundaColumn(ctx, cols[i], lvl, rng));

    // 5В. Непрерывный изогнутый каменный карниз (антаблемент) поверх всей дуги!
    ctx.beginPath();
    ctx.moveTo(cols[0].x - cols[0].w * 0.72, cols[0].topY - 22);
    ctx.quadraticCurveTo(ROTUNDA_CX, 274, cols[5].x + cols[5].w * 0.72, cols[5].topY - 22);
    ctx.lineTo(cols[5].x + cols[5].w * 0.72, cols[5].topY - 4);
    ctx.quadraticCurveTo(ROTUNDA_CX, 294, cols[0].x - cols[0].w * 0.72, cols[0].topY - 4);
    ctx.closePath();
    const entG = ctx.createLinearGradient(0, 274, 0, 322);
    entG.addColorStop(0, lvl >= 4 ? "#7d748c" : "#686075");
    entG.addColorStop(1, "#2a2434");
    ctx.fillStyle = entG;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Бронзово-золотая окантовка карниза на Ур. 4
    if (lvl >= 4) {
      ctx.strokeStyle = "#f5c556";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cols[0].x - cols[0].w * 0.68, cols[0].topY - 19);
      ctx.quadraticCurveTo(ROTUNDA_CX, 278, cols[5].x + cols[5].w * 0.68, cols[5].topY - 19);
      ctx.stroke();
    }

    // 5Г. Верхняя каменная балюстрада вдоль карниза на Ур. 3–4
    if (lvl >= 3) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      for (let i = 0; i <= 16; i++) {
        const f = i / 16;
        const bx = (cols[0].x - 16) + f * ((cols[5].x + 16) - (cols[0].x - 16));
        const byTop = (1 - f) * (1 - f) * (cols[0].topY - 22) + 2 * (1 - f) * f * 274 + f * f * (cols[5].topY - 22);
        // Оставляем место под центральный фронтон на Ур. 3
        if (Math.abs(bx - ROTUNDA_CX) < 42) continue;
        ctx.fillStyle = "#564f63";
        ctx.fillRect(bx - 3, byTop - 16, 6, 16);
        ctx.strokeRect(bx - 3, byTop - 16, 6, 16);
      }
      // Перила поверх балясин
      ctx.strokeStyle = "#6c647a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cols[0].x - 20, cols[0].topY - 38);
      ctx.quadraticCurveTo(ROTUNDA_CX, 258, cols[5].x + 20, cols[5].topY - 38);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // 5Д. Ур. 4 — ПОЛНОШИРИННЫЙ АЖУРНЫЙ ПОЗОЛОЧЕННЫЙ КУПОЛ РОТОНДЫ (опирается прямо на карниз!)
    if (lvl >= 4) {
      const domeL = cols[0].x - cols[0].w * 0.62;
      const domeR = cols[5].x + cols[5].w * 0.62;
      const domeRX = (domeR - domeL) * 0.5;
      const domeBaseY = cols[0].topY - 20;
      const domePeakY = 128;

      // 2 горизонтальных кованых кольца жёсткости
      [0.34, 0.66].forEach((frac) => {
        const y = domeBaseY - (domeBaseY - domePeakY) * frac;
        const rx = domeRX * Math.sqrt(Math.max(0.08, 1 - frac * frac * 0.94));
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6.2;
        ctx.beginPath(); ctx.ellipse(ROTUNDA_CX, y, rx, 14 * (1 - frac * 0.4), 0, Math.PI, 0); ctx.stroke();
        ctx.strokeStyle = "#c9973e";
        ctx.lineWidth = 2.6;
        ctx.stroke();
      });

      // 7 изогнутых рёбер купола, сходящихся к центральному фонарю d6!
      const ribFracs = [-1, -0.72, -0.4, 0, 0.4, 0.72, 1];
      ribFracs.forEach((rf) => {
        const bx = ROTUNDA_CX + rf * domeRX;
        const by = domeBaseY - (1 - Math.abs(rf)) * 22;
        const cpX = ROTUNDA_CX + rf * domeRX * 0.86;
        const cpY = domePeakY + 26;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 7.4;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(cpX, cpY, ROTUNDA_CX, domePeakY + 14);
        ctx.stroke();
        ctx.strokeStyle = Math.abs(rf) === 0 || Math.abs(rf) === 1 ? "#f5c556" : "#d9a23d";
        ctx.lineWidth = 3.2;
        ctx.stroke();
      });

      // Ажурный фонарь-корона с парящим светящимся кубиком d6 на вершине купола
      ctx.fillStyle = "#2b2436";
      ctx.strokeStyle = "#f5c556";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ROTUNDA_CX - 14, domePeakY + 16);
      ctx.lineTo(ROTUNDA_CX - 18, domePeakY - 2);
      ctx.lineTo(ROTUNDA_CX + 18, domePeakY - 2);
      ctx.lineTo(ROTUNDA_CX + 14, domePeakY + 16);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();

      // Шпиль и гранёный золотой маяк d6
      ctx.fillStyle = "#fef08a";
      ctx.strokeStyle = "#f5c556";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(ROTUNDA_CX, domePeakY - 34);
      ctx.lineTo(ROTUNDA_CX + 12, domePeakY - 18);
      ctx.lineTo(ROTUNDA_CX, domePeakY - 2);
      ctx.lineTo(ROTUNDA_CX - 12, domePeakY - 18);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // 5Е. Центральный Триумфальный Фронтон с ЧЕРЕПОМ ДРАКОНА (Ур. 3–4)
    if (lvl >= 3) {
      ctx.beginPath();
      ctx.moveTo(ROTUNDA_CX, 212);
      ctx.lineTo(ROTUNDA_CX + 56, 272);
      ctx.lineTo(ROTUNDA_CX + 56, 298);
      ctx.lineTo(ROTUNDA_CX - 56, 298);
      ctx.lineTo(ROTUNDA_CX - 56, 272);
      ctx.closePath();
      ctx.fillStyle = "#3a3447";
      ctx.fill();
      ctx.strokeStyle = lvl >= 4 ? "#f5c556" : INK;
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
      drawDragonTrophy(ctx, ROTUNDA_CX, 266);
    }

    // 5Ж. Кронштейны факелов на центральных колоннах 2 и 3 (обрамляют Главную Арку, не перекрывают знамёна!)
    [cols[2], cols[3]].forEach((c) => {
      const ty = c.baseY - 84;
      ctx.strokeStyle = INK; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.moveTo(c.x, ty + 14); ctx.lineTo(c.x, ty); ctx.stroke();
      ctx.fillStyle = "#3b2314";
      ctx.fillRect(c.x - 4, ty - 2, 8, 12);
      ctx.strokeRect(c.x - 4, ty - 2, 8, 12);
    });
  }

  // 6. РАЗНЕСЁННЫЕ БЕЗ НАЛОЖЕНИЙ ПРОПСЫ ДВОРА И АРЕНЫ
  if (lvl >= 1) {
    drawContractBoard(ctx, 148, 636, lvl, rng);
    drawDummy(ctx, 362, 526, lvl >= 3);
  }
  if (lvl >= 2) {
    drawWeaponRack(ctx, 418, 508);
    drawArcheryTarget(ctx, 460, 534);
    drawLootBox(ctx, 422, 634, lvl >= 4, rng);
  }
  // Пьедестал Реликвии / Печати Испытаний (строго внутри правого края террасы!)
  if (lvl >= 3) {
    drawStone(ctx, 483, 628, 34, 36, rng, "#595266", "#231f2e", 0.04, true);
    drawStone(ctx, 477, 622, 46, 9, rng, "#706880", "#2d2838", 0.02, true);
  }

  // Чаши бронзовых жаровен (Ур. 3: две у внутренней арки; Ур. 4: +две по краям арены)
  const drawBrazierStand = (bx, by, sc = 1) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(sc, sc);
    ctx.fillStyle = "rgba(5,4,9,0.58)";
    ctx.beginPath(); ctx.ellipse(0, 26, 18, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    // Кованая тренога
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(0, 6); ctx.lineTo(-14, 26);
    ctx.moveTo(0, 6); ctx.lineTo(14, 26);
    ctx.moveTo(0, 6); ctx.lineTo(0, 28);
    ctx.stroke();
    ctx.strokeStyle = "#525c6e"; ctx.lineWidth = 2.0; ctx.stroke();
    // Бронзовая чаша
    ctx.beginPath();
    ctx.moveTo(-18, -2); ctx.lineTo(18, -2); ctx.quadraticCurveTo(12, 12, 0, 12); ctx.quadraticCurveTo(-12, 12, -18, -2);
    ctx.closePath();
    ctx.fillStyle = "#b45309"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.0; ctx.stroke();
    ctx.restore();
  };
  if (lvl >= 3) {
    drawBrazierStand(188, 490, 0.92);
    drawBrazierStand(412, 490, 0.92);
  }
  if (lvl >= 4) {
    drawBrazierStand(86, 546, 1.0);
    drawBrazierStand(514, 546, 1.0);
  }

  // Мягкая виньетка по краям (в статике!)
  const vig = ctx.createRadialGradient(SCENE_W * 0.5, SCENE_H * 0.48, 175, SCENE_W * 0.5, SCENE_H * 0.5, 470);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(4,3,8,0.68)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
}

// =========================================================================
// ЖЁСТКО ПРИКРЕПЛЁННОЕ К КОЛОННЕ ЗНАМЯ КЛАССА (только нижний край колышется!)
// =========================================================================
function drawColumnBanner(ctx, col, colorTop, colorBot, emblemType, t, phase) {
  const bx = col.x;
  const barY = col.topY + 26;
  const bw = Math.min(26, col.w * 0.68);
  const barW = col.w + 8;
  const sway = Math.sin(t * 2.1 + phase) * 3.5;

  ctx.save();
  // Кованая перекладина, ОБНИМАЮЩАЯ колонну болтами по бокам!
  ctx.fillStyle = "#2b303e";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.fillRect(bx - barW * 0.5, barY - 3, barW, 6);
  ctx.strokeRect(bx - barW * 0.5, barY - 3, barW, 6);
  ctx.fillStyle = "#f5c556";
  ctx.beginPath();
  ctx.arc(bx - barW * 0.5 + 3, barY, 2.2, 0, Math.PI * 2);
  ctx.arc(bx + barW * 0.5 - 3, barY, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Само полотно (верх закреплён намертво к перекладине, низ мягко колышется!)
  const len = 74;
  ctx.beginPath();
  ctx.moveTo(bx - bw * 0.5, barY + 3);
  ctx.lineTo(bx + bw * 0.5, barY + 3);
  ctx.quadraticCurveTo(bx + bw * 0.5 + sway * 0.35, barY + len * 0.55, bx + bw * 0.5 + sway, barY + len);
  ctx.lineTo(bx + sway * 0.85, barY + len - 14);
  ctx.lineTo(bx - bw * 0.5 + sway, barY + len);
  ctx.quadraticCurveTo(bx - bw * 0.5 + sway * 0.35, barY + len * 0.55, bx - bw * 0.5, barY + 3);
  ctx.closePath();

  const bg = ctx.createLinearGradient(0, barY, 0, barY + len);
  bg.addColorStop(0, colorTop);
  bg.addColorStop(1, colorBot);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = "#f5c556";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.stroke();

  // Символ класса на знамени
  ctx.fillStyle = "#fef3c7";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  const ey = barY + 34;
  const ex = bx + sway * 0.2;
  if (emblemType === "shield") {
    ctx.beginPath(); ctx.moveTo(ex, ey - 8); ctx.lineTo(ex + 6, ey - 4); ctx.lineTo(ex, ey + 9); ctx.lineTo(ex - 6, ey - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (emblemType === "hammer") {
    ctx.fillRect(ex - 6, ey - 7, 12, 6); ctx.strokeRect(ex - 6, ey - 7, 12, 6);
    ctx.fillRect(ex - 2, ey - 1, 4, 11); ctx.strokeRect(ex - 2, ey - 1, 4, 11);
  } else if (emblemType === "diamond") {
    ctx.beginPath(); ctx.moveTo(ex, ey - 8); ctx.lineTo(ex + 6, ey); ctx.lineTo(ex, ey + 8); ctx.lineTo(ex - 6, ey); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(ex, ey, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Приклёпанный щиток-крепление поверх центра перекладины
  ctx.fillStyle = "#d9a23d";
  ctx.beginPath();
  ctx.moveTo(bx - 7, barY - 6); ctx.lineTo(bx + 7, barY - 6); ctx.lineTo(bx + 5, barY + 5); ctx.lineTo(bx, barY + 9); ctx.lineTo(bx - 5, barY + 5);
  ctx.closePath();
  ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

// =========================================================================
// 2x СКЕЛЕТНЫЙ РИГ КОМАНДОРА ГИЛЬДИИ (стоит на песке, держит двуручный меч обеими руками!)
// =========================================================================
function createCommanderRig() {
  const parts = {};

  // Сапоги и плащ за спиной
  parts.legs = bakePart(54, 48, 27, 8, (ctx) => {
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => { c.roundRect(s * 10 - 7, -4, 14, 34, 4); },
        gradV(ctx, -4, 30, [[0, "#475569"], [1, "#1e293b"]]), INK, 2.2);
    }
  });
  parts.cloak = bakePart(76, 86, 38, 12, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-22, -4); c.lineTo(22, -4); c.lineTo(32, 62); c.lineTo(0, 56); c.lineTo(-32, 62); c.closePath();
    }, gradV(ctx, -4, 62, [[0, "#7f1d1d"], [1, "#2a090d"]]), INK, 2.4);
  });

  // Торс (походная куртка / стальная кираса / позолоченная кираса)
  function makeTorso(tier) {
    return bakePart(82, 68, 41, 40, (ctx) => {
      const c1 = tier === 1 ? "#4b5563" : tier === 4 ? "#cbd5e1" : "#64748b";
      const c2 = tier === 1 ? "#1f2937" : tier === 4 ? "#334155" : "#1e293b";
      inkShape(ctx, (c) => {
        c.moveTo(-24, 22); c.lineTo(-28, -18); c.quadraticCurveTo(0, -28, 28, -18); c.lineTo(24, 22); c.closePath();
      }, gradL(ctx, -28, -24, 28, 22, [[0, c1], [0.55, c2], [1, "#0f172a"]]), INK, 2.5);

      if (tier >= 2) {
        // Наплечники
        for (let s of [-1, 1]) {
          inkShape(ctx, (c) => {
            c.moveTo(s * 14, -22); c.lineTo(s * 34, -14); c.lineTo(s * 32, 4); c.lineTo(s * 18, 2); c.closePath();
          }, gradV(ctx, -22, 4, [[0, tier === 4 ? "#f5c556" : "#94a3b8"], [1, "#1e293b"]]), INK, 2.1);
        }
        // Пояс с золотой пряжкой
        inkShape(ctx, (c) => { c.roundRect(-22, 10, 44, 7, 2); }, "#451a03", INK, 1.8);
        inkShape(ctx, (c) => { c.roundRect(-6, 9, 12, 9, 2); }, "#f5c556", INK, 1.6);
      }
      if (tier >= 4) {
        ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(-14, -16); ctx.lineTo(0, 2); ctx.lineTo(14, -16); ctx.stroke();
      }
      drawRimStroke(ctx, (c) => { c.moveTo(-26, -16); c.lineTo(-23, 18); }, "rgba(255,204,128,0.5)", 1.6);
    });
  }
  parts.torso1 = makeTorso(1);
  parts.torso2 = makeTorso(2);
  parts.torso4 = makeTorso(4);

  // Голова (в капюшоне Ур. 1 / с бородой и шлемом-ободком Ур. 2–3 / плюмажный шлем Ур. 4)
  function makeHead(tier) {
    return bakePart(54, 62, 27, 36, (ctx) => {
      if (tier === 1) {
        inkShape(ctx, (c) => {
          c.moveTo(0, -28); c.bezierCurveTo(-18, -18, -20, 4, -16, 12);
          c.lineTo(16, 12); c.bezierCurveTo(20, 4, 18, -18, 0, -28); c.closePath();
        }, "#374151", INK, 2.3);
      }
      inkShape(ctx, (c) => { c.roundRect(-12, -16, 24, 24, 6); }, gradV(ctx, -16, 8, [[0, "#d49c70"], [1, "#855537"]]), INK, 2.2);
      inkShape(ctx, (c) => { c.roundRect(-10, -9, 20, 7, 2.5); }, "#07050a", INK, 1.3);
      ctx.fillStyle = tier >= 4 ? "#fde047" : "#fbbf24";
      ctx.beginPath(); ctx.arc(-4.5, -5.5, 1.8, 0, Math.PI * 2); ctx.arc(4.5, -5.5, 1.8, 0, Math.PI * 2); ctx.fill();
      if (tier >= 2) {
        // Короткая ухоженная борода и металлический обод-венец
        inkShape(ctx, (c) => { c.moveTo(-12, 0); c.lineTo(12, 0); c.lineTo(8, 12); c.lineTo(0, 15); c.lineTo(-8, 12); c.closePath(); }, "#52463f", INK, 2.0);
        inkShape(ctx, (c) => { c.moveTo(-14, -12); c.lineTo(-12, -23); c.lineTo(12, -23); c.lineTo(14, -12); c.closePath(); },
          tier >= 4 ? gradV(ctx, -23, -12, [[0, "#f5c556"], [1, "#475569"]]) : "#64748b", INK, 2.0);
      }
      if (tier >= 4) {
        // Багровый плюмаж Командора!
        inkShape(ctx, (c) => { c.moveTo(0, -23); c.quadraticCurveTo(10, -34, 20, -28); c.quadraticCurveTo(10, -18, 0, -21); c.closePath(); }, "#b91c1c", INK, 1.8);
      }
    });
  }
  parts.head1 = makeHead(1);
  parts.head2 = makeHead(2);
  parts.head4 = makeHead(4);

  // Вертикальный двуручный меч (остриё упирается ровно в песок, навершие ниже бороды!)
  function makeGreatsword(runic) {
    return bakePart(42, 82, 21, 34, (ctx) => {
      // Клинок
      inkShape(ctx, (c) => {
        c.moveTo(-4.8, 0); c.lineTo(4.8, 0); c.lineTo(3.5, 34); c.lineTo(0, 41); c.lineTo(-3.5, 34); c.closePath();
      }, gradL(ctx, -5, 0, 5, 0, [[0, "#e2e8f0"], [0.5, "#94a3b8"], [1, "#334155"]]), INK, 2.1);
      if (runic) {
        ctx.strokeStyle = "#fde047"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, 31); ctx.stroke();
      }
      // Золотая крестовина
      inkShape(ctx, (c) => { c.roundRect(-16, -3.5, 32, 6, 2); }, runic ? "#f5c556" : "#94a3b8", INK, 2.0);
      // Рукоять и навершие
      inkShape(ctx, (c) => { c.roundRect(-3.5, -20, 7, 17, 2); }, "#451a03", INK, 1.8);
      inkShape(ctx, (c) => { c.arc(0, -23, 4.6, 0, Math.PI * 2); }, runic ? "#f5c556" : "#94a3b8", INK, 1.8);
    });
  }
  parts.swordStd = makeGreatsword(false);
  parts.swordRunic = makeGreatsword(true);

  return {
    draw(ctx, t, lvl) {
      if (lvl < 1) return;
      const x = 236, y = 558;
      const b = Math.sin(t * 2.2) * 1.3;

      // Чёткая контактная тень на песчаном ринге под сапогами и остриём меча!
      ctx.fillStyle = "rgba(5,4,9,0.58)";
      ctx.beginPath(); ctx.ellipse(x, y + 26, 28, 8, 0, 0, Math.PI * 2); ctx.fill();

      withBone(ctx, x, y, 0, 0.96, 0.96, () => {
        if (lvl >= 2) withBone(ctx, 0, -28 + b * 0.6, Math.sin(t * 1.6) * 0.03, 1, 1, () => drawPart(ctx, parts.cloak));
        withBone(ctx, 0, -2, 0, 1, 1, () => drawPart(ctx, parts.legs));
        withBone(ctx, 0, -24 + b, 0, 1, 1, () => {
          drawPart(ctx, lvl >= 4 ? parts.torso4 : lvl >= 2 ? parts.torso2 : parts.torso1);
          withBone(ctx, 0, -30, Math.sin(t * 1.5) * 0.03, 1, 1, () => {
            drawPart(ctx, lvl >= 4 ? parts.head4 : lvl >= 2 ? parts.head2 : parts.head1);
          });
        });

        // Предплечья от наплечников к рукояти двуручного меча (чёткий двуручный хват!)
        ctx.save();
        const sleeveCol = lvl >= 4 ? "#475569" : lvl >= 2 ? "#334155" : "#374151";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = INK; ctx.lineWidth = 11.5;
        ctx.beginPath();
        ctx.moveTo(-24, -36 + b); ctx.lineTo(-17, -23 + b * 0.5); ctx.lineTo(-5, -28 + b * 0.4);
        ctx.moveTo(24, -36 + b); ctx.lineTo(17, -20 + b * 0.5); ctx.lineTo(5, -21 + b * 0.4);
        ctx.stroke();
        ctx.strokeStyle = sleeveCol; ctx.lineWidth = 7.0;
        ctx.stroke();
        ctx.restore();

        // Двуручный меч стоит строго вертикально (навершие y=-37 ниже бороды, остриё y=+26 в песке!)
        withBone(ctx, 0, -14, 0, 1, 1, () => {
          drawPart(ctx, lvl >= 4 ? parts.swordRunic : parts.swordStd);
        });

        // Обе латные кисти обхватывают рукоять прямо над крестовиной!
        ctx.save();
        ctx.fillStyle = lvl >= 4 ? "#cbd5e1" : lvl >= 2 ? "#64748b" : "#b88966";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath(); ctx.roundRect(-7, -32 + b * 0.4, 14, 7.5, 3); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(-7, -24.5 + b * 0.4, 14, 7.5, 3); ctx.fill(); ctx.stroke();
        ctx.restore();
      });
    },

    dispose() {
      disposeParts(parts);
    }
  };
}

// =========================================================================
// ФАБРИКА ЖИВОЙ СЦЕНЫ ГИЛЬДИИ (Ротонда Испытаний v3.0)
// =========================================================================
export function createGuildRotunda() {
  const cols = getColumns();
  const commander = createCommanderRig();

  const glowAmber  = makeGlowSprite(255, 168, 56);
  const glowViolet = makeGlowSprite(216, 108, 255);
  const glowCyan   = makeGlowSprite(88, 214, 255);
  const glowGold   = makeGlowSprite(253, 224, 71);

  let bakedCanvas = null;
  let bakedLvl = -1;

  // Фиксированный пул капель дождя для Ур. 0
  const drops = [];
  for (let i = 0; i < 46; i++) {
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
    drawStaticGuild(ctx, lvl);
    bakedLvl = lvl;
  }

  function drawFlame(ctx, x, y, sc, t, seed) {
    const flk = 0.88 + Math.sin(t * 8.6 + seed) * 0.08 + Math.sin(t * 16.4 + seed) * 0.04;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.quadraticCurveTo(-8, -18 * flk, Math.sin(t * 9 + seed) * 3, -28 * flk);
    ctx.quadraticCurveTo(9, -18 * flk, 10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.quadraticCurveTo(-4, -10 * flk, -Math.sin(t * 11 + seed) * 2, -16 * flk);
    ctx.quadraticCurveTo(4, -10 * flk, 5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return flk;
  }

  return {
    w: SCENE_W,
    h: SCENE_H,

    draw(ctx, t, lvl = 0) {
      ensureBaked(lvl);
      ctx.drawImage(bakedCanvas, 0, 0, SCENE_W, SCENE_H);

      // 1. Живой стяг на флагштоке (Ур. 1)
      if (lvl === 1) {
        const wave = Math.sin(t * 2.6) * 5;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(143, 266);
        ctx.quadraticCurveTo(176, 262 + wave, 204, 276 + wave * 0.7);
        ctx.lineTo(186, 284 + wave * 0.5);
        ctx.lineTo(202, 294 + wave * 0.7);
        ctx.quadraticCurveTo(172, 296 + wave, 143, 294);
        ctx.closePath();
        ctx.fillStyle = "#991b1b";
        ctx.fill();
        ctx.strokeStyle = "#f5c556";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }

      // 2. Жёстко закреплённые на колоннах знамёна классов (Ур. 2: 2 шт, Ур. 4: все 4!)
      if (lvl >= 2) {
        drawColumnBanner(ctx, cols[1], "#ea580c", "#7c2d12", "hammer", t, 0.4);
        drawColumnBanner(ctx, cols[4], "#eab308", "#713f12", "diamond", t, 1.8);
      }
      if (lvl >= 4) {
        drawColumnBanner(ctx, cols[0], "#2563eb", "#1e3a8a", "shield", t, 2.7);
        drawColumnBanner(ctx, cols[5], "#9333ea", "#4c1d95", "orb", t, 3.6);
      }

      // 3. Живое пламя факелов на колоннах 2 и 3 (Ур. 2+) и бронзовых жаровен (Ур. 3–4)
      let flk = 1;
      if (lvl >= 2) {
        [cols[2], cols[3]].forEach((c, idx) => {
          flk = drawFlame(ctx, c.x, c.baseY - 88, 0.65, t, idx * 2.1);
        });
      }
      if (lvl >= 3) {
        drawFlame(ctx, 188, 488, 0.92, t, 1.2);
        drawFlame(ctx, 412, 488, 0.92, t, 3.4);
      }
      if (lvl >= 4) {
        drawFlame(ctx, 86, 544, 1.0, t, 0.7);
        drawFlame(ctx, 514, 544, 1.0, t, 2.8);
      }

      // 4. Командор Гильдии на песчаном ринге (Ур. 1–4)
      commander.draw(ctx, t, lvl);

      // 5. Парящая Реликвия (Ур. 3) / Вращающаяся Печать Испытаний (Ур. 4)
      if (lvl >= 3) {
        const px = 500, py = 596 + Math.sin(t * 2.8) * 4.5;
        ctx.save();
        ctx.translate(px, py);
        if (lvl === 3) {
          ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2);
          ctx.fillStyle = "#38bdf8"; ctx.fill();
          ctx.strokeStyle = INK; ctx.lineWidth = 2.0; ctx.stroke();
          drawGlowEye(ctx, -3, -3, 3.2, "#bae6fd", "#ffffff", 0.9);
        } else {
          ctx.rotate(t * 0.9);
          ctx.strokeStyle = "#f43f5e"; ctx.lineWidth = 2.4;
          ctx.strokeRect(-10, -10, 20, 20);
          ctx.rotate(Math.PI / 4);
          ctx.strokeStyle = "#fde047"; ctx.lineWidth = 1.9;
          ctx.strokeRect(-9, -9, 18, 18);
          ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 6. Световой слой (Screen blend, 0 shadowBlur!)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      if (lvl >= 2) {
        [cols[2], cols[3]].forEach((c) => {
          ctx.globalAlpha = 0.42 * flk;
          ctx.drawImage(glowAmber, c.x - 44, c.baseY - 132, 88, 88);
        });
      }
      if (lvl >= 3) {
        ctx.globalAlpha = 0.50 * flk;
        ctx.drawImage(glowAmber, 136, 430, 104, 104);
        ctx.drawImage(glowAmber, 360, 430, 104, 104);
        ctx.globalAlpha = 0.46;
        ctx.drawImage(lvl === 3 ? glowCyan : glowViolet, 466, 562, 68, 68);
      }
      if (lvl >= 4) {
        ctx.globalAlpha = 0.52 * flk;
        ctx.drawImage(glowAmber, 32, 488, 108, 108);
        ctx.drawImage(glowAmber, 460, 488, 108, 108);
        // Свечение маяка d6 на вершине купола
        ctx.globalAlpha = 0.62 * (0.9 + Math.sin(t * 2.6) * 0.1);
        ctx.drawImage(glowGold, ROTUNDA_CX - 66, 44, 132, 132);
        // Свечение сундука Осколков
        ctx.globalAlpha = 0.48 * (0.85 + Math.sin(t * 3.4) * 0.15);
        ctx.drawImage(glowViolet, 392, 574, 72, 72);
      }
      ctx.restore();

      // 7. Косой дождь на Ур. 0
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
          ctx.ellipse(i === 0 ? 246 : 358, i === 0 ? 548 : 536, 3 + p * 14, 1 + p * 3.8, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    },

    dispose() {
      commander.dispose();
      [bakedCanvas, glowAmber, glowViolet, glowCyan, glowGold].forEach((c) => {
        if (c) { c.width = 1; c.height = 1; }
      });
      bakedCanvas = null;
    }
  };
}
