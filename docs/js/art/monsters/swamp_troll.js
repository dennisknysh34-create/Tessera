import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Массивные столбообразные ноги тролля в грязи и шкурах
  parts.legs = bakePart(114, 62, 57, 14, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-36, -8); c.lineTo(-10, -8); c.lineTo(-14, 38);
      c.lineTo(-46, 42); c.quadraticCurveTo(-48, 28, -36, 18); c.closePath();
    }, gradV(ctx, -8, 42, [[0, "#1c7042"], [0.55, "#0d3d23"], [1, "#071c11"]]), INK, 2.9);
    inkShape(ctx, (c) => {
      c.moveTo(10, -8); c.lineTo(38, -8); c.lineTo(46, 40);
      c.lineTo(12, 42); c.lineTo(14, 18); c.closePath();
    }, gradV(ctx, -8, 42, [[0, "#175e37"], [0.55, "#0b331d"], [1, "#05170e"]]), INK, 2.9);

    // Толстые жёлтые когти на лапах
    [-46, -37, -28, 14, 24, 34].forEach((cx) => {
      inkShape(ctx, (c) => { c.moveTo(cx, 38); c.lineTo(cx - 4, 46); c.lineTo(cx + 5, 41); c.closePath(); }, "#d6c896", INK, 1.5);
    });
    drawInkHatch(ctx, [[-34, 12, -16, 16], [-36, 22, -18, 26], [16, 12, 34, 16], [18, 22, 36, 26]], "rgba(6,4,10,0.7)", 1.4);
  });

  // Громадный горбатый торс тролля с мшистыми буграми, шрамами и набедренной повязкой из шкуры
  parts.torso = bakePart(136, 118, 68, 64, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-46, 18);
      c.bezierCurveTo(-58, -14, -44, -52, -10, -54);
      c.bezierCurveTo(22, -56, 52, -32, 50, 12);
      c.bezierCurveTo(46, 38, 18, 48, -14, 46);
      c.bezierCurveTo(-36, 44, -42, 32, -46, 18);
      c.closePath();
    }, gradL(ctx, -52, -52, 50, 46, [
      [0, "#2ea868"], [0.38, "#16683c"], [0.76, "#09331e"], [1, "#04170e"]
    ]), INK, 3.3);

    // Глубокая тень под грудью и на брюхе
    inkShape(ctx, (c) => {
      c.moveTo(-40, 10); c.quadraticCurveTo(4, -2, 46, 12);
      c.bezierCurveTo(38, 44, -18, 48, -40, 26); c.closePath();
    }, DEEP_SHADOW, null);

    // Толстые поросшие мхом бугры и корни на спине/плечах
    inkShape(ctx, (c) => {
      c.moveTo(-36, -34); c.bezierCurveTo(-24, -58, 18, -60, 34, -34);
      c.quadraticCurveTo(4, -22, -36, -34); c.closePath();
    }, gradV(ctx, -58, -22, [[0, "#65a30d"], [0.6, "#365314"], [1, "#14290a"]]), INK, 2.4);

    // Потёртая повязка из шкуры с костяной пряжкой
    inkShape(ctx, (c) => {
      c.moveTo(-34, 24); c.quadraticCurveTo(0, 18, 36, 24);
      c.lineTo(32, 48); c.lineTo(12, 40); c.lineTo(-4, 50); c.lineTo(-22, 40); c.lineTo(-36, 46);
      c.closePath();
    }, gradV(ctx, 20, 50, [[0, "#755233"], [1, "#2b1c10"]]), INK, 2.4);

    // Глубокий боевой шрам через грудь
    ctx.strokeStyle = "#881337"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-24, -16); ctx.quadraticCurveTo(0, -6, 18, 8); ctx.stroke();

    drawInkHatch(ctx, [
      [-38, -10, -20, -4], [-34, 0, -16, 6], [14, -22, 34, -14],
      [18, -10, 38, -2], [16, 2, 34, 10]
    ], "rgba(6, 4, 10, 0.72)", 1.5);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-46, -16); c.bezierCurveTo(-48, -38, -26, -54, 10, -52);
    }, "rgba(110, 231, 183, 0.48)", 1.9);
  });

  // Тяжёлая левая кулак-лапа тролля
  parts.leftArm = bakePart(66, 94, 24, 16, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-10, -10);
      c.bezierCurveTo(14, -10, 26, 16, 22, 46);
      c.bezierCurveTo(22, 64, 8, 72, -6, 68);
      c.bezierCurveTo(-18, 64, -20, 48, -14, 34);
      c.bezierCurveTo(-16, 16, -18, 0, -10, -10);
      c.closePath();
    }, gradV(ctx, -10, 72, [[0, "#248752"], [0.55, "#0e4528"], [1, "#062113"]]), INK, 2.8);
    // Узловатые костяшки и когти
    [[-12, 64, -18, 74], [-2, 67, -4, 77], [8, 66, 10, 76]].forEach(([x0, y0, x1, y1]) => {
      inkShape(ctx, (c) => { c.moveTo(x0 - 2, y0 - 2); c.lineTo(x1, y1); c.lineTo(x0 + 3, y0 + 1); c.closePath(); }, "#e2d6b0", INK, 1.5);
    });
    drawInkHatch(ctx, [[-10, 10, 12, 14], [-10, 24, 14, 28], [-10, 40, 12, 44]], "rgba(6,4,10,0.72)", 1.4);
  });

  // Правая рука-гигант с вырванным корявым болотный ДУБОМ-ДУБИНОЙ!
  parts.clubArm = bakePart(122, 168, 78, 106, (ctx) => {
    // Мускулистое предплечье
    inkShape(ctx, (c) => {
      c.moveTo(12, 6); c.quadraticCurveTo(-12, 18, -32, 8);
      c.lineTo(-34, -12); c.quadraticCurveTo(-10, -8, 12, -16); c.closePath();
    }, gradV(ctx, -16, 18, [[0, "#2ea868"], [1, "#0d3d23"]]), INK, 2.9);

    // Огромная корявая дубина из вырванного болотного ствола с сучьями, мхом и железной скобой!
    inkShape(ctx, (c) => {
      c.moveTo(-28, 36); c.lineTo(-18, 36);
      c.bezierCurveTo(-16, 0, -10, -40, -4, -84);
      c.lineTo(-16, -98); c.lineTo(-26, -88); c.lineTo(-42, -96);
      c.bezierCurveTo(-50, -68, -44, -36, -34, -8);
      c.closePath();
    }, gradL(ctx, -50, -80, -6, 20, [[0, "#7c5230"], [0.45, "#4d301a"], [1, "#1e120a"]]), INK, 3.0);

    // Боковой обломанный сук + вросший валун-утяжелитель
    inkShape(ctx, (c) => {
      c.moveTo(-44, -64); c.lineTo(-64, -76); c.lineTo(-56, -54); c.lineTo(-42, -50); c.closePath();
    }, "#5c3920", INK, 2.3);
    inkShape(ctx, (c) => {
      c.ellipse(-26, -64, 16, 13, -0.2, 0, Math.PI * 2);
    }, gradV(ctx, -78, -50, [[0, "#94a3b8"], [1, "#334155"]]), INK, 2.3);

    // Ржавый обруч, держащий камень, и пучок мха
    inkShape(ctx, (c) => { c.roundRect(-42, -52, 34, 8, 2); }, "#64748b", INK, 2.0);
    inkShape(ctx, (c) => {
      c.moveTo(-36, -90); c.quadraticCurveTo(-24, -104, -10, -90); c.quadraticCurveTo(-24, -84, -36, -90); c.closePath();
    }, "#84cc16", INK, 1.8);

    drawInkHatch(ctx, [[-34, -36, -24, -10], [-22, -40, -16, -8], [-32, -82, -26, -72]], "rgba(8,5,11,0.7)", 1.35);
    drawRimStroke(ctx, (c) => { c.moveTo(-42, -92); c.bezierCurveTo(-48, -64, -42, -34, -34, -8); }, "rgba(190, 242, 100, 0.42)", 1.6);

    // Огромный кулак тролля поверх рукояти
    inkShape(ctx, (c) => { c.ellipse(-26, 2, 13, 11, -0.15, 0, Math.PI * 2); }, "#22824f", INK, 2.6);
  });

  // Грубая звериная голова тролля с длинным крючковатым носом и бивнями-клыками
  parts.head = bakePart(84, 78, 42, 42, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-26, -10);
      c.bezierCurveTo(-28, -32, -6, -38, 12, -34);
      c.bezierCurveTo(28, -28, 30, -2, 22, 16);
      c.quadraticCurveTo(0, 28, -22, 18);
      c.closePath();
    }, gradL(ctx, -28, -34, 28, 22, [[0, "#34b872"], [0.5, "#186b3f"], [1, "#092b1a"]]), INK, 2.9);

    // Торчащие лохматые уши тролля
    inkShape(ctx, (c) => {
      c.moveTo(-24, -12); c.lineTo(-38, -20); c.lineTo(-28, 0); c.closePath();
      c.moveTo(24, -10); c.lineTo(38, -18); c.lineTo(28, 2); c.closePath();
    }, "#155e37", INK, 2.2);

    // Глубокая надбровная тень
    inkShape(ctx, (c) => {
      c.moveTo(-24, -14); c.quadraticCurveTo(0, -24, 22, -14);
      c.quadraticCurveTo(14, -2, 0, -4); c.quadraticCurveTo(-14, -2, -24, -14); c.closePath();
    }, "#050d08", null);

    // Длинный тяжёлый мясистый нос, свисающий над губой!
    inkShape(ctx, (c) => {
      c.moveTo(-7, -12); c.bezierCurveTo(-12, 2, -10, 16, 0, 16);
      c.bezierCurveTo(10, 16, 12, 2, 7, -12); c.closePath();
    }, gradV(ctx, -12, 16, [[0, "#34b872"], [1, "#114d2d"]]), INK, 2.3);

    // Широкий злобный рот + два массивных нижних клыка-бивня!
    inkShape(ctx, (c) => {
      c.moveTo(-18, 14); c.quadraticCurveTo(0, 10, 18, 14);
      c.quadraticCurveTo(0, 24, -18, 18); c.closePath();
    }, "#1f080d", INK, 2.0);
    inkShape(ctx, (c) => {
      c.moveTo(-16, 17); c.lineTo(-13, 1); c.lineTo(-8, 16); c.closePath();
      c.moveTo(16, 17); c.lineTo(13, 1); c.lineTo(8, 16); c.closePath();
    }, gradV(ctx, 1, 17, [[0, "#fff8dc"], [1, "#c2ab70"]]), INK, 1.8);

    drawInkHatch(ctx, [[-14, -28, 6, -26], [10, -20, 22, -16]], "rgba(6,4,10,0.68)", 1.3);
  });

  return {
    shadowRx: 66,
    shadowRy: 14,
    auraY: -68,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const breath = Math.sin(t * 2.2);
      const breath2 = Math.sin(t * 2.2 - 0.8);
      const recoil = Math.min(1, knockback / 16);

      const tx = -strike * 26 + windup * 12 + recoil * 14;
      const ty = -60 + breath * 3.0 - windup * 6 + strike * 8 + death * 42;
      const tRot = -strike * 0.22 + windup * 0.16 + recoil * 0.2 + death * 0.78;

      // 1. Ноги-столбы
      withBone(ctx, tx * 0.4, -42 + death * 22, death * 0.35, 1, 1 - breath * 0.02, () => {
        drawPart(ctx, parts.legs, hitFlash);
      });

      // 2. Корпус тролля
      withBone(ctx, tx, ty, tRot, 1 + breath * 0.025, 1 - breath * 0.022, () => {
        // Левая тяжёлая лапа
        withBone(ctx, 34, -14, -0.08 + breath2 * 0.08 + strike * 0.32 - windup * 0.22, 1, 1, () => {
          drawPart(ctx, parts.leftArm, hitFlash);
        });

        // Громадный торс
        drawPart(ctx, parts.torso, hitFlash);

        // Втянутая в плечи голова
        withBone(ctx, -6, -32, -0.05 + breath2 * 0.06 - windup * 0.22 + strike * 0.16 + recoil * 0.28, 1, 1, () => {
          drawPart(ctx, parts.head, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            const ec = strike > 0.15 ? "#ff4d2e" : "#fde047";
            drawGlowEye(ctx, -11, -10, 3.1 + strike * 0.8, ec, "#ffffff", ea);
            drawGlowEye(ctx, 11, -10, 3.1 + strike * 0.8, ec, "#ffffff", ea);
          }
        });

        // Правая рука с дубом-дубиной (сокрушительный замах через голову!)
        const clubRot = 0.08 + breath * 0.06 + windup * 1.18 - strike * 1.72 + recoil * 0.3;
        withBone(ctx, -34, -16, clubRot, 1, 1, () => {
          drawPart(ctx, parts.clubArm, hitFlash);
        });
      });

      // Мощная ударная дуга и летящая щепа/грязь при ударе дубиной
      if (strike > 0.2) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.2) * 1.15;
        ctx.strokeStyle = "#6ee7b7";
        ctx.lineWidth = 8.2 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(tx - 44, ty - 14, 62, Math.PI * 0.56, Math.PI * 1.44);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
