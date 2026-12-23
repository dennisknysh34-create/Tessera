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

function drawStone(ctx, x, y, w, h, rng, cTop, cBot, mossChance = 0.14, rimTop = false) {
  const cut = Math.min(3.6, w * 0.14, h * 0.22);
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
    ctx.strokeStyle = rimTop ? "rgba(186,230,253,0.30)" : "rgba(224,242,254,0.14)";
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
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

function drawRuneGlyph(ctx, cx, cy, sc, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.0;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(7, -2);
  ctx.lineTo(0, 11);
  ctx.lineTo(-7, -2);
  ctx.closePath();
  ctx.moveTo(0, -11);
  ctx.lineTo(0, 11);
  ctx.stroke();
  ctx.restore();
}

function drawObeliskPillar(ctx, x, baseY, w, h, lvl, rng, brokenTop = false) {
  const half = w * 0.5;
  ctx.save();
  ctx.beginPath();
  if (brokenTop) {
    ctx.moveTo(x - half, baseY);
    ctx.lineTo(x - half + 4, baseY - h);
    ctx.lineTo(x - 6, baseY - h + 14);
    ctx.lineTo(x + 8, baseY - h + 4);
    ctx.lineTo(x + half - 2, baseY - h + 18);
    ctx.lineTo(x + half, baseY);
  } else {
    ctx.moveTo(x - half, baseY);
    ctx.lineTo(x - half * 0.72, baseY - h + 38);
    ctx.lineTo(x, baseY - h);
    ctx.lineTo(x + half * 0.72, baseY - h + 38);
    ctx.lineTo(x + half, baseY);
  }
  ctx.closePath();

  const og = ctx.createLinearGradient(x - half, 0, x + half, 0);
  if (lvl === 0) {
    og.addColorStop(0, "#3b3a4a");
    og.addColorStop(0.55, "#262533");
    og.addColorStop(1, "#14131c");
  } else if (lvl <= 2) {
    og.addColorStop(0, "#50526b");
    og.addColorStop(0.52, "#32354a");
    og.addColorStop(1, "#191b29");
  } else {
    og.addColorStop(0, "#5b6285");
    og.addColorStop(0.52, "#363c59");
    og.addColorStop(1, "#191e30");
  }
  ctx.fillStyle = og;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Вертикальная грань-ребро для 3D-объёма
  ctx.strokeStyle = "rgba(186, 230, 253, 0.22)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - 2, baseY - 12);
  ctx.lineTo(x - 2, brokenTop ? baseY - h + 18 : baseY - h + 20);
  ctx.stroke();

  // Горизонтальные трещины / сколы
  ctx.strokeStyle = "rgba(6,5,12,0.55)";
  ctx.lineWidth = 1.3;
  for (let i = 1; i <= 4; i++) {
    const cy = baseY - i * (h * 0.18);
    ctx.beginPath();
    ctx.moveTo(x - half * 0.65, cy);
    ctx.lineTo(x - half * 0.1, cy + (rng() - 0.5) * 8);
    ctx.stroke();
  }

  // Светящиеся руны на теле обелиска (Ур. 1+)
  if (lvl >= 1) {
    const runeCol = lvl >= 4 ? "#e0f2fe" : lvl >= 3 ? "#7dd3fc" : "#38bdf8";
    const count = lvl === 1 ? 2 : lvl === 2 ? 3 : 4;
    for (let i = 0; i < count; i++) {
      drawRuneGlyph(ctx, x, baseY - 52 - i * 44, 0.92, runeCol);
    }
  }
  ctx.restore();
}

function drawStaticShrine(ctx, lvl) {
  const rng = mulberry32(4177 + lvl * 163);
  const cx = 300;
  const platY = 532;

  // 1. НОЧНОЕ НЕБО + ЗВЁЗДЫ + ЛУНА
  const skyG = ctx.createLinearGradient(0, 0, 0, 560);
  if (lvl === 0) {
    skyG.addColorStop(0, "#05070e");
    skyG.addColorStop(0.6, "#0d1322");
    skyG.addColorStop(1, "#181d2b");
  } else if (lvl <= 2) {
    skyG.addColorStop(0, "#040814");
    skyG.addColorStop(0.55, "#0f1c33");
    skyG.addColorStop(1, "#182842");
  } else {
    skyG.addColorStop(0, "#040816");
    skyG.addColorStop(0.52, "#102142");
    skyG.addColorStop(1, "#1c3357");
  }
  ctx.fillStyle = skyG;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  for (let i = 0; i < 68; i++) {
    ctx.fillStyle = `rgba(210,235,255,${(0.20 + rng() * 0.56).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(rng() * SCENE_W, rng() * 360, 0.6 + rng() * 1.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Лунный серп
  const mx = 466, my = 126;
  const mGlow = ctx.createRadialGradient(mx, my, 10, mx, my, 104);
  mGlow.addColorStop(0, "rgba(186,230,253,0.24)");
  mGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = mGlow;
  ctx.beginPath(); ctx.arc(mx, my, 104, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx, my, 29, 0, Math.PI * 2); ctx.fillStyle = "#e0f2fe"; ctx.fill();
  ctx.beginPath(); ctx.arc(mx - 10, my - 4, 25, 0, Math.PI * 2); ctx.fillStyle = lvl === 0 ? "#080c17" : "#0a1226"; ctx.fill();

  // Дальние силуэты скал
  ctx.fillStyle = "#090d16";
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(0, 424); ctx.lineTo(94, 378); ctx.lineTo(206, 434);
  ctx.lineTo(394, 434); ctx.lineTo(506, 374); ctx.lineTo(600, 412);
  ctx.lineTo(600, 560);
  ctx.closePath();
  ctx.fill();

  // 2. КАМЕННОЕ КАПИЩЕ И СТУПЕНЧАТЫЙ ПОМОСТ (Эллипс в 3/4 перспективе)
  const gBase = ctx.createLinearGradient(0, 496, 0, SCENE_H);
  gBase.addColorStop(0, "#191c2b");
  gBase.addColorStop(0.55, "#10121d");
  gBase.addColorStop(1, "#06070c");
  ctx.fillStyle = gBase;
  ctx.fillRect(0, 496, SCENE_W, SCENE_H - 496);

  // Внешняя терраса плитняка
  for (let r = 0; r < 12; r++) {
    const ry = 496 + r * 22;
    const cols = 12 - Math.floor(r * 0.3);
    const cw = (SCENE_W + 40) / cols;
    for (let c = 0; c < cols; c++) {
      const cx2 = -20 + c * cw + (r % 2 ? cw * 0.45 : 0);
      drawStone(ctx, cx2, ry, cw - 1.4, 21, rng, "#2e3145", "#151724", lvl === 0 ? 0.36 : 0.08, r === 0);
    }
  }

  // Круглая каменная платформа святилища
  ctx.beginPath();
  ctx.ellipse(cx, platY + 14, 206, 62, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#161926";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.0;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, platY, 198, 56, 0, 0, Math.PI * 2);
  const pg = ctx.createRadialGradient(cx, platY - 10, 16, cx, platY, 198);
  pg.addColorStop(0, lvl >= 3 ? "#394666" : "#2f334a");
  pg.addColorStop(1, "#181a28");
  ctx.fillStyle = pg;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Магический «Круг Силы» прямо на плитах святилища (Ур. 1+)
  if (lvl >= 1) {
    const radScale = lvl >= 4 ? 1.0 : lvl >= 3 ? 0.90 : lvl >= 2 ? 0.78 : 0.65;
    ctx.save();
    ctx.strokeStyle = lvl >= 4 ? "#bae6fd" : "#38bdf8";
    ctx.lineWidth = lvl >= 4 ? 2.6 : 2.0;
    ctx.beginPath();
    ctx.ellipse(cx, platY + 4, 152 * radScale, 40 * radScale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, platY + 4, 118 * radScale, 30 * radScale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 3. МАЛЫЕ РУННЫЕ СТОЛПЫ ПО КРУГУ (Ур. 2: 2 шт, Ур. 3–4: 4 шт)
  const miniPillars = lvl === 2 ? [[156, 514, 72], [444, 514, 72]]
    : lvl >= 3 ? [[136, 526, 86], [202, 488, 96], [398, 488, 96], [464, 526, 86]] : [];
  miniPillars.forEach(([px, py, ph]) => {
    drawObeliskPillar(ctx, px, py, 24, ph, lvl, rng, false);
  });

  // 4. ГЛАВНЫЙ ОБЕЛИСК ФОКУСА (Ур. 0: расколот; Ур. 1–3: целый; Ур. 4: вознесённая вершина!)
  if (lvl === 0) {
    drawObeliskPillar(ctx, cx, platY - 4, 68, 128, 0, rng, true);
    // Упавший обломок вершины на плитах слева
    ctx.save();
    ctx.translate(186, 548);
    ctx.rotate(-0.45);
    ctx.beginPath();
    ctx.moveTo(-26, 18); ctx.lineTo(-14, -22); ctx.lineTo(14, -22); ctx.lineTo(26, 18); ctx.closePath();
    ctx.fillStyle = "#2d2c3a"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.restore();
    // Лужа справа
    ctx.beginPath(); ctx.ellipse(412, 548, 40, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(18, 34, 58, 0.85)"; ctx.fill();
    ctx.strokeStyle = "rgba(148, 198, 240, 0.25)"; ctx.lineWidth = 1.2; ctx.stroke();
  } else if (lvl <= 3) {
    const h = lvl === 1 ? 228 : lvl === 2 ? 256 : 278;
    drawObeliskPillar(ctx, cx, platY - 4, 68, h, lvl, rng, false);
  } else {
    // Ур. 4: расколотый монолит-постамент (над ним в живом слое парит кристальное Око Концентрации!)
    drawObeliskPillar(ctx, cx, platY - 4, 76, 224, 4, rng, true);
  }

  // 5. КАМЕННЫЙ РУННЫЙ АЛТАРЬ ПЕРЕД ОБЕЛИСКОМ (Ур. 2+)
  if (lvl >= 2) {
    drawStone(ctx, cx - 42, platY + 18, 84, 34, rng, "#525875", "#222638", 0.04, true);
    drawStone(ctx, cx - 48, platY + 12, 96, 10, rng, "#6d7699", "#2c3148", 0.02, true);
    // Символ грани на передней стенке алтаря
    drawRuneGlyph(ctx, cx, platY + 35, 0.85, lvl >= 4 ? "#e0f2fe" : "#38bdf8");
  }

  // Мягкая виньетка
  const vig = ctx.createRadialGradient(SCENE_W * 0.5, SCENE_H * 0.48, 175, SCENE_W * 0.5, SCENE_H * 0.5, 470);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(4,6,12,0.68)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
}

// =========================================================================
// ФАБРИКА ЖИВОЙ СЦЕНЫ СВЯТИЛИЩА ФОКУСА (v1.0)
// =========================================================================
export function createShrineFocus() {
  const glowCyan = makeGlowSprite(56, 189, 248);
  const glowIce  = makeGlowSprite(186, 230, 253);
  const glowBlue = makeGlowSprite(96, 165, 250);

  let bakedCanvas = null;
  let bakedLvl = -1;

  // Фиксированные пулы частиц (0 аллокаций в кадре!)
  const drops = [];
  for (let i = 0; i < 46; i++) {
    drops.push({ x: (i * 41) % SCENE_W, y: (i * 73) % SCENE_H, len: 12 + (i % 4) * 5, spd: 325 + (i % 5) * 32 });
  }
  const motes = [];
  for (let i = 0; i < 24; i++) {
    motes.push({
      ang: (i / 24) * Math.PI * 2,
      rad: 42 + (i % 5) * 26,
      spd: 0.35 + (i % 4) * 0.14,
      yOff: (i * 19) % 180,
      r: 1.4 + (i % 3) * 0.8
    });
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
    drawStaticShrine(ctx, lvl);
    bakedLvl = lvl;
  }

  return {
    w: SCENE_W,
    h: SCENE_H,

    draw(ctx, t, lvl = 0) {
      ensureBaked(lvl);
      ctx.drawImage(bakedCanvas, 0, 0, SCENE_W, SCENE_H);

      const cx = 300;
      const platY = 532;
      const pulse = 0.88 + Math.sin(t * 2.8) * 0.12;

      // 1. Вращающиеся эфирные кольца вокруг обелиска (Ур. 3–4)
      if (lvl >= 3) {
        ctx.save();
        ctx.translate(cx, 326);
        ctx.strokeStyle = lvl >= 4 ? "rgba(186, 230, 253, 0.72)" : "rgba(56, 189, 248, 0.62)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 82, 22, Math.sin(t * 0.9) * 0.18, 0, Math.PI * 2);
        ctx.stroke();

        if (lvl >= 4) {
          ctx.strokeStyle = "rgba(125, 211, 252, 0.58)";
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.ellipse(0, -48, 108, 28, -Math.cos(t * 0.7) * 0.22, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Парящее Око Концентрации над расколотым обелиском (Ур. 4!)
      if (lvl >= 4) {
        const ey = 232 + Math.sin(t * 2.4) * 7.5;
        ctx.save();
        ctx.translate(cx, ey);
        // Вращающийся ромб-оправа
        ctx.save();
        ctx.rotate(t * 0.85);
        ctx.strokeStyle = "#f5c556";
        ctx.lineWidth = 2.6;
        ctx.strokeRect(-22, -22, 44, 44);
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.0;
        ctx.strokeRect(-20, -20, 40, 40);
        ctx.restore();
        // Кристаллическое ядро-зрачок
        ctx.beginPath();
        ctx.moveTo(0, -18); ctx.lineTo(14, 0); ctx.lineTo(0, 18); ctx.lineTo(-14, 0); ctx.closePath();
        ctx.fillStyle = "#e0f2fe";
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = "#0284c7";
        ctx.beginPath();
        ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-1.8, -1.8, 2.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Световые ореолы (Screen blend, 0 shadowBlur!)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      if (lvl >= 1) {
        ctx.globalAlpha = (lvl >= 4 ? 0.56 : 0.36) * pulse;
        ctx.drawImage(glowCyan, cx - 120, 260, 240, 240);
        ctx.globalAlpha = 0.28 * pulse;
        ctx.drawImage(glowBlue, cx - 180, platY - 70, 360, 150);
      }
      if (lvl >= 4) {
        ctx.globalAlpha = 0.72 * pulse;
        ctx.drawImage(glowIce, cx - 84, 148, 168, 168);
      }
      ctx.restore();

      // 4. Восходящие эфирные частицы Фокуса (Ур. 1+)
      if (lvl >= 1) {
        const count = lvl === 1 ? 8 : lvl === 2 ? 12 : lvl === 3 ? 18 : 24;
        ctx.save();
        for (let i = 0; i < count; i++) {
          const m = motes[i];
          const a = m.ang + t * m.spd;
          const cyc = ((m.yOff + t * 34) % 210) / 210;
          const px = cx + Math.cos(a) * m.rad * (1 - cyc * 0.35);
          const py = platY - 12 - cyc * 280;
          ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.78;
          ctx.fillStyle = i % 2 === 0 ? "#e0f2fe" : "#38bdf8";
          ctx.beginPath();
          ctx.arc(px, py, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Косой дождь на Ур. 0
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
      [bakedCanvas, glowCyan, glowIce, glowBlue].forEach((c) => {
        if (c) { c.width = 1; c.height = 1; }
      });
      bakedCanvas = null;
    }
  };
}
