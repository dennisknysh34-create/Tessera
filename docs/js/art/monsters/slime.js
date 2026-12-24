import {
  INK, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Разбитая винная бутылка, плавающая внутри слизня!
  parts.bottle = bakePart(54, 62, 27, 31, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-6, -24); c.lineTo(6, -24); c.lineTo(7, -10);
      c.bezierCurveTo(16, -4, 17, 10, 14, 22);
      c.lineTo(4, 18); c.lineTo(-3, 24); c.lineTo(-14, 17);
      c.bezierCurveTo(-16, 6, -15, -4, -7, -10);
      c.closePath();
    }, gradV(ctx, -24, 24, [[0, "#1c4a35"], [0.5, "#113022"], [1, "#071811"]]), INK, 2.1);
    // Выцветшая этикетка
    inkShape(ctx, (c) => {
      c.roundRect(-10, -2, 20, 13, 2);
    }, "#bda77c", INK, 1.3);
    drawInkHatch(ctx, [[-6, 3, 6, 3], [-5, 7, 4, 7]], "rgba(30,18,8,0.65)", 1.1);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-10, -4); c.quadraticCurveTo(-12, 6, -10, 14);
    }, "rgba(180, 255, 220, 0.55)", 1.6);
  });

  // Маленький череп и винная пробка внутри слизи
  parts.debris = bakePart(54, 44, 27, 22, (ctx) => {
    // Пробка
    inkShape(ctx, (c) => {
      c.roundRect(-20, -10, 14, 18, 3);
    }, gradV(ctx, -10, 8, [[0, "#c89d6b"], [1, "#6b4728"]]), INK, 1.8);
    // Крошечный череп крысы в слизи
    inkShape(ctx, (c) => {
      c.ellipse(10, 2, 11, 9, 0.15, 0, Math.PI * 2);
    }, gradV(ctx, -8, 12, [[0, "#e2d6bc"], [1, "#877a63"]]), INK, 1.9);
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(6, 1, 2.3, 0, Math.PI * 2); ctx.arc(14, 2, 2.1, 0, Math.PI * 2); ctx.fill();
  });

  // Основное куполообразное студенистое тело с винным рубиново-изумрудным переливом
  parts.body = bakePart(154, 126, 77, 108, (ctx) => {
    // Лужа-основание с липкими язычками
    inkShape(ctx, (c) => {
      c.moveTo(-64, 6);
      c.bezierCurveTo(-72, -4, -60, -14, -52, -24);
      c.bezierCurveTo(-50, -56, -34, -88, -4, -92);
      c.bezierCurveTo(28, -96, 48, -66, 52, -26);
      c.bezierCurveTo(60, -16, 72, -6, 66, 6);
      c.bezierCurveTo(54, 15, 28, 14, 4, 15);
      c.bezierCurveTo(-24, 16, -54, 14, -64, 6);
      c.closePath();
    }, gradR(ctx, -14, -56, 8, 0, -24, 82, [
      [0, "rgba(134, 239, 172, 0.92)"],
      [0.34, "rgba(34, 154, 96, 0.90)"],
      [0.68, "rgba(68, 22, 54, 0.94)"],
      [1, "rgba(22, 8, 24, 0.98)"]
    ]), INK, 3.2);

    // Винное багровое ядро в глубине
    inkShape(ctx, (c) => {
      c.ellipse(2, -26, 40, 32, -0.06, 0, Math.PI * 2);
    }, gradR(ctx, -4, -30, 4, 2, -26, 42, [
      [0, "rgba(218, 38, 86, 0.65)"],
      [0.65, "rgba(110, 14, 48, 0.45)"],
      [1, "rgba(20, 6, 18, 0)"]
    ]), null);

    // Глубокая тушевая тень снизу и справа
    inkShape(ctx, (c) => {
      c.moveTo(22, -74);
      c.bezierCurveTo(46, -58, 54, -18, 62, 2);
      c.bezierCurveTo(38, 14, -12, 16, -54, 8);
      c.bezierCurveTo(-18, 4, 24, -4, 34, -28);
      c.bezierCurveTo(40, -48, 32, -64, 22, -74);
      c.closePath();
    }, "rgba(8, 4, 14, 0.56)", null);

    // Гравюрная штриховка по теневому боку
    drawInkHatch(ctx, [
      [26, -56, 36, -46], [30, -44, 42, -32], [32, -30, 46, -18],
      [26, -14, 44, -4], [-42, -10, -28, -2], [-22, 2, -6, 8]
    ], "rgba(8, 5, 11, 0.62)", 1.35);

    // Мокрый глянцевый блик сверху слева
    inkShape(ctx, (c) => {
      c.moveTo(-36, -46);
      c.bezierCurveTo(-32, -72, -12, -84, 8, -82);
      c.bezierCurveTo(-8, -74, -22, -60, -26, -40);
      c.closePath();
    }, "rgba(226, 255, 238, 0.58)", null);

    inkShape(ctx, (c) => {
      c.ellipse(-18, -68, 6, 3.2, -0.5, 0, Math.PI * 2);
    }, "rgba(255, 255, 255, 0.85)", null);

    drawRimStroke(ctx, (c) => {
      c.moveTo(-46, -24); c.bezierCurveTo(-46, -56, -28, -86, 4, -89);
    }, "rgba(187, 247, 208, 0.52)", 1.9);
  });

  // Вязкое щупальце-псевдоподия для атаки
  parts.tendril = bakePart(74, 58, 58, 30, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(4, -8);
      c.bezierCurveTo(-16, -22, -38, -20, -52, -2);
      c.bezierCurveTo(-56, 6, -48, 16, -38, 12);
      c.bezierCurveTo(-28, 6, -14, 12, 6, 12);
      c.closePath();
    }, gradL(ctx, -54, 0, 8, 0, [
      [0, "#86efac"], [0.45, "#22c55e"], [1, "#3f1434"]
    ]), INK, 2.7);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-46, -4); c.quadraticCurveTo(-28, -16, -6, -8);
    }, "rgba(230, 255, 240, 0.65)", 1.6);
  });

  return {
    shadowRx: 62,
    shadowRy: 13,
    auraY: -48,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const wob1 = Math.sin(t * 3.4);
      const wob2 = Math.cos(t * 2.5);
      const recoil = Math.min(1, knockback / 16);

      const sx = 1 + wob1 * 0.065 + windup * 0.16 - strike * 0.14 + recoil * 0.18 + death * 0.55;
      const sy = 1 - wob1 * 0.065 - windup * 0.15 + strike * 0.16 - recoil * 0.16 - death * 0.62;
      const bx = -strike * 26 + windup * 10 + recoil * 14;
      const by = -4 + death * 8;

      // 1. Тело-купол (с живым студенистым сжатием)
      withBone(ctx, bx, by, wob2 * 0.03 - strike * 0.12 + recoil * 0.14, sx, Math.max(0.2, sy), () => {
        // Плавающая внутри бутылка и череп с запаздывающей инерцией (создаёт ощущение 3D-жидкости!)
        withBone(ctx, -16 + wob2 * 5, -46 + Math.sin(t * 2.1) * 5, -0.35 + wob2 * 0.14, 0.92, 0.92, () => {
          drawPart(ctx, parts.bottle, hitFlash * 0.4);
        });
        withBone(ctx, 20 - wob1 * 4, -30 + Math.cos(t * 2.6) * 4, 0.25 + wob1 * 0.12, 0.9, 0.9, () => {
          drawPart(ctx, parts.debris, hitFlash * 0.4);
        });

        drawPart(ctx, parts.body, hitFlash);

        // Внутренние поднимающиеся пузырьки брожения (очень дёшево, 0 shadowBlur)
        for (let i = 0; i < 6; i++) {
          const cyc = (t * 0.45 + i * 0.17) % 1;
          const rx = -34 + ((i * 23) % 68) + Math.sin(t * 3 + i) * 3;
          const ry = -12 - cyc * 64;
          const r = (2.2 + (i % 3) * 1.4) * (1 - cyc * 0.35);
          ctx.save();
          ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.72;
          ctx.strokeStyle = "#d9f99d"; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.arc(rx, ry, r, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.65)";
          ctx.beginPath(); ctx.arc(rx - r * 0.3, ry - r * 0.3, r * 0.32, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }

        // Ядовитая зловещая пара глаз внутри жижи
        if (death < 0.7) {
          const ea = Math.max(0, 1 - death * 1.4);
          drawGlowEye(ctx, -16, -50 + wob2 * 2, 3.6 + strike, "#bef264", "#ffffff", ea);
          drawGlowEye(ctx, 11, -48 - wob2 * 2, 3.2 + strike * 0.8, "#bef264", "#ffffff", ea);
        }

        // Хлёсткое щупальце при атаке (и нервное шевеление в покое)
        const tendScale = 0.55 + strike * 0.75 + Math.max(0, wob2) * 0.15;
        withBone(ctx, -38, -32, -0.18 - windup * 0.45 + strike * 0.32, tendScale, 0.85 + strike * 0.25, () => {
          drawPart(ctx, parts.tendril, hitFlash);
        });
      });

      // Брызги вина при ударе
      if (strike > 0.2) {
        ctx.save();
        ctx.globalAlpha = strike * 0.85;
        for (let i = 0; i < 5; i++) {
          const a = Math.PI * (0.7 + i * 0.14);
          const d = 48 + strike * 26 + (i % 2) * 10;
          ctx.fillStyle = i % 2 ? "#86efac" : "#e11d48";
          ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(bx + Math.cos(a) * d, -40 + Math.sin(a) * d * 0.6, 3.6 * strike, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
