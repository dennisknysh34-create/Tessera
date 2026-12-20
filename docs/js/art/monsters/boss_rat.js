import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Рваная багровая королевская мантия с горностаевой оторочкой
  parts.cape = bakePart(136, 124, 58, 26, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-30, -10);
      c.bezierCurveTo(-48, 22, -52, 64, -44, 92);
      c.lineTo(-22, 80); c.lineTo(-4, 95); c.lineTo(18, 82); c.lineTo(42, 94); c.lineTo(66, 78);
      c.bezierCurveTo(70, 46, 56, 8, 32, -12);
      c.closePath();
    }, gradV(ctx, -12, 95, [[0, "#991b1b"], [0.55, "#5c0f16"], [1, "#22050a"]]), INK, 3.0);

    // Потёртая горностаевая кайма с чёрными пятнышками
    inkShape(ctx, (c) => {
      c.moveTo(-44, 82); c.lineTo(-22, 72); c.lineTo(-4, 86); c.lineTo(18, 74); c.lineTo(42, 86); c.lineTo(64, 70);
      c.lineTo(66, 78); c.lineTo(42, 94); c.lineTo(18, 82); c.lineTo(-4, 95); c.lineTo(-22, 80); c.lineTo(-44, 92);
      c.closePath();
    }, "#dfd2b4", INK, 2.0);
    [-32, -10, 12, 34, 52].forEach((ex) => {
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(ex, 82, 2.2, 4.0, 0.1, 0, Math.PI * 2); ctx.fill();
    });

    drawInkHatch(ctx, [
      [-26, 12, -32, 68], [-8, 16, -12, 72], [14, 14, 18, 68], [34, 10, 44, 64]
    ], "rgba(8,5,11,0.72)", 1.5);
  });

  // Мощные задние лапы с железными поножами
  parts.legs = bakePart(114, 64, 57, 16, (ctx) => {
    // Левая лапа
    inkShape(ctx, (c) => {
      c.moveTo(-36, -8); c.lineTo(-10, -8); c.lineTo(-14, 34);
      c.lineTo(-44, 38); c.quadraticCurveTo(-46, 26, -34, 20); c.closePath();
    }, gradV(ctx, -8, 38, [[0, "#4f3a2c"], [0.6, "#2c1e16"], [1, "#7c4b46"]]), INK, 2.8);
    // Правая лапа
    inkShape(ctx, (c) => {
      c.moveTo(10, -8); c.lineTo(38, -8); c.lineTo(44, 34);
      c.lineTo(12, 38); c.lineTo(14, 18); c.closePath();
    }, gradV(ctx, -8, 38, [[0, "#4f3a2c"], [0.6, "#2c1e16"], [1, "#7c4b46"]]), INK, 2.8);
    // Когти
    [-44, -36, -28, 14, 24, 34].forEach((cx) => {
      inkShape(ctx, (c) => {
        c.moveTo(cx, 35); c.lineTo(cx - 5, 44); c.lineTo(cx + 4, 38); c.closePath();
      }, "#efe2c0", INK, 1.5);
    });
  });

  // Массивный бугристый торс с кожаной сбруей, латунной застёжкой и шрамами
  parts.torso = bakePart(132, 118, 66, 62, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-42, 20);
      c.bezierCurveTo(-56, -8, -46, -44, -18, -50);
      c.lineTo(-12, -58); c.lineTo(2, -49); c.lineTo(16, -56); c.lineTo(24, -44);
      c.bezierCurveTo(48, -36, 56, -6, 46, 24);
      c.bezierCurveTo(36, 44, 8, 50, -18, 46);
      c.bezierCurveTo(-36, 44, -38, 32, -42, 20);
      c.closePath();
    }, gradL(ctx, -48, -50, 50, 46, [
      [0, "#7c6047"], [0.4, "#523c2c"], [0.78, "#2c1f18"], [1, "#120b09"]
    ]), INK, 3.3);

    // Глубокая тень под грудной клеткой
    inkShape(ctx, (c) => {
      c.moveTo(-36, 18); c.quadraticCurveTo(4, 10, 44, 20);
      c.bezierCurveTo(34, 46, -12, 50, -36, 32); c.closePath();
    }, DEEP_SHADOW, null);

    // Горностаевый воротник и золотая цепь мантии!
    inkShape(ctx, (c) => {
      c.moveTo(-36, -28); c.quadraticCurveTo(0, -10, 38, -26);
      c.lineTo(30, -44); c.quadraticCurveTo(0, -34, -30, -44); c.closePath();
    }, gradV(ctx, -44, -10, [[0, "#f2e6ca"], [1, "#a69574"]]), INK, 2.5);
    // Золотая фибула-пряжка
    inkShape(ctx, (c) => {
      c.arc(0, -22, 8.5, 0, Math.PI * 2);
    }, gradV(ctx, -30, -14, [[0, "#fde047"], [1, "#b45309"]]), INK, 2.0);
    inkShape(ctx, (c) => { c.arc(0, -22, 3.6, 0, Math.PI * 2); }, "#dc2626", INK, 1.3);

    // Перекрестье ремней и боевые рубцы на груди
    inkShape(ctx, (c) => {
      c.moveTo(-36, -16); c.lineTo(36, 20); c.lineTo(30, 29); c.lineTo(-40, -6); c.closePath();
    }, "#4a2815", INK, 2.1);

    drawInkHatch(ctx, [
      [-32, -2, -16, 4], [-26, 8, -10, 14], [12, -18, 30, -12],
      [18, -6, 36, 0], [16, 8, 34, 14]
    ], "rgba(8,5,11,0.74)", 1.45);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-42, -24); c.quadraticCurveTo(-30, -46, 16, -46);
    }, "rgba(255, 224, 152, 0.45)", 1.8);
  });

  // Левая когтистая лапа
  parts.leftArm = bakePart(58, 66, 20, 14, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-8, -8); c.bezierCurveTo(10, -10, 20, 8, 14, 28);
      c.lineTo(6, 42); c.lineTo(-10, 42); c.lineTo(-14, 22); c.closePath();
    }, gradV(ctx, -8, 42, [[0, "#684d38"], [0.65, "#36251b"], [1, "#7c4b46"]]), INK, 2.7);
    [[-10, 40, -18, 48], [-2, 41, -6, 51], [6, 40, 8, 50]].forEach(([x0, y0, x1, y1]) => {
      inkShape(ctx, (c) => { c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x0 + 4, y0 + 2); c.closePath(); }, "#efe0bc", INK, 1.5);
    });
  });

  // Правая боевая лапа с тяжёлым шипастым Скипетром-Булавой!
  parts.maceArm = bakePart(114, 128, 72, 82, (ctx) => {
    // Мускулистая рука
    inkShape(ctx, (c) => {
      c.moveTo(10, 4); c.quadraticCurveTo(-10, 14, -28, 6);
      c.lineTo(-30, -10); c.quadraticCurveTo(-8, -6, 10, -14); c.closePath();
    }, gradV(ctx, -14, 14, [[0, "#7c5d45"], [1, "#332219"]]), INK, 2.7);

    // Кованое древко скипетра
    inkShape(ctx, (c) => {
      c.moveTo(-26, 28); c.lineTo(-18, 28); c.lineTo(-24, -44); c.lineTo(-32, -44); c.closePath();
    }, gradL(ctx, -32, 0, -18, 0, [[0, "#7c4f2b"], [1, "#2c180c"]]), INK, 2.3);

    // Массивная железно-золотая голова булавы с 6 шипами!
    const mx = -28, my = -52;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 - 0.3;
      inkShape(ctx, (c) => {
        c.moveTo(mx + Math.cos(a - 0.28) * 14, my + Math.sin(a - 0.28) * 14);
        c.lineTo(mx + Math.cos(a) * 30, my + Math.sin(a) * 30);
        c.lineTo(mx + Math.cos(a + 0.28) * 14, my + Math.sin(a + 0.28) * 14);
        c.closePath();
      }, gradV(ctx, my - 26, my + 26, [[0, "#e2e8f0"], [1, "#475569"]]), INK, 2.0);
    }
    inkShape(ctx, (c) => { c.arc(mx, my, 17, 0, Math.PI * 2); },
      gradL(ctx, mx - 16, my - 16, mx + 16, my + 16, [[0, "#94a3b8"], [0.5, "#475569"], [1, "#1e293b"]]), INK, 2.8);
    // Золотое кольцо на навершии
    inkShape(ctx, (c) => { c.roundRect(mx - 12, my + 12, 24, 7, 2); }, "#f59e0b", INK, 1.9);

    // Сжатая лапа
    inkShape(ctx, (c) => { c.ellipse(-24, 0, 10, 9, -0.2, 0, Math.PI * 2); }, "#7c4b46", INK, 2.4);
  });

  // Голова Короля Крыс: мощный череп, глубокий шрам, рваные уши и кривая золотая корона!
  parts.headUpper = bakePart(122, 108, 66, 68, (ctx) => {
    // Заднее рваное ухо
    inkShape(ctx, (c) => {
      c.moveTo(-14, -22); c.bezierCurveTo(-28, -42, -18, -56, -4, -48);
      c.lineTo(2, -26); c.closePath();
    }, "#4a322a", INK, 2.4);

    // Вытянутая хищная башка монарха
    inkShape(ctx, (c) => {
      c.moveTo(28, -20);
      c.bezierCurveTo(12, -38, -18, -34, -36, -16);
      c.bezierCurveTo(-50, -8, -60, -2, -58, 6);
      c.bezierCurveTo(-54, 15, -36, 17, -20, 14);
      c.quadraticCurveTo(0, 12, 20, 16);
      c.bezierCurveTo(36, 16, 40, -2, 28, -20);
      c.closePath();
    }, gradL(ctx, -58, -32, 34, 18, [
      [0, "#987659"], [0.42, "#634836"], [0.85, "#2f2018"], [1, "#170e0b"]
    ]), INK, 3.1);

    // Чёрная теневая глазница
    inkShape(ctx, (c) => {
      c.moveTo(-28, -12); c.quadraticCurveTo(-12, -24, 6, -14);
      c.quadraticCurveTo(-2, 4, -24, 0); c.closePath();
    }, "#07040a", null);

    // Ближнее ухо с проколом
    inkShape(ctx, (c) => {
      c.moveTo(10, -22); c.bezierCurveTo(12, -46, 30, -54, 34, -34);
      c.lineTo(24, -28); c.lineTo(32, -22); c.bezierCurveTo(28, -12, 16, -10, 10, -22); c.closePath();
    }, "#734e43", INK, 2.5);

    // КРИВАЯ ЗОЛОТАЯ КОРОНА, нахлобученная на череп с рубином в центре!
    inkShape(ctx, (c) => {
      c.moveTo(-22, -28);
      c.lineTo(-26, -54); c.lineTo(-10, -40);
      c.lineTo(0, -62);   c.lineTo(10, -40);
      c.lineTo(26, -52);  c.lineTo(22, -26);
      c.quadraticCurveTo(0, -20, -22, -28);
      c.closePath();
    }, gradV(ctx, -62, -22, [[0, "#fef08a"], [0.45, "#f59e0b"], [1, "#92400e"]]), INK, 2.6);
    inkShape(ctx, (c) => { c.arc(0, -34, 4.8, 0, Math.PI * 2); }, "#ef4444", INK, 1.5);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-24, -52); c.lineTo(-10, -40); c.lineTo(0, -60);
    }, "rgba(255, 253, 224, 0.85)", 1.5);

    // Нос и сломанные боевые клыки
    inkShape(ctx, (c) => { c.ellipse(-55, 5, 6.8, 5.2, -0.2, 0, Math.PI * 2); }, "#c86c76", INK, 2.2);
    inkShape(ctx, (c) => {
      c.moveTo(-46, 13); c.lineTo(-49, 28); c.lineTo(-40, 14); c.closePath();
      c.moveTo(-36, 13); c.lineTo(-37, 21); c.lineTo(-31, 13); c.closePath(); // обломанный!
      c.moveTo(-24, 13); c.lineTo(-22, 22); c.lineTo(-17, 13); c.closePath();
    }, "#f5e3a4", INK, 1.7);

    // Глубокий шрам через глазницу
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(-18, -24); ctx.lineTo(-8, 6); ctx.stroke();

    drawInkHatch(ctx, [[-12, -26, 6, -24], [8, -14, 24, -8], [4, 2, 20, 6]], "rgba(8,5,11,0.72)", 1.3);
  });

  // Нижняя ревущая челюсть монарха
  parts.jaw = bakePart(68, 44, 46, 16, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(8, -6); c.lineTo(-38, -2);
      c.quadraticCurveTo(-34, 14, -14, 16); c.quadraticCurveTo(6, 16, 12, 2); c.closePath();
    }, gradV(ctx, -6, 16, [[0, "#52121e"], [0.5, "#4a3326"], [1, "#1a100b"]]), INK, 2.5);
    inkShape(ctx, (c) => {
      c.moveTo(-34, -2); c.lineTo(-36, -12); c.lineTo(-28, -2); c.closePath();
      c.moveTo(-22, -2); c.lineTo(-20, -10); c.lineTo(-15, -2); c.closePath();
    }, "#f5e5b0", INK, 1.4);
  });

  return {
    shadowRx: 66,
    shadowRy: 14,
    auraY: -68,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const breath = Math.sin(t * 2.5);
      const breath2 = Math.sin(t * 2.5 - 0.8);
      const recoil = Math.min(1, knockback / 16);

      const bx = -strike * 26 + windup * 12 + recoil * 15;
      const by = -58 + breath * 3.0 - windup * 6 + strike * 5 + death * 40;
      const bRot = -strike * 0.22 + windup * 0.16 + recoil * 0.22 + death * 0.72;

      // 1. Толстый королевский хлыст-хвост (с золотым кольцом!)
      ctx.save();
      const tx0 = bx + 42, ty0 = by + 26;
      const w1 = Math.sin(t * 3.1) * 16 + strike * 18;
      const w2 = Math.cos(t * 3.1 - 1.0) * 20;
      const tx1 = tx0 + 26, ty1 = ty0 + 16 + w1 * 0.4;
      const tx2 = tx0 + 52, ty2 = ty0 - 10 + w2 * 0.6;
      const tx3 = tx0 + 62 + w1 * 0.2, ty3 = ty0 - 44 + w2 * 0.3;
      ctx.lineCap = "round";
      ctx.strokeStyle = INK; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.bezierCurveTo(tx1, ty1, tx2, ty2, tx3, ty3); ctx.stroke();
      ctx.strokeStyle = "#824e50"; ctx.lineWidth = 8.4;
      ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.bezierCurveTo(tx1, ty1, tx2, ty2, tx3, ty3); ctx.stroke();
      ctx.restore();

      // 2. Мощные ноги на полу
      withBone(ctx, bx * 0.4, -36 + death * 20, death * 0.35, 1, 1 - breath * 0.02, () => {
        drawPart(ctx, parts.legs, hitFlash);
      });

      // 3. Главный корпус Короля Крыс
      withBone(ctx, bx, by, bRot, 1 + breath * 0.025, 1 - breath * 0.022, () => {
        // Багровая мантия
        withBone(ctx, 8, -28, Math.sin(t * 2.1) * 0.07 + strike * 0.22, 1, 1, () => {
          drawPart(ctx, parts.cape, hitFlash);
        });

        // Дальняя когтистая лапа
        withBone(ctx, 28, -4, 0.08 + breath2 * 0.08 + strike * 0.35, 1, 1, () => {
          drawPart(ctx, parts.leftArm, hitFlash);
        });

        // Массивный торс
        drawPart(ctx, parts.torso, hitFlash);

        // Голова с кривой короной и ревущей пастью
        const headRot = -0.04 + breath2 * 0.06 - windup * 0.26 + strike * 0.16 + recoil * 0.3;
        withBone(ctx, -18, -44, headRot, 1, 1, () => {
          const jawOpen = 0.12 + Math.max(0, breath) * 0.08 + strike * 0.56 + windup * 0.26 + recoil * 0.38;
          withBone(ctx, -6, 12, -jawOpen, 1, 1, () => {
            drawPart(ctx, parts.jaw, hitFlash);
          });
          drawPart(ctx, parts.headUpper, hitFlash);

          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            drawGlowEye(ctx, -12, -10, 4.0 + strike * 1.1, "#ff2a24", "#fff9d6", ea);
          }
        });

        // Боевая лапа со Скипетром-Булавой (сокрушительный замах сверху!)
        const maceRot = 0.10 + breath * 0.07 + windup * 1.15 - strike * 1.68 + recoil * 0.32;
        withBone(ctx, -26, -12, maceRot, 1, 1, () => {
          drawPart(ctx, parts.maceArm, hitFlash);
        });
      });

      // Ударная золотисто-алая дуга от булавы
      if (strike > 0.2) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.2) * 1.15;
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 7.5 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(bx - 42, by - 14, 58, Math.PI * 0.58, Math.PI * 1.45);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
