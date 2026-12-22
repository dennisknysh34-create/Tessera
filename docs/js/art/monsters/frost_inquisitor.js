import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Длинный тяжёлый инквизиторский плащ с оледеневшими полами
  parts.coatBack = bakePart(122, 140, 61, 22, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-28, -10);
      c.bezierCurveTo(-48, 28, -58, 74, -48, 108);
      c.lineTo(-26, 92); c.lineTo(-8, 114); c.lineTo(12, 94); c.lineTo(32, 110); c.lineTo(50, 90);
      c.bezierCurveTo(54, 54, 44, 18, 28, -10); c.closePath();
    }, gradV(ctx, -10, 114, [[0, "#1e293b"], [0.48, "#0f172a"], [0.86, "#060b16"], [1, "#38bdf8"]]), INK, 2.9);
    drawInkHatch(ctx, [
      [-34, 18, -38, 82], [-12, 24, -16, 88], [12, 24, 16, 86], [34, 18, 38, 78]
    ], "rgba(4, 3, 10, 0.78)", 1.45);
  });

  // Высокие кованые сапоги инквизитора
  parts.boots = bakePart(90, 62, 45, 12, (ctx) => {
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 8, -6); c.lineTo(s * 26, -6); c.lineTo(s * 30, 42);
        c.lineTo(s * 8, 44); c.closePath();
      }, gradV(ctx, -6, 44, [[0, "#334155"], [0.55, "#1e293b"], [1, "#090f1a"]]), INK, 2.5);
      inkShape(ctx, (c) => { c.roundRect(s * 10 - (s < 0 ? 16 : 0), 8, 16, 6, 1); }, "#94a3b8", INK, 1.5);
    }
  });

  // Строгий высокий инквизиторский сюртук с ледяными цепями, печатью и багрово-синей столой!
  parts.torso = bakePart(114, 118, 57, 56, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-30, -34); c.quadraticCurveTo(0, -44, 30, -34);
      c.bezierCurveTo(36, 4, 42, 42, 34, 58);
      c.lineTo(14, 48); c.lineTo(0, 60); c.lineTo(-14, 48); c.lineTo(-34, 58);
      c.bezierCurveTo(-42, 42, -36, 4, -30, -34); c.closePath();
    }, gradL(ctx, -38, -40, 38, 60, [
      [0, "#334155"], [0.35, "#1e3a5f"], [0.75, "#0f172a"], [1, "#050914"]
    ]), INK, 3.1);

    // Высокий жёсткий воротник-стойка инквизитора!
    inkShape(ctx, (c) => {
      c.moveTo(-32, -26); c.lineTo(-42, -52); c.lineTo(-14, -36);
      c.lineTo(14, -36); c.lineTo(42, -52); c.lineTo(32, -26);
      c.quadraticCurveTo(0, -16, -32, -26); c.closePath();
    }, gradV(ctx, -52, -16, [[0, "#93c5fd"], [0.32, "#1e293b"], [1, "#090f1a"]]), INK, 2.5);

    // Центральный серебряный кодекс-ремень с 3 ледяными печатями
    inkShape(ctx, (c) => {
      c.moveTo(-10, -24); c.lineTo(10, -24); c.lineTo(12, 46); c.lineTo(0, 56); c.lineTo(-12, 46); c.closePath();
    }, gradV(ctx, -24, 56, [[0, "#7f1d1d"], [0.65, "#450a0a"], [1, "#1c0506"]]), "#bae6fd", 1.7);

    // Морозная звезда-печать на груди + кожаная перевязь
    inkShape(ctx, (c) => {
      c.moveTo(0, -16); c.lineTo(12, -2); c.lineTo(0, 12); c.lineTo(-12, -2); c.closePath();
    }, gradV(ctx, -16, 12, [[0, "#f0f9ff"], [0.55, "#38bdf8"], [1, "#1e3a8a"]]), INK, 1.9);

    inkShape(ctx, (c) => { c.roundRect(-28, 12, 56, 9, 2); }, "#1e293b", INK, 2.1);
    inkShape(ctx, (c) => { c.roundRect(-7, 11, 14, 11, 2); }, "#38bdf8", INK, 1.8);

    // Наплечные пластины с инеем
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 20, -34); c.bezierCurveTo(s * 44, -38, s * 52, -18, s * 44, 0);
        c.quadraticCurveTo(s * 30, 2, s * 22, -12); c.closePath();
      }, gradV(ctx, -38, 2, [[0, "#bae6fd"], [0.45, "#334155"], [1, "#0f172a"]]), INK, 2.6);
    }

    drawInkHatch(ctx, [[-30, 24, -16, 30], [16, 24, 30, 30]], "rgba(4,3,10,0.72)", 1.35);
    drawRimStroke(ctx, (c) => { c.moveTo(-30, -24); c.bezierCurveTo(-36, 8, -38, 38, -32, 54); }, "rgba(186, 230, 253, 0.56)", 1.7);
  });

  // Левая рука с ОКОВАННЫМ ЛЕДЯНЫМ ФОЛИАНТОМ ПРИГОВОРОВ!
  parts.tomeArm = bakePart(76, 88, 20, 44, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-10, -8); c.quadraticCurveTo(10, -10, 24, -2);
      c.lineTo(20, 14); c.quadraticCurveTo(2, 14, -12, 6); c.closePath();
    }, "#1e293b", INK, 2.5);

    // Толстый железный фолиант в руках (раскрывается голубым сиянием!)
    inkShape(ctx, (c) => {
      c.moveTo(12, -32); c.lineTo(48, -26); c.lineTo(44, 24); c.lineTo(8, 18); c.closePath();
    }, gradL(ctx, 8, -30, 48, 24, [[0, "#334155"], [0.55, "#1e293b"], [1, "#090f1a"]]), INK, 2.7);
    // Страницы и замёрзшая застёжка-крест
    inkShape(ctx, (c) => { c.moveTo(14, -26); c.lineTo(42, -21); c.lineTo(39, 18); c.lineTo(11, 13); c.closePath(); }, "#172554", "#7dd3fc", 1.6);
    ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(27, -16); ctx.lineTo(25, 10); ctx.moveTo(17, -4); ctx.lineTo(35, -1); ctx.stroke();

    // Перчатка
    inkShape(ctx, (c) => { c.ellipse(16, 4, 8, 7, 0.1, 0, Math.PI * 2); }, "#64748b", INK, 2.1);
  });

  // Правая рука с рукоятью ИНВИЗИТОРСКОГО ЦЕПА-КАДИЛА!
  parts.flailArm = bakePart(96, 86, 62, 50, (ctx) => {
    // Предплечье и латная перчатка
    inkShape(ctx, (c) => {
      c.moveTo(10, 4); c.quadraticCurveTo(-10, 14, -28, 6);
      c.lineTo(-28, -10); c.quadraticCurveTo(-8, -6, 10, -14); c.closePath();
    }, gradV(ctx, -14, 14, [[0, "#475569"], [1, "#0f172a"]]), INK, 2.6);

    // Кованая рукоять цепа
    inkShape(ctx, (c) => {
      c.moveTo(-26, 20); c.lineTo(-19, 20); c.lineTo(-30, -42); c.lineTo(-37, -42); c.closePath();
    }, gradL(ctx, -37, 0, -19, 0, [[0, "#94a3b8"], [1, "#1e293b"]]), INK, 2.2);

    // Гарда-крест и сжатый кулак
    inkShape(ctx, (c) => { c.roundRect(-34, -4, 15, 13, 3); }, "#94a3b8", INK, 2.2);
  });

  // Отдельно подвешенный ШИПАСТЫЙ ЛЕДЯНОЙ ШАР-КАДИЛО НА ЦЕПИ (маятник + размах!)
  parts.flailHead = bakePart(64, 92, 32, 10, (ctx) => {
    // Цепь из 4 звеньев
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2.6;
    for (let cy = 4; cy <= 32; cy += 9) {
      ctx.beginPath(); ctx.ellipse(0, cy, 3.2, 5.2, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // 6 острых ледяных шипов вокруг кадила-булавы
    const hy = 52;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      inkShape(ctx, (c) => {
        c.moveTo(Math.cos(a - 0.25) * 14, hy + Math.sin(a - 0.25) * 14);
        c.lineTo(Math.cos(a) * 28, hy + Math.sin(a) * 28);
        c.lineTo(Math.cos(a + 0.25) * 14, hy + Math.sin(a + 0.25) * 14);
        c.closePath();
      }, gradV(ctx, hy - 26, hy + 26, [[0, "#f0f9ff"], [0.55, "#38bdf8"], [1, "#1e3a8a"]]), INK, 1.9);
    }
    // Железная решётчатая сфера кадила с морозным пламенем внутри!
    inkShape(ctx, (c) => { c.arc(0, hy, 16, 0, Math.PI * 2); },
      gradR(ctx, -3, hy - 3, 2, 0, hy, 16, [[0, "#e0f2fe"], [0.45, "#38bdf8"], [0.85, "#1e293b"], [1, "#090f1a"]]), INK, 2.7);
    ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(-14, hy); ctx.lineTo(14, hy); ctx.moveTo(0, hy - 14); ctx.lineTo(0, hy + 14); ctx.stroke();
  });

  // Знаковая широкополая ГОТИЧЕСКАЯ ШЛЯПА ИНКВИЗИТОРА + железная маска с прорезями!
  parts.hatHead = bakePart(114, 86, 57, 56, (ctx) => {
    // Голова в железной инквизиторской маске под полями
    inkShape(ctx, (c) => {
      c.moveTo(-19, -20); c.lineTo(19, -20); c.lineTo(16, 12); c.lineTo(0, 22); c.lineTo(-16, 12); c.closePath();
    }, gradL(ctx, -20, -20, 20, 22, [[0, "#94a3b8"], [0.5, "#334155"], [1, "#090f1a"]]), INK, 2.6);

    // Чёрная тень под широкополой шляпой (фирменный приём Darkest Dungeon!)
    inkShape(ctx, (c) => {
      c.moveTo(-19, -18); c.lineTo(19, -18); c.lineTo(16, -2); c.lineTo(-16, -2); c.closePath();
    }, "#04060d", null);

    // Решётчатый намордник-маска на нижней половине лица
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    [-9, -3, 3, 9].forEach((mx) => { ctx.beginPath(); ctx.moveTo(mx, 0); ctx.lineTo(mx * 0.8, 14); ctx.stroke(); });

    // ШИРОКОПОЛАЯ ГОТИЧЕСКАЯ ШЛЯПА-КАПЕЛЛИНА С ОСТРЫМ ВЕРХОМ И ЛЕДЯНОЙ ПРЯЖКОЙ!
    // Тулья шляпы
    inkShape(ctx, (c) => {
      c.moveTo(-24, -22); c.lineTo(-16, -52); c.quadraticCurveTo(0, -56, 16, -52); c.lineTo(24, -22); c.closePath();
    }, gradL(ctx, -24, -54, 24, -22, [[0, "#334155"], [0.5, "#1e293b"], [1, "#090f1a"]]), INK, 2.8);
    // Лента и серебряно-ледяная пряжка на шляпе
    inkShape(ctx, (c) => { c.moveTo(-23, -29); c.lineTo(23, -29); c.lineTo(24, -21); c.lineTo(-24, -21); c.closePath(); }, "#1d4ed8", INK, 1.8);
    inkShape(ctx, (c) => { c.roundRect(-8, -31, 16, 12, 2); }, "#e0f2fe", INK, 1.8);

    // Широкие хищно загнутые поля шляпы с сосульками!
    inkShape(ctx, (c) => {
      c.moveTo(-54, -14);
      c.quadraticCurveTo(-28, -28, 0, -24);
      c.quadraticCurveTo(28, -28, 54, -14);
      c.quadraticCurveTo(24, -10, 0, -14);
      c.quadraticCurveTo(-24, -10, -54, -14);
      c.closePath();
    }, gradL(ctx, -54, -20, 54, -20, [[0, "#64748b"], [0.45, "#1e293b"], [1, "#090f1a"]]), INK, 2.8);

    // Маленькие сосульки, свисающие с краёв полей шляпы
    inkShape(ctx, (c) => {
      c.moveTo(-48, -14); c.lineTo(-46, -2); c.lineTo(-42, -14); c.closePath();
      c.moveTo(46, -14); c.lineTo(44, -4); c.lineTo(40, -14); c.closePath();
    }, "#bae6fd", INK, 1.3);

    drawRimStroke(ctx, (c) => { c.moveTo(-50, -16); c.quadraticCurveTo(-24, -27, -14, -50); }, "rgba(186, 230, 253, 0.72)", 1.7);
  });

  return {
    shadowRx: 56,
    shadowRy: 12,
    auraY: -78,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const breath = Math.sin(t * 2.5);
      const sway = Math.sin(t * 2.0);
      const recoil = Math.min(1, knockback / 16);

      const ix = -strike * 26 + windup * 12 + recoil * 14;
      const iy = -64 + breath * 2.4 - windup * 6 + strike * 4 + death * 42;
      const iRot = sway * 0.03 - strike * 0.2 + windup * 0.14 + recoil * 0.22 + death * 0.78;

      // 1. Высокие сапоги
      withBone(ctx, ix * 0.42, -44 + death * 22, death * 0.35, 1, 1 - breath * 0.015, () => {
        drawPart(ctx, parts.boots, hitFlash);
      });

      // 2. Корпус Инквизитора Инея
      withBone(ctx, ix, iy, iRot, 1, 1, () => {
        withBone(ctx, 2, -30, sway * 0.07 + strike * 0.2, 1, 1, () => {
          drawPart(ctx, parts.coatBack, hitFlash);
        });

        drawPart(ctx, parts.torso, hitFlash);

        // Левая рука с Ледяным Фолиантом Приговоров (вспыхивает при атаке!)
        withBone(ctx, 24, -14, -0.04 + breath * 0.05 - windup * 0.18 + strike * 0.22, 1, 1, () => {
          drawPart(ctx, parts.tomeArm, hitFlash);
          if (death < 0.7) {
            drawGlowEye(ctx, 26, -3, 4.2 + Math.sin(t * 5.0) * 1.0 + windup * 3.0, "#38bdf8", "#ffffff", 0.85 * (1 - death));
          }
        });

        // Голова в широкополой шляпе + ледяной взор из-под полей!
        withBone(ctx, 0, -48, sway * 0.04 - windup * 0.14 + strike * 0.14 + recoil * 0.26, 1, 1, () => {
          drawPart(ctx, parts.hatHead, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            drawGlowEye(ctx, -7, -10, 3.0 + strike * 0.9, "#38bdf8", "#ffffff", ea);
            drawGlowEye(ctx, 7, -10, 3.0 + strike * 0.9, "#38bdf8", "#ffffff", ea);
          }
        });

        // Правая рука с цепом-кадилом + живой маятник шипастой сферы на цепи!
        const armRot = 0.08 + breath * 0.06 + windup * 1.12 - strike * 1.68 + recoil * 0.32;
        withBone(ctx, -26, -16, armRot, 1, 1, () => {
          drawPart(ctx, parts.flailArm, hitFlash);
          // Кадило-булава качается с запаздыванием по инерции!
          const chainSwing = Math.sin(t * 3.4 - 0.8) * 0.28 - windup * 0.85 + strike * 0.75 + recoil * 0.4;
          withBone(ctx, -33, -42, chainSwing, 1, 1, () => {
            drawPart(ctx, parts.flailHead, hitFlash);
            if (death < 0.7) {
              drawGlowEye(ctx, 0, 52, 4.6 + Math.sin(t * 7.2) * 1.0 + strike * 2.5, "#38bdf8", "#ffffff", 0.92 * (1 - death));
            }
          });
        });
      });

      // Ледяная ударная дуга шипастого кадила-цепа
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.18;
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 8.0 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(ix - 48, iy - 12, 62, Math.PI * 0.56, Math.PI * 1.46);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.2 * strike;
        ctx.beginPath();
        ctx.arc(ix - 54, iy - 12, 54, Math.PI * 0.62, Math.PI * 1.40);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
