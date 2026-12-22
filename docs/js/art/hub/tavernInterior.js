// =========================================================================
// ТАВЕРНА «ПОСЛЕДНЯЯ ГРАНЬ» — ИНТЕРЬЕР ЗАЛА И ГЕРОИ (v2.0, Ур. 0–4)
// Точное соответствие этажности фасаду (1 этаж на Ур. 0–1, 2 этажа на Ур. 2–4),
// клиппированная каменная кладка на тёмном растворе, 11-клинчатый камин + дракон,
// дубовый шкаф бара в глубине, карта подземелья, канделябр слева и 6 героев!
// =========================================================================

import { createTavernHeroes } from "../heroes/tavernHeroes.js?v=20";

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
  grad.addColorStop(0.32, `rgba(${r},${g},${b},0.40)`);
  grad.addColorStop(0.7, `rgba(${r},${g},${b},0.10)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

function drawStone(ctx, x, y, w, h, rng, cTop, cBot, mossChance = 0.14) {
  const cut = Math.min(4.0, w * 0.15, h * 0.22);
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
  ctx.moveTo(x + w - 3.5, y + cut);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x + cut, y + h - 3);
  ctx.lineTo(x + w - 3.5, y + h - 3);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(8,6,12,0.48)";
  ctx.lineWidth = 0.9;
  if (rng() < 0.55) {
    const sx = x + w * (0.2 + rng() * 0.45);
    const sy = y + h * (0.25 + rng() * 0.4);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + w * 0.18, sy + h * 0.22);
    ctx.stroke();
  }
  if (rng() < mossChance) {
    ctx.fillStyle = "#2b4a26";
    ctx.beginPath();
    ctx.ellipse(x + w * (0.25 + rng() * 0.5), y + h * 0.88, 3.4, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

function fillClippedStoneWall(ctx, pathFn, x0, y0, x1, y1, stepX, stepY, rng, cTop, cBot, mossChance = 0.14) {
  ctx.save();
  ctx.beginPath();
  pathFn(ctx);
  ctx.closePath();
  // Тёмный раствор без светлых углов!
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
  ctx.lineWidth = 2.0;
  ctx.strokeRect(x, y, w, h);
}

function drawRoseInterior(ctx, cx, cy, R) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, R + 7, 0, Math.PI * 2);
  ctx.fillStyle = "#2b2538";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.0;
  ctx.stroke();

  const cols = ["#e11d48", "#f59e0b", "#38bdf8", "#8b5cf6", "#ef4444", "#fbbf24", "#22d3ee", "#a855f7", "#f43f5e", "#f59e0b", "#60a5fa", "#c084fc"];
  for (let i = 0; i < 12; i++) {
    const a0 = (i * Math.PI * 2) / 12;
    const a1 = ((i + 1) * Math.PI * 2) / 12;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R, a0, a1);
    ctx.closePath();
    ctx.fillStyle = cols[i];
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.50, 0, Math.PI * 2);
  ctx.fillStyle = "#fef3c7";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();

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
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

// Готический каменный барельеф дракона над очагом (Ур. 4)
function drawDragonRelief(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  // Каменный щит-медальон
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 30, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#25202e";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Рога дракона
  ctx.fillStyle = "#5c556a";
  ctx.beginPath();
  ctx.moveTo(-14, -14); ctx.quadraticCurveTo(-30, -30, -34, -18); ctx.lineTo(-20, -6); ctx.closePath();
  ctx.moveTo(14, -14); ctx.quadraticCurveTo(30, -30, 34, -18); ctx.lineTo(20, -6); ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Скульптурный череп дракона
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(19, -12); ctx.lineTo(22, 4); ctx.lineTo(12, 22);
  ctx.lineTo(0, 28); ctx.lineTo(-12, 22); ctx.lineTo(-22, 4); ctx.lineTo(-19, -12);
  ctx.closePath();
  const dg = ctx.createLinearGradient(0, -24, 0, 28);
  dg.addColorStop(0, "#756e85");
  dg.addColorStop(0.6, "#453e52");
  dg.addColorStop(1, "#221d2b");
  ctx.fillStyle = dg;
  ctx.fill();
  ctx.stroke();

  // Гребень, глазницы и пылающая пасть с клыками
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.ellipse(-9, -4, 4.2, 2.2, 0.25, 0, Math.PI * 2);
  ctx.ellipse(9, -4, 4.2, 2.2, -0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#b45309";
  ctx.beginPath();
  ctx.moveTo(-11, 10); ctx.lineTo(11, 10); ctx.lineTo(8, 20); ctx.lineTo(-8, 20); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fef3c7";
  [-8, -2, 4].forEach((tx) => {
    ctx.beginPath(); ctx.moveTo(tx, 10); ctx.lineTo(tx + 2, 16); ctx.lineTo(tx + 4, 10); ctx.closePath(); ctx.fill();
  });
  ctx.restore();
}

// Детальная карта подземелья на столе (с комнатами, коридорами, розой ветров и красным X)
function drawDungeonMap(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  // Пергаментный свиток с лёгкой волной краёв
  ctx.beginPath();
  ctx.moveTo(-74, -22); ctx.quadraticCurveTo(0, -25, 74, -22);
  ctx.lineTo(82, 26); ctx.quadraticCurveTo(0, 29, -82, 26);
  ctx.closePath();
  const mg = ctx.createLinearGradient(0, -24, 0, 28);
  mg.addColorStop(0, "#f5ead2");
  mg.addColorStop(1, "#cdb992");
  ctx.fillStyle = mg;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Контуры комнат подземелья и коридоров
  ctx.strokeStyle = "rgba(68, 44, 24, 0.72)";
  ctx.lineWidth = 1.25;
  ctx.strokeRect(-56, -12, 20, 14);
  ctx.strokeRect(-22, -16, 22, 16);
  ctx.strokeRect(14, -10, 18, 13);
  ctx.strokeRect(-38, 6, 18, 12);
  ctx.strokeRect(2, 8, 20, 12);

  ctx.beginPath();
  ctx.moveTo(-36, -5); ctx.lineTo(-22, -5);
  ctx.moveTo(0, -6); ctx.lineTo(14, -4);
  ctx.moveTo(-12, 0); ctx.lineTo(-20, 6);
  ctx.moveTo(-20, 12); ctx.lineTo(2, 14);
  ctx.stroke();

  // Пунктирный маршрут похода к красному крестику X
  ctx.strokeStyle = "#b91c1c";
  ctx.lineWidth = 1.7;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(-46, -4);
  ctx.quadraticCurveTo(-12, -10, 12, 12);
  ctx.quadraticCurveTo(32, 16, 52, 8);
  ctx.stroke();
  ctx.setLineDash([]);

  // Красный X цели
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(47, 3); ctx.lineTo(57, 13);
  ctx.moveTo(57, 3); ctx.lineTo(47, 13);
  ctx.stroke();

  // Мини-роза ветров слева внизу свитка
  ctx.strokeStyle = "rgba(68, 44, 24, 0.8)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-58, 8); ctx.lineTo(-58, 20);
  ctx.moveTo(-64, 14); ctx.lineTo(-52, 14);
  ctx.stroke();
  ctx.restore();
}

// СЛОЙ 1: Задник зала (стены, потолок/2-й этаж, камин, шкаф бара, пол и ковёр)
function drawStaticBack(ctx, lvl) {
  const rng = mulberry32(8191 + lvl * 173);
  const isTwoStory = lvl >= 2;

  // Глубокий фон помещения
  ctx.fillStyle = "#0b0812";
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  // Координаты геометрии (1-этажный низкий потолок на Ур. 0–1, высокий 2-этажный на Ур. 2–4!)
  const wallL = 96, wallR = 504;
  const floorY = 472;
  const ceilY = isTwoStory ? 112 : 300;
  const lowerWallTop = isTwoStory ? 314 : 300;

  // 1. ВЕРХНИЙ ЯРУС / СТРОПИЛЬНЫЙ ПОТОЛОК
  if (isTwoStory) {
    // 2-й этаж: фахверковая верхняя стена с Витражом-Розой (Ур. 4) или арочными окнами (Ур. 2–3)
    const upG = ctx.createLinearGradient(0, ceilY, 0, lowerWallTop);
    upG.addColorStop(0, "#241d2d");
    upG.addColorStop(1, "#3d3336");
    ctx.fillStyle = upG;
    ctx.fillRect(wallL, ceilY, wallR - wallL, lowerWallTop - ceilY);

    // Боковые перспективные тёмные стены 2-го этажа
    ctx.fillStyle = "#161220";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wallL, ceilY); ctx.lineTo(wallL, floorY); ctx.lineTo(0, 560); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(SCENE_W, 0); ctx.lineTo(wallR, ceilY); ctx.lineTo(wallR, floorY); ctx.lineTo(SCENE_W, 560); ctx.closePath(); ctx.fill();

    // Потолочные дубовые стропила-балки наверху
    for (let by = 18; by <= ceilY; by += 34) {
      drawWoodPlank(ctx, 0, by, SCENE_W, 14, "#3b2315", "#1c0f09", rng);
    }

    // Фахверковые столбы верхнего яруса
    [wallL, wallL + 108, wallR - 118, wallR - 10].forEach((bx) => {
      drawWoodPlank(ctx, bx, ceilY, 10, lowerWallTop - ceilY, "#4a2c18", "#22120a", rng, true);
    });

    if (lvl === 4) {
      drawRoseInterior(ctx, 300, 212, 58);
      // Тёмные готические арки по бокам от витража
      [158, 442].forEach((ax) => {
        ctx.beginPath();
        ctx.moveTo(ax - 24, lowerWallTop - 22);
        ctx.lineTo(ax - 24, 216);
        ctx.quadraticCurveTo(ax, 178, ax + 24, 216);
        ctx.lineTo(ax + 24, lowerWallTop - 22);
        ctx.closePath();
        ctx.fillStyle = "#121628";
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      });
    } else {
      // Два высоких арочных окна 2-го этажа на Ур. 2–3
      [252, 348].forEach((wx) => {
        ctx.beginPath();
        ctx.moveTo(wx - 28, lowerWallTop - 26);
        ctx.lineTo(wx - 28, 212);
        ctx.arc(wx, 212, 28, Math.PI, 0);
        ctx.lineTo(wx + 28, lowerWallTop - 26);
        ctx.closePath();
        const wg = ctx.createLinearGradient(0, 180, 0, lowerWallTop - 26);
        wg.addColorStop(0, "#1d2b4f");
        wg.addColorStop(1, "#0d1224");
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(wx, 184); ctx.lineTo(wx, lowerWallTop - 26);
        ctx.moveTo(wx - 28, 232); ctx.lineTo(wx + 28, 232);
        ctx.stroke();
      });
    }

    // Деревянный балкон-антресоль с балясинами на Ур. 2–4
    drawWoodPlank(ctx, wallL - 8, lowerWallTop - 8, wallR - wallL + 16, 12, "#5c3820", "#29160c", rng);
    drawWoodPlank(ctx, wallL - 8, lowerWallTop - 44, wallR - wallL + 16, 8, "#663e24", "#2c180d", rng);
    for (let bx = wallL + 8; bx < wallR - 6; bx += 22) {
      drawWoodPlank(ctx, bx, lowerWallTop - 36, 7, 28, "#4c2d19", "#21120a", rng, true);
    }

    // Лестница на балкон слева у камина (никогда не пересекается с баром!)
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(148, lowerWallTop); ctx.lineTo(192, floorY - 6);
    ctx.moveTo(176, lowerWallTop); ctx.lineTo(220, floorY - 6);
    ctx.stroke();
    ctx.strokeStyle = "#54331d";
    ctx.lineWidth = 4.4;
    ctx.stroke();
    for (let i = 1; i <= 7; i++) {
      const f = i / 8;
      const sx = 148 + f * 44;
      const sy = lowerWallTop + f * (floorY - 6 - lowerWallTop);
      drawWoodPlank(ctx, sx, sy, 28, 6, "#5e3a21", "#2a170c", rng);
    }
    ctx.restore();

    // Багровые знамёна на балконе (Ур. 4)
    if (lvl === 4) {
      [212, 368].forEach((bx) => {
        ctx.beginPath();
        ctx.moveTo(bx, lowerWallTop - 36); ctx.lineTo(bx + 20, lowerWallTop - 36);
        ctx.lineTo(bx + 20, lowerWallTop + 34); ctx.lineTo(bx + 10, lowerWallTop + 46);
        ctx.lineTo(bx, lowerWallTop + 34); ctx.closePath();
        ctx.fillStyle = "#991b1b";
        ctx.fill();
        ctx.strokeStyle = "#f5c556";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.stroke();
      });
    }
  } else {
    // 1-ЭТАЖНЫЙ НИЗКИЙ ЗАЛ НА УР. 0–1 (строго соответствует 1-этажному фасаду!)
    // Наклонная тёмная крыша-потолок над залом
    ctx.fillStyle = "#120f1a";
    ctx.fillRect(0, 0, SCENE_W, ceilY);
    for (let by = 32; by < ceilY; by += 44) {
      drawWoodPlank(ctx, 0, by, SCENE_W, 14, "#382215", "#190e09", rng);
    }
    // На Ур. 0 — пролом в крыше с ночным небом и серпом луны!
    if (lvl === 0) {
      ctx.beginPath();
      ctx.moveTo(212, 160); ctx.lineTo(386, 160); ctx.lineTo(356, ceilY); ctx.lineTo(240, ceilY);
      ctx.closePath();
      const holeG = ctx.createLinearGradient(0, 160, 0, ceilY);
      holeG.addColorStop(0, "#0a1022");
      holeG.addColorStop(1, "#18223d");
      ctx.fillStyle = holeG;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.0;
      ctx.stroke();
      // Луна в дыре
      ctx.beginPath(); ctx.arc(332, 224, 18, 0, Math.PI * 2); ctx.fillStyle = "#dce6f5"; ctx.fill();
      ctx.beginPath(); ctx.arc(325, 221, 16, 0, Math.PI * 2); ctx.fillStyle = "#10182e"; ctx.fill();
      // Обломки балок
      ctx.strokeStyle = "#4a2c18"; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(222, 162); ctx.lineTo(256, ceilY);
      ctx.moveTo(372, 162); ctx.lineTo(342, ceilY);
      ctx.stroke();
    }
  }

  // 2. КАМЕННАЯ ЗАДНЯЯ СТЕНА ПЕРВОГО ЭТАЖА (строго на тёмном растворе, без серых плит!)
  fillClippedStoneWall(
    ctx,
    (c) => c.rect(wallL, lowerWallTop, wallR - wallL, floorY - lowerWallTop),
    wallL, lowerWallTop, wallR, floorY, 34, 24, rng,
    lvl >= 2 ? "#574d5e" : "#444052",
    lvl >= 2 ? "#282230" : "#1d1a26",
    lvl === 0 ? 0.34 : 0.10
  );

  // Боковые каменные стены (в 3/4 перспективе)
  fillClippedStoneWall(
    ctx,
    (c) => {
      c.moveTo(0, lowerWallTop - 36);
      c.lineTo(wallL, lowerWallTop);
      c.lineTo(wallL, floorY);
      c.lineTo(0, 560);
    },
    0, lowerWallTop - 36, wallL, 560, 32, 24, rng,
    "#3d3748", "#1a1622", lvl === 0 ? 0.32 : 0.08
  );

  // Доска заказов / объявлений по центру каменной стены (Ур. 2–4)
  if (lvl >= 2) {
    drawWoodPlank(ctx, 250, lowerWallTop + 26, 100, 68, "#52321d", "#29170d", rng);
    [[260, 36, 22, 26], [292, 32, 24, 30], [322, 46, 20, 24]].forEach(([px, dy, pw, ph]) => {
      ctx.fillStyle = "#f2e6ca";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.fillRect(px, lowerWallTop + dy, pw, ph);
      ctx.strokeRect(px, lowerWallTop + dy, pw, ph);
      ctx.strokeStyle = "rgba(40,26,14,0.6)";
      ctx.beginPath();
      ctx.moveTo(px + 4, lowerWallTop + dy + 8); ctx.lineTo(px + pw - 4, lowerWallTop + dy + 8);
      ctx.moveTo(px + 4, lowerWallTop + dy + 14); ctx.lineTo(px + pw - 5, lowerWallTop + dy + 14);
      ctx.stroke();
    });
  } else {
    // На Ур. 0–1 — два низких арочных окна в каменной стене
    [258, 342].forEach((wx) => {
      ctx.beginPath();
      ctx.moveTo(wx - 24, lowerWallTop + 98);
      ctx.lineTo(wx - 24, lowerWallTop + 44);
      ctx.arc(wx, lowerWallTop + 44, 24, Math.PI, 0);
      ctx.lineTo(wx + 24, lowerWallTop + 98);
      ctx.closePath();
      ctx.fillStyle = "#121a30";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx, lowerWallTop + 20); ctx.lineTo(wx, lowerWallTop + 98);
      ctx.moveTo(wx - 24, lowerWallTop + 62); ctx.lineTo(wx + 24, lowerWallTop + 62);
      ctx.stroke();
      if (lvl === 0) {
        ctx.save();
        ctx.translate(wx, lowerWallTop + 64);
        ctx.rotate(-0.18);
        drawWoodPlank(ctx, -30, -5, 60, 8, "#4a2e1c", "#22130b", rng);
        ctx.restore();
      }
    });
  }

  // 3. ДОЩАТЫЙ ДУБОВЫЙ ПОЛ (в перспективе к зрителю) + КОВЁР (Ур. 3–4)
  ctx.fillStyle = "#160e0a";
  ctx.beginPath();
  ctx.moveTo(0, 560); ctx.lineTo(wallL, floorY); ctx.lineTo(wallR, floorY); ctx.lineTo(SCENE_W, 560);
  ctx.lineTo(SCENE_W, SCENE_H); ctx.lineTo(0, SCENE_H);
  ctx.closePath();
  const flG = ctx.createLinearGradient(0, floorY, 0, SCENE_H);
  flG.addColorStop(0, lvl >= 2 ? "#472c1a" : "#2f221a");
  flG.addColorStop(0.5, lvl >= 2 ? "#321e12" : "#1f1713");
  flG.addColorStop(1, "#0d090a");
  ctx.fillStyle = flG;
  ctx.fill();

  // Перспективные линии половиц
  ctx.strokeStyle = "rgba(8,5,10,0.68)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i <= 14; i++) {
    const t0 = i / 14;
    const xTop = wallL + t0 * (wallR - wallL);
    const xBot = -80 + t0 * (SCENE_W + 160);
    ctx.beginPath();
    ctx.moveTo(xTop, floorY);
    ctx.lineTo(xBot, SCENE_H);
    ctx.stroke();
  }

  // Лужа под проломом крыши на Ур. 0
  if (lvl === 0) {
    ctx.beginPath();
    ctx.ellipse(300, 548, 66, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(24, 42, 74, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "rgba(147, 197, 253, 0.35)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Багровый тканный ковёр с золотой каймой на Ур. 3–4
  if (lvl >= 3) {
    ctx.beginPath();
    ctx.moveTo(212, floorY + 18); ctx.lineTo(388, floorY + 18);
    ctx.lineTo(426, 610); ctx.lineTo(174, 610); ctx.closePath();
    const cg = ctx.createLinearGradient(0, floorY + 18, 0, 610);
    cg.addColorStop(0, "#7f1d1d");
    cg.addColorStop(1, "#450a0a");
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = "#f5c556";
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // 4. КАМИН СЛЕВА (клиппированный дымоход и корпус на тёмном растворе + 11 клинчатых камней!)
  const fpL = 18, fpR = 148, fpMantelY = 398, fpBotY = 564;
  // Дымоход уходит вверх
  fillClippedStoneWall(
    ctx,
    (c) => {
      c.moveTo(fpL + 16, isTwoStory ? 114 : 210);
      c.lineTo(fpR - 20, isTwoStory ? 124 : 220);
      c.lineTo(fpR - 4, fpMantelY);
      c.lineTo(fpL + 4, fpMantelY);
    },
    fpL, isTwoStory ? 114 : 210, fpR, fpMantelY, 30, 22, rng,
    "#574f63", "#25202e", lvl === 0 ? 0.25 : 0.06
  );

  // Нижний корпус камина (с клиппированной кладкой по бокам, БЕЗ серых плит!)
  fillClippedStoneWall(
    ctx,
    (c) => {
      c.moveTo(fpL, fpMantelY);
      c.lineTo(fpR, fpMantelY - 8);
      c.lineTo(fpR, fpBotY - 22);
      c.lineTo(fpL, fpBotY);
    },
    fpL, fpMantelY - 10, fpR, fpBotY, 28, 22, rng,
    "#5e566b", "#262130", lvl === 0 ? 0.22 : 0.05
  );

  // Каминная дубовая полка
  ctx.beginPath();
  ctx.moveTo(fpL - 6, fpMantelY - 4);
  ctx.lineTo(fpR + 6, fpMantelY - 12);
  ctx.lineTo(fpR + 6, fpMantelY + 2);
  ctx.lineTo(fpL - 6, fpMantelY + 10);
  ctx.closePath();
  ctx.fillStyle = "#52321c";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Арочная топка очага + 11 радиальных клинчатых камней
  const fcx = (fpL + fpR) * 0.5 + 2;
  const fcy = 482;
  for (let i = 0; i < 11; i++) {
    const a0 = Math.PI + (i / 11) * Math.PI;
    const a1 = Math.PI + ((i + 1) / 11) * Math.PI;
    ctx.beginPath();
    ctx.arc(fcx, fcy, 49, a0, a1);
    ctx.arc(fcx, fcy, 36, a1, a0, true);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? "#686076" : "#4f485c";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(fcx - 36, fpBotY - 14);
  ctx.lineTo(fcx - 36, fcy);
  ctx.arc(fcx, fcy, 36, Math.PI, 0);
  ctx.lineTo(fcx + 36, fpBotY - 22);
  ctx.closePath();
  ctx.fillStyle = lvl >= 1 ? "#3a1208" : "#0a0810";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Поленница дров в топке
  ctx.fillStyle = "#2b170c";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(fcx - 24, fpBotY - 30, 48, 10, 4);
  ctx.fill(); ctx.stroke();

  // Каменный барельеф дракона над камином (Ур. 4)
  if (lvl === 4) {
    drawDragonRelief(ctx, fcx - 2, fpMantelY - 52);
  }

  // 5. ДУБОВЫЙ ШКАФ БАРА С БУТЫЛКАМИ В ГЛУБИНЕ СПРАВА (строго за спиной Трактирщика!)
  if (lvl >= 1) {
    const shL = 420, shR = 574, shTop = 328, shBot = 468;
    drawWoodPlank(ctx, shL, shTop, shR - shL, shBot - shTop, "#382114", "#1b0f09", rng);
    const shelves = lvl >= 3 ? 3 : lvl === 2 ? 2 : 1;
    const botCols = ["#22c55e", "#ef4444", "#f59e0b", "#38bdf8", "#a855f7", "#eab308"];
    for (let s = 0; s < shelves; s++) {
      const sy = shBot - 22 - s * 42;
      drawWoodPlank(ctx, shL + 6, sy, shR - shL - 12, 7, "#5e3a21", "#2b180d", rng);
      for (let bx = shL + 16; bx < shR - 18; bx += 18) {
        const col = botCols[Math.floor(rng() * botCols.length)];
        const bh = 16 + Math.floor(rng() * 8);
        ctx.fillStyle = col;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(bx, sy - bh, 9, bh, 2);
        ctx.fill(); ctx.stroke();
        ctx.fillRect(bx + 2.5, sy - bh - 5, 4, 5);
        ctx.strokeRect(bx + 2.5, sy - bh - 5, 4, 5);
      }
    }
  }

  // 6. ЛЮСТРЫ-КОЛЕСА ПОД ПОТОЛКОМ (Ур. 2–4)
  if (lvl >= 2) {
    const chCoords = lvl >= 4 ? [[218, 224], [382, 224]] : [[300, 220]];
    chCoords.forEach(([cx, cy]) => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, cy - 12); ctx.stroke();
      ctx.strokeStyle = lvl >= 3 ? "#f5c556" : "#64748b";
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(cx, cy, 46, 11, 0, 0, Math.PI * 2); ctx.stroke();
      // Свечи по ободу люстры
      [-36, -14, 14, 36].forEach((dx) => {
        ctx.fillStyle = "#f5ecd8";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.fillRect(cx + dx - 2, cy - 12, 4, 11);
        ctx.strokeRect(cx + dx - 2, cy - 12, 4, 11);
      });
    });
  }
}

// СЛОЙ 2: Передняя дубовая барная стойка (компактно справа позади Кузнеца, перекрывает ноги Трактирщика!)
function drawBarCounter(ctx, lvl) {
  const rng = mulberry32(3133 + lvl * 29);
  ctx.save();
  // Фронтальная панель стойки уведена правее (x: 452..594, y: 458..524), чтобы не касаться плеча Кузнеца!
  ctx.beginPath();
  ctx.moveTo(452, 456); ctx.lineTo(596, 474); ctx.lineTo(596, 534); ctx.lineTo(452, 514);
  ctx.closePath();
  const bg = ctx.createLinearGradient(452, 456, 452, 534);
  bg.addColorStop(0, "#5e3820");
  bg.addColorStop(1, "#26150b");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Декоративные филёнки с золотой каймой на Ур. 3–4
  for (let i = 0; i < 3; i++) {
    const px = 462 + i * 42;
    const py = 468 + i * 5;
    ctx.strokeStyle = lvl >= 3 ? "#d9a23d" : "#2b170c";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(px, py, 32, 34);
  }

  // Столешница стойки
  ctx.beginPath();
  ctx.moveTo(446, 448); ctx.lineTo(598, 468); ctx.lineTo(598, 478); ctx.lineTo(446, 458);
  ctx.closePath();
  ctx.fillStyle = "#7a4a2a";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Мини-бочонок эля на краю стойки (Ур. 1+)
  if (lvl >= 1) {
    ctx.fillStyle = "#6e4326";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.roundRect(458, 428, 28, 22, 6);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// СЛОЙ 3: Большой дубовый стол героев на переднем плане (перекрывает нижнюю часть героев!)
function drawHeroTable(ctx, lvl) {
  const rng = mulberry32(9911 + lvl * 41);
  const tL = 112, tR = 478, tTop = 562, tBot = 656;

  // Глубокая тень под столом
  ctx.fillStyle = "rgba(5, 4, 8, 0.72)";
  ctx.beginPath();
  ctx.ellipse(295, tBot + 34, 198, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Массивные дубовые ножки и перекладина
  drawWoodPlank(ctx, tL + 22, tBot - 6, 18, 46, "#4a2c19", "#1e1009", rng, true);
  drawWoodPlank(ctx, tR - 40, tBot - 6, 18, 46, "#4a2c19", "#1e1009", rng, true);
  drawWoodPlank(ctx, tL + 36, tBot + 16, tR - tL - 72, 10, "#3d2415", "#1a0e08", rng);

  // Столешница трапецией в перспективе
  ctx.beginPath();
  ctx.moveTo(tL + 16, tTop);
  ctx.lineTo(tR - 16, tTop);
  ctx.lineTo(tR, tBot);
  ctx.lineTo(tL, tBot);
  ctx.closePath();
  const tg = ctx.createLinearGradient(0, tTop, 0, tBot);
  tg.addColorStop(0, lvl >= 2 ? "#6e4426" : "#4d321e");
  tg.addColorStop(1, "#321d10");
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Передний торец столешницы
  drawWoodPlank(ctx, tL, tBot, tR - tL, 14, "#4a2c18", "#1f1109", rng);

  // Продольные линии досок
  ctx.strokeStyle = "rgba(8,5,10,0.45)";
  ctx.lineWidth = 1.2;
  [tTop + 26, tTop + 56, tTop + 80].forEach((ly) => {
    ctx.beginPath();
    ctx.moveTo(tL + 10, ly);
    ctx.lineTo(tR - 10, ly);
    ctx.stroke();
  });

  // Содержимое стола по уровню!
  if (lvl === 0) {
    // Одна оплавленная свечка на пустом пыльном столе
    ctx.fillStyle = "#f5ecd8";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.fillRect(296, 594, 8, 16);
    ctx.strokeRect(296, 594, 8, 16);
  } else {
    // Детальная карта подземелья по центру (Ур. 2–4)
    if (lvl >= 2) {
      drawDungeonMap(ctx, 314, 608);
      // Два резных кубика d6 у края карты
      [[220, 622], [406, 618]].forEach(([dx, dy]) => {
        ctx.fillStyle = "#fef3c7";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(dx - 6, dy - 6, 12, 12, 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.arc(dx - 2.5, dy - 2.5, 1.3, 0, Math.PI * 2); ctx.arc(dx + 2.5, dy + 2.5, 1.3, 0, Math.PI * 2); ctx.fill();
      });
    }

    // Канделябр на 3 свечи СДВИНУТ ВЛЕВО на само дерево стола (не перекрывает карту!)
    const candX = 188, candY = 598;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(candX, candY + 18); ctx.lineTo(candX, candY - 4);
    ctx.moveTo(candX - 18, candY - 2); ctx.quadraticCurveTo(candX, candY + 8, candX + 18, candY - 2);
    ctx.stroke();
    ctx.strokeStyle = "#f5c556";
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Подставка
    ctx.fillStyle = "#d99b38";
    ctx.beginPath(); ctx.ellipse(candX, candY + 18, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    // Три свечи
    [[-18, -14], [0, -19], [18, -14]].forEach(([dx, dy]) => {
      ctx.fillStyle = "#fff8e6";
      ctx.fillRect(candX + dx - 2.5, candY + dy, 5, 13);
      ctx.strokeRect(candX + dx - 2.5, candY + dy, 5, 13);
    });

    // Деревянная кружка эля на столе перед Путником
    ctx.fillStyle = "#8c5730";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(428, 594, 15, 18, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff5d6";
    ctx.beginPath(); ctx.ellipse(435.5, 594, 7.5, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

export function createTavernInterior() {
  const heroes = createTavernHeroes();
  const glowAmber = makeGlowSprite(255, 166, 56);
  const glowFire  = makeGlowSprite(255, 108, 32);
  const glowRose  = makeGlowSprite(255, 198, 138);

  let backCanvas = null;
  let barCanvas = null;
  let tableCanvas = null;
  let bakedLvl = -1;

  const drops = [];
  for (let i = 0; i < 24; i++) {
    drops.push({ x: 242 + (i * 19) % 116, y: 200 + (i * 43) % 340, spd: 290 + (i % 4) * 35 });
  }

  function ensureBaked(lvl) {
    if (backCanvas && bakedLvl === lvl) return;
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = SCENE_W * 2;
      c.height = SCENE_H * 2;
      return c;
    };
    if (!backCanvas) backCanvas = mk();
    if (!barCanvas) barCanvas = mk();
    if (!tableCanvas) tableCanvas = mk();

    const bCtx = backCanvas.getContext("2d");
    bCtx.setTransform(2, 0, 0, 2, 0, 0);
    bCtx.clearRect(0, 0, SCENE_W, SCENE_H);
    drawStaticBack(bCtx, lvl);

    const barCtx = barCanvas.getContext("2d");
    barCtx.setTransform(2, 0, 0, 2, 0, 0);
    barCtx.clearRect(0, 0, SCENE_W, SCENE_H);
    drawBarCounter(barCtx, lvl);

    const tCtx = tableCanvas.getContext("2d");
    tCtx.setTransform(2, 0, 0, 2, 0, 0);
    tCtx.clearRect(0, 0, SCENE_W, SCENE_H);
    drawHeroTable(tCtx, lvl);

    bakedLvl = lvl;
  }

  return {
    w: SCENE_W,
    h: SCENE_H,

    draw(ctx, t, lvl = 0, heroState = {}) {
      ensureBaked(lvl);

      // 1. Задний запечённый слой зала (стены, камин, 2-й этаж, пол)
      ctx.drawImage(backCanvas, 0, 0, SCENE_W, SCENE_H);

      const flk = 0.88 + Math.sin(t * 8.4) * 0.08 + Math.sin(t * 16.5) * 0.04;

      // 2. Живой огонь в очаге (Ур. 1+)
      if (lvl >= 1) {
        const fx = 85, fy = 540;
        ctx.save();
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.moveTo(fx - 22, fy);
        ctx.quadraticCurveTo(fx - 18, fy - 42 * flk, fx + Math.sin(t * 9) * 5, fy - 62 * flk);
        ctx.quadraticCurveTo(fx + 20, fy - 38 * flk, fx + 22, fy);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.moveTo(fx - 12, fy);
        ctx.quadraticCurveTo(fx - 8, fy - 24 * flk, fx - Math.sin(t * 11) * 3, fy - 38 * flk);
        ctx.quadraticCurveTo(fx + 10, fy - 22 * flk, fx + 12, fy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 3. Трактирщик ЗА барной стойкой (Ур. 1+) -> затем сама барная стойка
      if (lvl >= 1) {
        heroes.drawKeeper(ctx, t, 514, 446, 0.88);
      }
      ctx.drawImage(barCanvas, 0, 0, SCENE_W, SCENE_H);

      // 4. Четвёрка героев за столом (рисуется ПОВЕРХ бара и ЗА столешницей!)
      heroes.drawTableHeroes(ctx, t, lvl, heroState);

      // 5. Большой дубовый стол с картой и канделябром на переднем плане
      ctx.drawImage(tableCanvas, 0, 0, SCENE_W, SCENE_H);

      // 6. Арканист на деревянном табурете у правого торца стола (передний план)
      heroes.drawArcanist(ctx, t, lvl, heroState);

      // 7. Живой световой слой (пламя камина, свечи канделябра, люстры, лучи витража — 0 shadowBlur!)
      ctx.save();
      ctx.globalCompositeOperation = "screen";

      if (lvl === 0) {
        // Огонёк одинокой свечи
        ctx.globalAlpha = 0.65 * flk;
        ctx.drawImage(glowAmber, 270, 560, 60, 60);
      } else {
        // Тёплый свет очага на пол и на Стража
        ctx.globalAlpha = 0.62 * flk;
        ctx.drawImage(glowFire, -24, 396, 224, 224);
        ctx.globalAlpha = 0.36 * flk;
        ctx.drawImage(glowAmber, 48, 434, 240, 210);

        // Огоньки трёх свечей канделябра слева на столе
        [170, 188, 206].forEach((sx, idx) => {
          const sy = idx === 1 ? 575 : 580;
          ctx.globalAlpha = 0.52 * flk;
          ctx.drawImage(glowAmber, sx - 24, sy - 24, 48, 48);
        });

        // Свет люстр
        if (lvl >= 2) {
          const chX = lvl >= 4 ? [218, 382] : [300];
          chX.forEach((cx) => {
            ctx.globalAlpha = 0.44 * flk;
            ctx.drawImage(glowAmber, cx - 84, 152, 168, 124);
          });
        }

        // Светящиеся лучи Витража-Розы на Ур. 4
        if (lvl === 4) {
          ctx.globalAlpha = 0.45 * (0.92 + Math.sin(t * 2.2) * 0.08);
          ctx.drawImage(glowRose, 198, 110, 204, 204);
        }
      }
      ctx.restore();

      // Маленькие язычки свечей поверх (normal blend)
      if (lvl === 0) {
        ctx.fillStyle = "#fff8c8";
        ctx.beginPath(); ctx.ellipse(300, 590, 2.2, 4.2 * flk, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        [170, 188, 206].forEach((sx, idx) => {
          const sy = idx === 1 ? 577 : 582;
          ctx.fillStyle = "#fff8c8";
          ctx.beginPath(); ctx.ellipse(sx, sy, 2.0, 4.0 * flk, 0, 0, Math.PI * 2); ctx.fill();
        });
      }

      // 8. Дождь сквозь пролом в крыше прямо в лужу на Ур. 0
      if (lvl === 0) {
        ctx.save();
        ctx.strokeStyle = "rgba(176, 208, 250, 0.34)";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let i = 0; i < drops.length; i++) {
          const d = drops[i];
          const py = 200 + ((d.y - 200 + t * d.spd) % 348);
          ctx.moveTo(d.x, py);
          ctx.lineTo(d.x - 1.5, py + 11);
        }
        ctx.stroke();
        const rp = (t * 1.1) % 1;
        ctx.globalAlpha = (1 - rp) * 0.5;
        ctx.beginPath();
        ctx.ellipse(300, 548, 4 + rp * 22, 1.2 + rp * 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      heroes.dispose();
      [backCanvas, barCanvas, tableCanvas, glowAmber, glowFire, glowRose].forEach((c) => {
        if (c) { c.width = 1; c.height = 1; }
      });
      backCanvas = barCanvas = tableCanvas = null;
    }
  };
}
