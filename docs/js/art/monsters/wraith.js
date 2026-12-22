import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Развевающийся шлейф разорванных листов подземелий за спиной
  parts.pagesBack = bakePart(116, 134, 58, 22, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-26, -8);
      c.bezierCurveTo(-48, 26, -54, 70, -44, 102);
      c.lineTo(-26, 86); c.lineTo(-10, 108); c.lineTo(8, 88); c.lineTo(28, 104); c.lineTo(46, 84);
      c.bezierCurveTo(52, 50, 44, 16, 26, -8); c.closePath();
    }, gradV(ctx, -8, 108, [[0, "#1e3a5f"], [0.45, "#0f172a"], [0.85, "#080e1c"], [1, "#38bdf8"]]), INK, 2.8);

    // Вырванные пергаментные ленты с сеткой карты
    inkShape(ctx, (c) => {
      c.moveTo(-34, 18); c.lineTo(-16, 12); c.lineTo(-24, 82); c.lineTo(-42, 72); c.closePath();
      c.moveTo(16, 14); c.lineTo(36, 20); c.lineTo(42, 78); c.lineTo(22, 86); c.closePath();
    }, gradV(ctx, 12, 86, [[0, "#e5dac0"], [0.65, "#94a3b8"], [1, "#1e293b"]]), INK, 2.0);
    drawInkHatch(ctx, [[-34, 30, -20, 26], [-36, 44, -22, 40], [20, 32, 36, 36], [22, 46, 38, 50]], "rgba(14, 116, 144, 0.55)", 1.3);
  });

  // Основное тело-саван из мятых страниц, перечёркнутых схем и синих рун!
  parts.shroud = bakePart(98, 132, 49, 44, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-26, -24); c.quadraticCurveTo(0, -34, 26, -24);
      c.bezierCurveTo(36, 12, 44, 54, 34, 82);
      c.lineTo(16, 70); c.lineTo(0, 86); c.lineTo(-16, 70); c.lineTo(-34, 82);
      c.bezierCurveTo(-44, 54, -36, 12, -26, -24); c.closePath();
    }, gradL(ctx, -38, -30, 38, 86, [
      [0, "#f5ecd8"], [0.32, "#cbd5e1"], [0.7, "#334155"], [1, "#090f1f"]
    ]), INK, 3.0);

    // Глубокая чернильная тень складок
    inkShape(ctx, (c) => {
      c.moveTo(4, -22); c.bezierCurveTo(24, 12, 32, 48, 32, 78);
      c.lineTo(10, 68); c.quadraticCurveTo(12, 26, 4, -22); c.closePath();
    }, DEEP_SHADOW, null);

    // Перечёркнутые строчки текста и мини-схема подземелья прямо на груди черновика!
    ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 1.6;
    [-10, -2, 6, 16, 24, 34].forEach((ly, idx) => {
      const w = 16 + (idx % 3) * 4;
      ctx.beginPath(); ctx.moveTo(-w, ly); ctx.lineTo(w - 4, ly + (idx % 2 ? 2 : -1)); ctx.stroke();
    });
    // Яркий бирюзовый крест-вычёркивание «БРАК» по центру
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-18, -14); ctx.lineTo(16, 22);
    ctx.moveTo(16, -14); ctx.lineTo(-18, 22);
    ctx.stroke();

    // Чернильная клякса-печать на поясе
    inkShape(ctx, (c) => { c.arc(-10, 44, 8.5, 0, Math.PI * 2); }, "#0c4a6e", INK, 1.8);
    drawRimStroke(ctx, (c) => { c.moveTo(-26, -18); c.bezierCurveTo(-36, 16, -38, 50, -32, 78); }, "rgba(186, 230, 253, 0.72)", 1.7);
  });

  // Левая рука с капающим перьевым ПЕРОМ-СТИЛЕТОМ в голубых чернилах!
  parts.quillArm = bakePart(92, 134, 24, 72, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-10, -8); c.quadraticCurveTo(10, -10, 24, 0);
      c.lineTo(20, 16); c.quadraticCurveTo(2, 16, -12, 6); c.closePath();
    }, "#cbd5e1", INK, 2.4);

    // Огромное писчее перо-клинок
    inkShape(ctx, (c) => {
      c.moveTo(22, 54); // стальное остриё пера
      c.lineTo(14, 24); c.lineTo(19, 10);
      c.bezierCurveTo(10, -24, 18, -56, 36, -68);
      c.bezierCurveTo(46, -42, 42, -10, 28, 14);
      c.lineTo(30, 24);
      c.closePath();
    }, gradV(ctx, -68, 54, [[0, "#f0f9ff"], [0.45, "#38bdf8"], [0.75, "#475569"], [1, "#0ea5e9"]]), INK, 2.5);

    // Прорезь стального пера и бороздки опахала
    drawInkHatch(ctx, [[22, -46, 34, -36], [20, -32, 34, -22], [20, -18, 32, -8]], "rgba(12, 74, 110, 0.65)", 1.3);
    ctx.strokeStyle = "#082f49"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(22, 26); ctx.lineTo(22, 50); ctx.stroke();

    // Когтистая бумажная кисть
    inkShape(ctx, (c) => { c.ellipse(22, 6, 8, 6.5, 0.1, 0, Math.PI * 2); }, "#e2e8f0", INK, 2.0);
  });

  // Правая когтистая чернильная рука-росчерк!
  parts.clawArm = bakePart(84, 74, 62, 34, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(10, -10); c.quadraticCurveTo(-12, -18, -30, -8);
      c.lineTo(-26, 12); c.lineTo(-14, 24); c.lineTo(-4, 14); c.lineTo(10, 16); c.closePath();
    }, gradV(ctx, -18, 24, [[0, "#e2e8f0"], [0.55, "#475569"], [1, "#0f172a"]]), INK, 2.6);
    // Острые чёрно-голубые когти-кляксы
    inkShape(ctx, (c) => {
      c.moveTo(-26, -6); c.lineTo(-50, -14); c.lineTo(-42, -3);
      c.lineTo(-58, 0); c.lineTo(-44, 6); c.lineTo(-52, 14); c.lineTo(-26, 8); c.closePath();
    }, gradL(ctx, -58, 0, -26, 0, [[0, "#38bdf8"], [0.55, "#0c4a6e"], [1, "#080f1a"]]), INK, 2.1);
  });

  // Голова: смятый угловатый капюшон-оригами с чёрным провалом и светящимися чернильными глазами!
  parts.paperHead = bakePart(76, 86, 38, 56, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-4, -52);
      c.lineTo(-28, -26); c.lineTo(-26, 8); c.lineTo(0, 22);
      c.lineTo(26, 8); c.lineTo(30, -24); c.lineTo(10, -44); c.lineTo(4, -36);
      c.closePath();
    }, gradL(ctx, -28, -50, 28, 20, [[0, "#faf5e8"], [0.48, "#cbd5e1"], [1, "#334155"]]), INK, 2.9);

    // Складки мятой бумаги по капюшону
    drawInkHatch(ctx, [[-18, -32, -8, -16], [16, -34, 8, -16], [-24, -10, -14, 2]], "rgba(15, 23, 42, 0.55)", 1.4);

    // Тёмный провал под смятым козырьком
    inkShape(ctx, (c) => {
      c.moveTo(-17, -18); c.lineTo(17, -18); c.lineTo(14, 12); c.lineTo(0, 18); c.lineTo(-14, 12); c.closePath();
    }, "#040814", INK, 2.0);

    // Стекающие голубые чернильные потёки под глазами
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-7, -2); ctx.lineTo(-8, 12);
    ctx.moveTo(7, -2); ctx.lineTo(8, 10);
    ctx.stroke();
  });

  // Парящий смятый обрывок страницы на орбите
  parts.scrap = bakePart(26, 30, 13, 15, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-10, -11); c.lineTo(8, -12); c.lineTo(11, 8); c.lineTo(-6, 12); c.closePath();
    }, gradV(ctx, -12, 12, [[0, "#faf5e8"], [1, "#94a3b8"]]), INK, 1.8);
    drawInkHatch(ctx, [[-6, -4, 6, -4], [-5, 2, 5, 3]], "#0284c7", 1.2);
  });

  return {
    shadowRx: 52,
    shadowRy: 11,
    auraY: -78,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const hover = Math.sin(t * 2.6) * 5.8;
      const sway = Math.sin(t * 2.0);
      const recoil = Math.min(1, knockback / 16);

      const wx = -strike * 26 + windup * 12 + recoil * 15;
      const wy = -78 + hover - windup * 6 + death * 44;
      const wRot = sway * 0.05 - strike * 0.18 + windup * 0.14 + recoil * 0.24 + death * 0.72;

      // 1. Задние обрывки страниц на орбите
      for (let i = 0; i < 3; i++) {
        const ang = t * 1.9 + (i * Math.PI * 2) / 3;
        if (Math.sin(ang) < 0) {
          const ox = wx + Math.cos(ang) * 54;
          const oy = wy + Math.sin(ang) * 16 - 6;
          withBone(ctx, ox, oy, ang * 1.2, 0.8, 0.8, () => drawPart(ctx, parts.scrap, hitFlash));
        }
      }

      // 2. Главный корпус Смятого Черновика
      withBone(ctx, wx, wy, wRot, 1, 1, () => {
        withBone(ctx, 0, -24, sway * 0.09 + strike * 0.2, 1, 1, () => {
          drawPart(ctx, parts.pagesBack, hitFlash);
        });

        drawPart(ctx, parts.shroud, hitFlash);

        // Левая рука с чернильным пером-стилетом
        withBone(ctx, 22, -12, 0.06 + Math.sin(t * 2.4) * 0.07 - windup * 0.25 + strike * 0.35, 1, 1, () => {
          drawPart(ctx, parts.quillArm, hitFlash);
          if (death < 0.7) {
            drawGlowEye(ctx, 22, 52, 3.4 + strike * 1.6, "#38bdf8", "#ffffff", 0.85 * (1 - death));
          }
        });

        // Смятый бумажный капюшон + горящие чернильно-голубые глаза
        withBone(ctx, 0, -28, sway * 0.05 - windup * 0.16 + strike * 0.14 + recoil * 0.28, 1, 1, () => {
          drawPart(ctx, parts.paperHead, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            drawGlowEye(ctx, -7, -6, 3.0 + strike * 0.9, "#38bdf8", "#ffffff", ea);
            drawGlowEye(ctx, 7, -6, 3.0 + strike * 0.9, "#38bdf8", "#ffffff", ea);
          }
        });

        // Правая когтистая чернильная рука (широкий росчерк-вычёркивание!)
        const clawRot = -0.08 + Math.cos(t * 2.8) * 0.08 + windup * 1.1 - strike * 1.48 + recoil * 0.32;
        withBone(ctx, -20, -14, clawRot, 1, 1, () => {
          drawPart(ctx, parts.clawArm, hitFlash);
        });
      });

      // 3. Передние обрывки страниц на орбите
      for (let i = 0; i < 3; i++) {
        const ang = t * 1.9 + (i * Math.PI * 2) / 3;
        if (Math.sin(ang) >= 0) {
          const ox = wx + Math.cos(ang) * 54;
          const oy = wy + Math.sin(ang) * 16 - 6;
          withBone(ctx, ox, oy, ang * 1.2, 0.95, 0.95, () => drawPart(ctx, parts.scrap, hitFlash));
        }
      }

      // Чернильно-бирюзовый росчерк при атаке
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.18;
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 7.4 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(wx - 46, wy - 6, 54, Math.PI * 0.60, Math.PI * 1.42);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.8 * strike;
        ctx.beginPath();
        ctx.arc(wx - 52, wy - 6, 46, Math.PI * 0.66, Math.PI * 1.36);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
