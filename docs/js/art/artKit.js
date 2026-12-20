// =========================================================================
// TESSERA ART KIT — Модульный векторный рендер (стиль Darkest Dungeon)
// Предзапекание частей скелета в 2x оффскрин-спрайты + силуэтная вспышка
// 0 shadowBlur в боевом цикле, 0 мусора в памяти, единый художественный язык
// =========================================================================

export const INK = "#08050b";
export const DEEP_SHADOW = "rgba(8, 5, 11, 0.86)";

export function actRimColor(actId) {
  if (actId === 2) return "#7dd3fc";
  if (actId === 3) return "#6ee7b7";
  if (actId === 4) return "#fb923c";
  if (actId === 5) return "#bfdbfe";
  if (actId === 6) return "#f0abfc";
  return "#ffd188";
}

// Запекает одну часть тела в чёткий 2x-спрайт + белую маску вспышки при ударе
// w, h — логические размеры холста детали; px, py — координаты шарнира (pivot)
export function bakePart(w, h, px, py, drawFn) {
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.translate(px, py);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  drawFn(ctx);

  // Точная силуэтная маска вспышки (печётся 1 раз при входе в бой!)
  const hitCanvas = document.createElement("canvas");
  hitCanvas.width = canvas.width;
  hitCanvas.height = canvas.height;
  const hctx = hitCanvas.getContext("2d");
  hctx.drawImage(canvas, 0, 0);
  hctx.globalCompositeOperation = "source-in";
  hctx.fillStyle = "#fff6dc";
  hctx.fillRect(0, 0, hitCanvas.width, hitCanvas.height);

  return { canvas, hitCanvas, w, h, px, py };
}

export function disposeParts(partsObj) {
  if (!partsObj) return;
  for (const key of Object.keys(partsObj)) {
    const p = partsObj[key];
    if (p && p.canvas) {
      p.canvas.width = 1;
      p.canvas.height = 1;
    }
    if (p && p.hitCanvas) {
      p.hitCanvas.width = 1;
      p.hitCanvas.height = 1;
    }
  }
}

export function drawPart(ctx, part, hitFlash = 0) {
  if (!part) return;
  ctx.drawImage(part.canvas, -part.px, -part.py, part.w, part.h);
  if (hitFlash > 0.08) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.86, hitFlash * 0.92);
    ctx.drawImage(part.hitCanvas, -part.px, -part.py, part.w, part.h);
    ctx.restore();
  }
}

// Хелпер для иерархической кости скелета
export function withBone(ctx, x, y, rot, sx, sy, fn) {
  ctx.save();
  if (x || y) ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
  fn();
  ctx.restore();
}

// --- ХУДОЖЕСТВЕННЫЕ ПРИМИТИВЫ ТУШИ И ШТРИХОВКИ ---

export function gradV(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
  return g;
}

export function gradL(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
  return g;
}

export function gradR(ctx, x0, y0, r0, x1, y1, r1, stops) {
  const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
  return g;
}

export function inkShape(ctx, pathFn, fill, stroke = INK, lw = 2.6) {
  ctx.beginPath();
  pathFn(ctx);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke && lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

// Гравюрная тушевая штриховка вдоль дуги (даёт фактуру меха, камня, ткани)
export function drawInkHatch(ctx, lines, color = "rgba(8, 5, 11, 0.72)", lw = 1.25) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < lines.length; i++) {
    const seg = lines[i];
    if (seg.length === 4) {
      ctx.moveTo(seg[0], seg[1]);
      ctx.lineTo(seg[2], seg[3]);
    } else if (seg.length === 6) {
      ctx.moveTo(seg[0], seg[1]);
      ctx.quadraticCurveTo(seg[2], seg[3], seg[4], seg[5]);
    }
  }
  ctx.stroke();
  ctx.restore();
}

// Контровой блик по контуру (тёплый свет от факелов или холодный лунный)
export function drawRimStroke(ctx, pathFn, color = "rgba(255, 214, 150, 0.45)", lw = 1.6) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.beginPath();
  pathFn(ctx);
  ctx.stroke();
  ctx.restore();
}

// Светящийся глаз/руна без shadowBlur (3 концентрических мягких слоя)
export function drawGlowEye(ctx, x, y, r, outerHex, coreHex = "#fffbe6", alpha = 1.0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const halo = ctx.createRadialGradient(x, y, 0.4, x, y, r * 3.1);
  halo.addColorStop(0, outerHex);
  halo.addColorStop(0.45, outerHex + "66");
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 3.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = outerHex;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = coreHex;
  ctx.beginPath();
  ctx.arc(x - r * 0.18, y - r * 0.2, r * 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Профиль удара (замах -> резкий выпад -> возврат) по lunge (1 -> 0)
export function attackCurve(lunge) {
  if (lunge <= 0.001) return { windup: 0, strike: 0 };
  const p = 1 - lunge; // 0 -> 1
  if (p < 0.28) {
    const w = Math.sin((p / 0.28) * Math.PI * 0.5);
    return { windup: w, strike: 0 };
  }
  const s = Math.sin(((p - 0.28) / 0.72) * Math.PI);
  return { windup: 0, strike: Math.max(0, s) };
}
