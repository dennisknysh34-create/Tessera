import { INK } from "../artKit.js?v=14";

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

function roughPoly(ctx, pts, fill, lw = 2.0, wobble = 0.0) {
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    const ox = wobble ? ((i % 2 === 0 ? 1 : -1) * wobble * 0.4) : 0;
    if (i === 0) ctx.moveTo(px + ox, py);
    else ctx.lineTo(px + ox, py);
  });
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (lw > 0) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function roughLine(ctx, x1, y1, x2, y2, col, lw = 1.6, wobble = 0) {
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  if (wobble) {
    ctx.quadraticCurveTo((x1 + x2) * 0.5 + wobble, (y1 + y2) * 0.5 - wobble, x2, y2);
  } else {
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();
}

function drawStone(ctx, x, y, w, h, rng, cTop, cBot, mossChance = 0.14, rimTop = false) {
  const cut = Math.min(3.4, w * 0.14, h * 0.22);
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

  ctx.fillStyle = "rgba(8,6,12,0.34)";
  ctx.beginPath();
  ctx.moveTo(x + w - 3.0, y + cut);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x + cut, y + h - 2.4);
  ctx.lineTo(x + w - 3.0, y + h - 2.4);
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

  if (rng() < mossChance) {
    ctx.fillStyle = "#2b4a26";
    ctx.beginPath();
    ctx.ellipse(x + w * (0.25 + rng() * 0.5), y + h * 0.88, 3.0 + rng() * 2.2, 1.8, 0, 0, Math.PI * 2);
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
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.strokeRect(x, y, w, h);
}

// ГАРНИЗОННЫЙ ДОЗОРНЫЙ (стоит наверху на башне! lookout / archer / guard)
function drawGarrisonGuard(ctx, x, y, sc, role, t, ph) {
  const br = Math.sin(t * 2.0 + ph) * 1.1;
  const hd = Math.sin(t * 1.1 + ph) * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);

  // Тело и плащ
  ctx.save();
  ctx.translate(0, br);

  // Колчан со стрелами за спиной у лучника
  if (role === "archer") {
    roughPoly(ctx, [[6, -38], [13, -40], [10, -14], [4, -14]], "#4d311d", 1.6, 0.2);
    roughLine(ctx, 8, -40, 12, -49, "#d9ccb2", 1.5, 0);
    roughLine(ctx, 11, -40, 16, -47, "#d9ccb2", 1.5, 0);
    roughPoly(ctx, [[10, -50], [15, -48], [12, -44]], "#a8222e", 1.0, 0);
    roughPoly(ctx, [[14, -48], [19, -46], [16, -42]], "#e5d8bc", 1.0, 0);
  }

  const cloak = role === "lookout" ? "#7d2624" : (role === "archer" ? "#2c3d2d" : "#3a4254");
  roughPoly(ctx, [[-12, -4], [-10, -34], [10, -34], [12, -4]], cloak, 2.0, 0.4);
  roughPoly(ctx, [[-9, -12], [-10, -34], [10, -34], [9, -12]], role === "archer" ? "#4a3525" : "#5e687a", 1.8, 0.3);

  // Голова в железном шлеме-шапели / капюшоне + тень глазниц Миньолы
  ctx.save();
  ctx.translate(0, -38);
  ctx.rotate(hd);
  roughPoly(ctx, [[-7, -10], [7, -10], [8, 2], [-8, 2]], "#c99672", 1.6, 0.2);
  roughPoly(ctx, [[-8, -8], [8, -8], [7, -2], [-7, -2]], INK, 0, 0);
  ctx.fillStyle = "#ffe566";
  ctx.fillRect(-4, -6, 2.2, 1.8);
  ctx.fillRect(2, -6, 2.2, 1.8);
  if (role === "archer") {
    roughPoly(ctx, [[-10, -9], [-6, -21], [5, -21], [10, -9], [7, -6], [-7, -6]], "#344835", 1.8, 0.3);
  } else {
    roughPoly(ctx, [[-12, -9], [-7, -19], [7, -19], [12, -9]], "#475263", 1.9, 0.3);
  }
  ctx.restore();

  // Вооружение по роли
  if (role === "lookout") {
    roughLine(ctx, 11, -24, 15, -36, "#4f3220", 2.2, 0);
    ctx.fillStyle = "#ffcb6b";
    ctx.fillRect(12, -40, 6, 8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(12, -40, 6, 8);
  } else if (role === "archer") {
    // Изогнутый лук наготове, тетива и стрела
    ctx.strokeStyle = "#8a5630";
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(-14, -46);
    ctx.quadraticCurveTo(-24, -27, -14, -8);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // Тетива
    roughLine(ctx, -14, -46, -12, -27, "#dfd4be", 1.1, 0);
    roughLine(ctx, -12, -27, -14, -8, "#dfd4be", 1.1, 0);
    // Стрела наготове
    roughLine(ctx, -11, -27, -28, -27, "#e8dcc4", 1.6, 0);
    roughPoly(ctx, [[-28, -27], [-24, -30], [-24, -24]], "#cbd5e1", 1.0, 0);
  } else {
    // Дозорный-арбалетчик / алебардист на Ур. 3–4
    roughLine(ctx, -11, -4, -13, -52, "#4f3220", 2.4, 0);
    roughPoly(ctx, [[-13, -62], [-9, -51], [-17, -51]], "#94a3b8", 1.5, 0);
  }

  ctx.restore();
  ctx.restore();
}

function drawBallista(ctx, x, y, sc = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  // Станок
  roughLine(ctx, -18, 0, 0, -16, "#4f321e", 4.0, 0);
  roughLine(ctx, 18, 0, 0, -16, "#4f321e", 4.0, 0);
  roughLine(ctx, 0, 2, 0, -16, "#3a2214", 3.6, 0);
  // Ложе и плечи
  roughPoly(ctx, [[-24, -20], [22, -20], [22, -13], [-24, -13]], "#694126", 1.8, 0.2);
  ctx.strokeStyle = "#8a5a36";
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(8, -28);
  ctx.quadraticCurveTo(24, -16, 8, -4);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Тетива и болт
  roughLine(ctx, 8, -28, -14, -16.5, "#dfd4be", 1.2, 0);
  roughLine(ctx, -14, -16.5, 8, -4, "#dfd4be", 1.2, 0);
  roughLine(ctx, -16, -16.5, 28, -16.5, "#e2e8f0", 2.2, 0);
  roughPoly(ctx, [[28, -16.5], [22, -20], [22, -13]], "#cbd5e1", 1.0, 0);
  ctx.restore();
}

function drawBrazier(ctx, x, y, sc = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  roughLine(ctx, 0, 4, -12, 22, "#475569", 3.2, 0);
  roughLine(ctx, 0, 4, 12, 22, "#475569", 3.2, 0);
  roughPoly(ctx, [[-15, -2], [15, -2], [10, 9], [-10, 9]], "#b45309", 1.9, 0.2);
  ctx.restore();
}

function drawBanner(ctx, x, y, colorTop, colorBot, label, t, ph) {
  const sway = Math.sin(t * 2.2 + ph) * 3.0;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#2b303e";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.fillRect(-14, -3, 28, 5);
  ctx.strokeRect(-14, -3, 28, 5);

  ctx.beginPath();
  ctx.moveTo(-11, 2);
  ctx.lineTo(11, 2);
  ctx.quadraticCurveTo(11 + sway * 0.4, 24, 11 + sway, 46);
  ctx.lineTo(sway * 0.85, 38);
  ctx.lineTo(-11 + sway, 46);
  ctx.quadraticCurveTo(-11 + sway * 0.4, 24, -11, 2);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 2, 0, 46);
  g.addColorStop(0, colorTop);
  g.addColorStop(1, colorBot);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = "#f5c556";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = "#fef3c7";
  ctx.font = "700 10px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, sway * 0.3, 22);
  ctx.restore();
}

// =========================================================================
// СТАТИЧНАЯ СЦЕНА БАШНИ (Ур. 0–4) — запекается в 2x оффскрин-холст
// =========================================================================
function drawStaticTower(ctx, lvl) {
  const rng = mulberry32(7211 + lvl * 179);

  // 1. НОЧНОЕ НЕБО + ЗВЁЗДЫ + ЛУНА
  const skyG = ctx.createLinearGradient(0, 0, 0, 560);
  if (lvl === 0) {
    skyG.addColorStop(0, "#05070e");
    skyG.addColorStop(0.6, "#0d1322");
    skyG.addColorStop(1, "#181d2b");
  } else {
    skyG.addColorStop(0, "#060916");
    skyG.addColorStop(0.58, "#121a30");
    skyG.addColorStop(1, "#222436");
  }
  ctx.fillStyle = skyG;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  for (let i = 0; i < 64; i++) {
    ctx.fillStyle = `rgba(226,238,255,${(0.2 + rng() * 0.52).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(rng() * SCENE_W, rng() * 340, 0.6 + rng() * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(32, 38, 60, 0.28)";
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(80 + i * 112, 92 + (i % 3) * 32, 86, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const mx = 466, my = 128;
  const mGlow = ctx.createRadialGradient(mx, my, 10, mx, my, 98);
  mGlow.addColorStop(0, "rgba(210,228,255,0.22)");
  mGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = mGlow;
  ctx.beginPath(); ctx.arc(mx, my, 98, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx, my, 29, 0, Math.PI * 2); ctx.fillStyle = "#dce6f5"; ctx.fill();
  ctx.beginPath(); ctx.arc(mx - 10, my - 4, 25, 0, Math.PI * 2); ctx.fillStyle = lvl === 0 ? "#080c17" : "#0b1022"; ctx.fill();

  // Дальние силуэты гор
  ctx.fillStyle = "#090b13";
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(0, 422); ctx.lineTo(106, 368); ctx.lineTo(220, 434);
  ctx.lineTo(396, 438); ctx.lineTo(504, 362); ctx.lineTo(600, 408);
  ctx.lineTo(600, 560);
  ctx.closePath();
  ctx.fill();

  // 2. СКАЛЬНЫЙ УТЁС И КАМЕННАЯ ТРОПА СО СТУПЕНЯМИ СЛЕВА
  const cliffY = 532;
  const cliffG = ctx.createLinearGradient(0, cliffY, 0, SCENE_H);
  cliffG.addColorStop(0, "#242230");
  cliffG.addColorStop(0.55, "#13121c");
  cliffG.addColorStop(1, "#07060b");
  ctx.fillStyle = cliffG;
  ctx.beginPath();
  ctx.moveTo(0, 620);
  ctx.lineTo(132, cliffY + 12);
  ctx.lineTo(196, cliffY);
  ctx.lineTo(418, cliffY);
  ctx.lineTo(492, cliffY + 18);
  ctx.lineTo(600, 620);
  ctx.lineTo(600, SCENE_H);
  ctx.lineTo(0, SCENE_H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Каменная площадка вершины утёса
  fillClippedStone(
    ctx,
    (p) => p.rect(180, cliffY - 6, 240, 22),
    180, cliffY - 6, 420, cliffY + 16, 28, 16, rng, "#524c5f", "#231f2e", 0.14
  );

  // Каменные ступени слева
  for (let i = 0; i < 6; i++) {
    const sx = 176 - i * 24;
    const sy = cliffY + 12 + i * 20;
    drawStone(ctx, sx, sy, 66, 16, rng, "#4a4457", "#211d2b", 0.18, true);
  }
  // Перила вдоль тропы
  roughLine(ctx, 184, cliffY - 12, 68, cliffY + 98, "#472c1a", 4.0, 0);
  for (let i = 0; i < 4; i++) {
    const px = 176 - i * 34;
    const py = cliffY - 4 + i * 34;
    roughLine(ctx, px, py, px, py + 24, "#3b2314", 3.6, 0);
  }

  // 3. ОСНОВНОЕ ЗДАНИЕ ПО УРОВНЮ (0 -> 4)
  const cx = 300;
  const baseY = cliffY - 4;

  if (lvl === 0) {
    // Заброшенные руины фундамента + обломки балок + лужа
    fillClippedStone(
      ctx,
      (p) => {
        p.moveTo(222, baseY); p.lineTo(222, baseY - 68); p.lineTo(248, baseY - 82);
        p.lineTo(276, baseY - 56); p.lineTo(318, baseY - 64); p.lineTo(346, baseY - 48);
        p.lineTo(378, baseY - 76); p.lineTo(378, baseY);
      },
      222, baseY - 84, 378, baseY, 26, 18, rng, "#423e4f", "#1b1924", 0.42
    );
    roughLine(ctx, 262, baseY - 58, 286, baseY - 118, "#472d1c", 5.5, 0);
    roughLine(ctx, 336, baseY - 54, 318, baseY - 104, "#3c2518", 5.0, 0);
  } else if (lvl === 1) {
    // Деревянная дозорная вышка + приставная лестница + крытая будка
    [252, 348].forEach((tx) => drawWoodPlank(ctx, tx - 6, 304, 12, baseY - 304, "#5c3920", "#26150b", true));
    // Крестовые раскосы
    for (let y = 336; y < baseY - 32; y += 64) {
      roughLine(ctx, 252, y, 348, y + 60, "#4a2e1b", 5.0, 0);
      roughLine(ctx, 348, y, 252, y + 60, "#4a2e1b", 5.0, 0);
      drawWoodPlank(ctx, 244, y - 4, 112, 8, "#694126", "#2c180c", false);
    }
    // Площадка наверху + крыша будки
    drawWoodPlank(ctx, 232, 300, 136, 14, "#6e4426", "#2c180c", false);
    drawWoodPlank(ctx, 236, 236, 8, 66, "#54341e", "#24140b", true);
    drawWoodPlank(ctx, 356, 236, 8, 66, "#54341e", "#24140b", true);
    roughPoly(ctx, [[222, 240], [300, 198], [378, 240]], "#473528", 2.6, 0);
    // Приставная лестница слева
    roughLine(ctx, 266, baseY, 266, 314, "#694126", 3.6, 0);
    roughLine(ctx, 286, baseY, 286, 314, "#694126", 3.6, 0);
    for (let ly = baseY - 18; ly > 316; ly -= 20) {
      roughLine(ctx, 266, ly, 286, ly, "#7c4e2e", 2.4, 0);
    }
    // Сигнальный костёр справа у подножия
    drawStone(ctx, 392, baseY - 6, 36, 10, rng, "#4a4457", "#211d2b", 0.1, true);
  } else {
    // Ур. 2–4: Массивная сужающаяся каменная башня!
    const topY = lvl === 2 ? 326 : lvl === 3 ? 286 : 254;
    const bHalf = lvl >= 4 ? 86 : 74;
    const tHalf = lvl >= 4 ? 72 : 62;

    fillClippedStone(
      ctx,
      (p) => {
        p.moveTo(cx - tHalf, topY);
        p.lineTo(cx + tHalf, topY);
        p.lineTo(cx + bHalf, baseY);
        p.lineTo(cx - bHalf, baseY);
      },
      cx - bHalf, topY, cx + bHalf, baseY, 28, 20, rng,
      lvl >= 4 ? "#635c70" : "#524c5f",
      lvl >= 4 ? "#272333" : "#221e2b",
      lvl === 2 ? 0.14 : 0.05
    );

    // Кованая дубовая дверь у подножия башни
    ctx.beginPath();
    ctx.moveTo(cx - 22, baseY);
    ctx.lineTo(cx - 22, baseY - 46);
    ctx.arc(cx, baseY - 46, 22, Math.PI, 0);
    ctx.lineTo(cx + 22, baseY);
    ctx.closePath();
    ctx.fillStyle = "#4d2f1a";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.arc(cx + 9, baseY - 26, 3.8, 0, Math.PI * 2); ctx.stroke();

    // Узкие бойницы на теле башни (светящиеся тёплым огнём)
    const slits = lvl === 2 ? [[cx, 404]] : lvl === 3 ? [[cx, 412], [cx - 24, 344], [cx + 24, 344]] : [[cx, 412], [cx - 28, 342], [cx + 28, 342]];
    slits.forEach(([sx, sy]) => {
      ctx.fillStyle = "#fb923c";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.fillRect(sx - 5, sy - 14, 10, 28);
      ctx.strokeRect(sx - 5, sy - 14, 10, 28);
    });

    if (lvl === 2) {
      // Деревянная крытая галерея (гурдиция) поверх каменной башни — внутри стоит ЛУЧНИК!
      drawWoodPlank(ctx, cx - 78, topY - 12, 156, 14, "#694126", "#2c180c", false);
      drawWoodPlank(ctx, cx - 74, topY - 72, 8, 60, "#52321d", "#24140b", true);
      drawWoodPlank(ctx, cx + 66, topY - 72, 8, 60, "#52321d", "#24140b", true);
      // Подкосы
      roughLine(ctx, cx - 70, topY + 2, cx - 52, topY + 22, "#422716", 4.5, 0);
      roughLine(ctx, cx + 70, topY + 2, cx + 52, topY + 22, "#422716", 4.5, 0);
      // Двускатная крыша галереи
      roughPoly(ctx, [[cx - 90, topY - 68], [cx, topY - 114], [cx + 90, topY - 68]], "#3f3838", 2.8, 0);
      // Парапет-бортик перед лучником рисуется поверх него в живом слое!
      drawBrazier(ctx, 404, baseY - 22, 0.92);
    } else {
      // Ур. 3–4: Каменные машикули, боевая площадка, зубцы-мерлоны и крытая колокольня!
      const pL = cx - tHalf - 16;
      const pR = cx + tHalf + 16;
      // Кронштейны-машикули
      for (let mx2 = pL + 10; mx2 <= pR - 10; mx2 += 24) {
        drawStone(ctx, mx2 - 6, topY - 6, 12, 18, rng, "#6c647a", "#2b2536", 0.02, true);
      }
      // Нависающий парапет
      fillClippedStone(
        ctx,
        (p) => p.rect(pL, topY - 34, pR - pL, 28),
        pL, topY - 34, pR, topY - 6, 26, 16, rng, "#6e667c", "#2d2838", 0.03
      );
      // Зубцы-мерлоны по краям
      for (let x = pL; x < pR; x += 28) {
        drawStone(ctx, x, topY - 52, 18, 18, rng, "#7b738c", "#322c3e", 0.02, true);
      }

      // Навес колокольни с сигнальным колоколом на Ур. 3–4
      const bX = lvl >= 4 ? cx - 22 : cx;
      const bTop = topY - 112;
      drawWoodPlank(ctx, bX - 32, bTop + 14, 7, 64, "#52321d", "#24140b", true);
      drawWoodPlank(ctx, bX + 25, bTop + 14, 7, 64, "#52321d", "#24140b", true);
      roughPoly(ctx, [[bX - 44, bTop + 16], [bX, bTop - 16], [bX + 44, bTop + 16]], lvl >= 4 ? "#475569" : "#4a2e1b", 2.6, 0);
      // Бронзовый тревожный колокол
      ctx.beginPath();
      ctx.moveTo(bX - 8, bTop + 26);
      ctx.lineTo(bX + 8, bTop + 26);
      ctx.quadraticCurveTo(bX + 14, bTop + 46, bX + 16, bTop + 50);
      ctx.lineTo(bX - 16, bTop + 50);
      ctx.quadraticCurveTo(bX - 14, bTop + 46, bX - 8, bTop + 26);
      ctx.closePath();
      ctx.fillStyle = "#d9a23d";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Тяжёлая станковая баллиста справа на боевой площадке
      drawBallista(ctx, cx + 44, topY - 34, lvl >= 4 ? 1.05 : 0.92);

      // Угловые сигнальные жаровни
      drawBrazier(ctx, pL + 10, topY - 72, 0.92);
      if (lvl >= 4) {
        drawBrazier(ctx, pR - 10, topY - 72, 0.92);
      }
    }
  }

  // Мягкая виньетка
  const vig = ctx.createRadialGradient(SCENE_W * 0.5, SCENE_H * 0.48, 175, SCENE_W * 0.5, SCENE_H * 0.5, 470);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(4,3,8,0.68)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
}

// =========================================================================
// ФАБРИКА ЖИВОЙ СЦЕНЫ БАШНИ (Дозор Рубежей v3.1)
// =========================================================================
export function createWatchtowerGarrison() {
  const glowAmber = makeGlowSprite(255, 168, 56);
  const glowFire  = makeGlowSprite(255, 96, 28);
  const glowSmoke = makeGlowSprite(194, 202, 222);

  let bakedCanvas = null;
  let bakedLvl = -1;

  // Фиксированный пул капель дождя (Ур. 0)
  const drops = [];
  for (let i = 0; i < 46; i++) {
    drops.push({ x: (i * 41) % SCENE_W, y: (i * 73) % SCENE_H, len: 12 + (i % 4) * 5, spd: 325 + (i % 5) * 32 });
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
    drawStaticTower(ctx, lvl);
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

      const cx = 300;
      const baseY = 528;
      let flk = 1;

      if (lvl === 1) {
        // Дозорный в деревянной будке наверху с фонарём
        drawGarrisonGuard(ctx, 300, 302, 0.92, "lookout", t, 0.2);
        flk = drawFlame(ctx, 410, baseY - 6, 1.05, t, 1.4);
        // Дым из костра
        for (let i = 0; i < 4; i++) {
          const cyc = (t * 0.26 + i / 4) % 1;
          const sx = 410 + cyc * 34 + Math.sin(t * 1.6 + i) * 5;
          const sy = baseY - 34 - cyc * 62;
          const sz = 20 + cyc * 30;
          ctx.save();
          ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.22;
          ctx.drawImage(glowSmoke, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
          ctx.restore();
        }
      } else if (lvl === 2) {
        // ЛУЧНИК в деревянной галерее наверху (заменён вместо копейщика!)
        drawGarrisonGuard(ctx, 300, 326, 0.94, "archer", t, 0.5);
        // Деревянный бортик-парапет перед лучником
        drawWoodPlank(ctx, cx - 76, 294, 152, 20, "#694126", "#2c180c", false);
        flk = drawFlame(ctx, 404, baseY - 24, 0.95, t, 0.8);
      } else if (lvl >= 3) {
        const topY = lvl === 3 ? 286 : 254;
        const tHalf = lvl >= 4 ? 72 : 62;
        const pL = cx - tHalf - 16;
        const pR = cx + tHalf + 16;

        // Гарнизон наверху башни
        drawGarrisonGuard(ctx, cx - 22, topY - 32, 0.88, "archer", t, 0.3);
        drawGarrisonGuard(ctx, cx + 18, topY - 32, 0.88, "guard", t, 1.9);
        if (lvl >= 4) {
          drawGarrisonGuard(ctx, cx - 52, topY - 32, 0.86, "lookout", t, 2.7);
          // Знамёна d4 / d8 на парапете
          drawBanner(ctx, cx - 42, topY - 28, "#2563eb", "#1e3a8a", "d4", t, 0.6);
          drawBanner(ctx, cx + 42, topY - 28, "#9333ea", "#4c1d95", "d8", t, 2.1);
        }

        // Живое пламя угловых сигнальных жаровен
        flk = drawFlame(ctx, pL + 10, topY - 74, 0.92, t, 1.1);
        if (lvl >= 4) {
          drawFlame(ctx, pR - 10, topY - 74, 0.92, t, 3.3);
        }
      }

      // Световые ореолы (Screen blend, 0 shadowBlur!)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      if (lvl === 1) {
        ctx.globalAlpha = 0.52 * flk;
        ctx.drawImage(glowFire, 356, baseY - 70, 108, 108);
        ctx.globalAlpha = 0.36 * flk;
        ctx.drawImage(glowAmber, 272, 232, 68, 68);
      } else if (lvl === 2) {
        ctx.globalAlpha = 0.48 * flk;
        ctx.drawImage(glowAmber, 356, baseY - 76, 96, 96);
      } else if (lvl >= 3) {
        const topY = lvl === 3 ? 286 : 254;
        const tHalf = lvl >= 4 ? 72 : 62;
        const pL = cx - tHalf - 16;
        const pR = cx + tHalf + 16;
        ctx.globalAlpha = 0.52 * flk;
        ctx.drawImage(glowAmber, pL - 44, topY - 128, 108, 108);
        if (lvl >= 4) {
          ctx.drawImage(glowAmber, pR - 64, topY - 128, 108, 108);
        }
      }
      ctx.restore();

      // Косой дождь на Ур. 0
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
        ctx.restore();
      }
    },

    dispose() {
      [bakedCanvas, glowAmber, glowFire, glowSmoke].forEach((c) => {
        if (c) { c.width = 1; c.height = 1; }
      });
      bakedCanvas = null;
    }
  };
}
