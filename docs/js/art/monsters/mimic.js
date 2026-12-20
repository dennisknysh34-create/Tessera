import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Когтистая деревянно-костяная лапа-щепка (используется в 4 экземплярах)
  parts.legL = bakePart(54, 46, 44, 14, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(4, -6);
      c.bezierCurveTo(-12, -12, -26, -2, -34, 16);
      c.lineTo(-40, 26); c.lineTo(-28, 22);
      c.bezierCurveTo(-20, 8, -10, 4, 4, 6);
      c.closePath();
    }, gradV(ctx, -10, 26, [[0, "#6d4528"], [0.6, "#3a2112"], [1, "#180d07"]]), INK, 2.5);
    // Острый ржавый гвоздь-коготь
    inkShape(ctx, (c) => {
      c.moveTo(-36, 20); c.lineTo(-42, 30); c.lineTo(-30, 23); c.closePath();
    }, "#cbd5e1", INK, 1.5);
    drawInkHatch(ctx, [[-18, -2, -10, 4], [-26, 8, -18, 13]], "rgba(8,5,11,0.7)", 1.2);
  });

  parts.legR = bakePart(54, 46, 10, 14, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-4, -6);
      c.bezierCurveTo(12, -12, 26, -2, 34, 16);
      c.lineTo(40, 26); c.lineTo(28, 22);
      c.bezierCurveTo(20, 8, 10, 4, -4, 6);
      c.closePath();
    }, gradV(ctx, -10, 26, [[0, "#5c3920"], [0.6, "#2e190d"], [1, "#140a05"]]), INK, 2.5);
    inkShape(ctx, (c) => {
      c.moveTo(36, 20); c.lineTo(42, 30); c.lineTo(30, 23); c.closePath();
    }, "#94a3b8", INK, 1.5);
  });

  // Нижняя половина винной бочки + ряд нижних клыков и тёмное нутро пасти
  parts.barrelLower = bakePart(122, 86, 61, 44, (ctx) => {
    // Глубокая кровавая пасть внутри бочки
    inkShape(ctx, (c) => {
      c.ellipse(0, -10, 48, 22, 0, 0, Math.PI * 2);
    }, gradV(ctx, -32, 12, [[0, "#0b0306"], [0.65, "#420918"], [1, "#7a1428"]]), INK, 2.6);

    // Дубовые клёпки нижней части бочки
    inkShape(ctx, (c) => {
      c.moveTo(-50, -8);
      c.bezierCurveTo(-52, 16, -42, 34, -26, 38);
      c.quadraticCurveTo(0, 43, 26, 38);
      c.bezierCurveTo(42, 34, 52, 16, 50, -8);
      c.quadraticCurveTo(0, 8, -50, -8);
      c.closePath();
    }, gradL(ctx, -50, 0, 50, 10, [
      [0, "#875933"], [0.35, "#613c20"], [0.75, "#362011"], [1, "#1a0e07"]
    ]), INK, 3.0);

    // Линии досок и трещины
    drawInkHatch(ctx, [
      [-32, -2, -28, 36], [-16, 2, -14, 39], [0, 4, 0, 40],
      [16, 2, 14, 39], [32, -2, 28, 36]
    ], "rgba(8,5,11,0.72)", 1.6);

    // Кованый железный обруч с заклёпками
    inkShape(ctx, (c) => {
      c.moveTo(-47, 14); c.quadraticCurveTo(0, 26, 47, 14);
      c.lineTo(44, 24); c.quadraticCurveTo(0, 36, -44, 24); c.closePath();
    }, gradL(ctx, -47, 18, 47, 18, [[0, "#94a3b8"], [0.45, "#475569"], [1, "#1e293b"]]), INK, 2.2);
    [-34, -14, 6, 26, 38].forEach((rx) => {
      ctx.fillStyle = "#e2e8f0"; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(rx, 21 + (1 - Math.abs(rx) / 48) * 6, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });

    // Нижний ряд острых неровных клыков + железные гвозди
    const teeth = [[-40, -5, -38, -20, -31, -3], [-27, -2, -24, -18, -18, 0], [-12, 1, -8, -16, -2, 2],
                   [4, 2, 9, -17, 15, 0], [20, -1, 25, -18, 30, -3], [34, -4, 40, -19, 44, -7]];
    teeth.forEach(([x0, y0, xt, yt, x1, y1]) => {
      inkShape(ctx, (c) => {
        c.moveTo(x0, y0); c.lineTo(xt, yt); c.lineTo(x1, y1); c.closePath();
      }, gradV(ctx, yt, y0, [[0, "#fff8e1"], [1, "#c7ab72"]]), INK, 1.8);
    });

    // Краник бочки, из которого капает багровое вино
    inkShape(ctx, (c) => {
      c.roundRect(-5, 16, 10, 12, 2);
    }, "#d99a3a", INK, 1.8);

    drawRimStroke(ctx, (c) => {
      c.moveTo(-48, -6); c.bezierCurveTo(-48, 14, -40, 30, -24, 35);
    }, "rgba(255, 206, 136, 0.42)", 1.6);
  });

  // Верхняя крышка-челюсть бочки (откидывается вверх на шарнире справа!)
  parts.barrelUpper = bakePart(126, 78, 96, 56, (ctx) => {
    // Верхние острые клыки (свисают из-под обруча)
    const uteeth = [[-82, -2, -80, 14, -72, 0], [-66, 2, -62, 18, -56, 3], [-48, 3, -44, 17, -38, 3],
                    [-30, 3, -25, 18, -20, 2], [-12, 1, -7, 15, -2, 0]];
    uteeth.forEach(([x0, y0, xt, yt, x1, y1]) => {
      inkShape(ctx, (c) => {
        c.moveTo(x0, y0); c.lineTo(xt, yt); c.lineTo(x1, y1); c.closePath();
      }, gradV(ctx, y0, yt, [[0, "#c2a46b"], [1, "#fff8e1"]]), INK, 1.8);
    });

    // Основной свод верхней половины бочки
    inkShape(ctx, (c) => {
      c.moveTo(-88, -4);
      c.bezierCurveTo(-86, -28, -74, -44, -56, -48);
      c.quadraticCurveTo(-36, -54, -14, -48);
      c.bezierCurveTo(2, -42, 12, -26, 10, -4);
      c.quadraticCurveTo(-38, 10, -88, -4);
      c.closePath();
    }, gradL(ctx, -88, -48, 12, 4, [
      [0, "#96643a"], [0.4, "#684122"], [0.8, "#382112"], [1, "#180d07"]
    ]), INK, 3.0);

    // Деревянные доски + щели
    drawInkHatch(ctx, [
      [-68, -45, -70, 0], [-52, -49, -54, 4], [-36, -50, -38, 4], [-20, -48, -22, 2], [-6, -42, -6, -2]
    ], "rgba(8,5,11,0.72)", 1.6);

    // Изогнутый лопнувший железный обруч
    inkShape(ctx, (c) => {
      c.moveTo(-84, -24); c.quadraticCurveTo(-38, -12, 8, -24);
      c.lineTo(10, -14); c.quadraticCurveTo(-38, -2, -86, -14); c.closePath();
    }, gradL(ctx, -86, -20, 10, -20, [[0, "#cbd5e1"], [0.5, "#64748b"], [1, "#1e293b"]]), INK, 2.2);

    // Крышка бочки сверху
    inkShape(ctx, (c) => {
      c.ellipse(-38, -44, 34, 8, -0.04, 0, Math.PI * 2);
    }, "#52321b", INK, 2.3);

    drawRimStroke(ctx, (c) => {
      c.moveTo(-84, -8); c.bezierCurveTo(-82, -28, -72, -42, -52, -46);
    }, "rgba(255, 214, 150, 0.48)", 1.7);
  });

  return {
    shadowRx: 58,
    shadowRy: 13,
    auraY: -56,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const breath = Math.sin(t * 3.0);
      const rattle = Math.sin(t * 9.5) * Math.max(0, Math.sin(t * 1.6));
      const recoil = Math.min(1, knockback / 16);

      const mx = -strike * 22 + windup * 10 + recoil * 14;
      const my = -46 + breath * 2.5 - windup * 8 + strike * 3 + death * 30;
      const mRot = -strike * 0.14 + windup * 0.14 + recoil * 0.18 + death * 0.55;

      // 1. Четыре паучьих лапы-щепки (бегают и упираются в пол)
      const step = Math.sin(t * 4.4);
      withBone(ctx, mx - 38, my + 24, -0.15 + step * 0.16 - windup * 0.3, 0.92, 0.92, () => drawPart(ctx, parts.legL, hitFlash));
      withBone(ctx, mx + 36, my + 24, 0.15 - step * 0.16 + windup * 0.2, 0.92, 0.92, () => drawPart(ctx, parts.legR, hitFlash));
      withBone(ctx, mx - 28, my + 32, -0.05 - step * 0.14 + strike * 0.25, 1.05, 1.05, () => drawPart(ctx, parts.legL, hitFlash));
      withBone(ctx, mx + 28, my + 32, 0.05 + step * 0.14 - strike * 0.2, 1.05, 1.05, () => drawPart(ctx, parts.legR, hitFlash));

      // 2. Корпус бочки-мимика
      withBone(ctx, mx, my, mRot, 1 + breath * 0.025, 1 - breath * 0.025, () => {
        drawPart(ctx, parts.barrelLower, hitFlash);

        // Угол раскрытия крышки-челюсти (широко распахивается на атаке!)
        const mawOpen = 0.26 + Math.max(0, breath) * 0.14 + rattle * 0.08 + windup * 0.52 + strike * 0.36 + recoil * 0.28;

        // Внутренняя тёмная пропасть пасти + 3 асимметричных глаза мимика!
        ctx.save();
        inkShape(ctx, (c) => {
          c.moveTo(-46, -12);
          c.quadraticCurveTo(0, -14 - mawOpen * 54, 46, -12);
          c.quadraticCurveTo(0, 6, -46, -12);
          c.closePath();
        }, "#070208", null);

        if (death < 0.7) {
          const ea = Math.max(0, 1 - death * 1.4);
          const eyeY = -16 - mawOpen * 18;
          drawGlowEye(ctx, -20, eyeY, 3.8 + strike * 0.8, "#fbbf24", "#ffffff", ea);
          drawGlowEye(ctx, 4, eyeY - 5, 4.4 + strike, "#f59e0b", "#ffffff", ea);
          drawGlowEye(ctx, 22, eyeY + 2, 3.0 + strike * 0.6, "#fbbf24", "#ffffff", ea);
        }

        // Хлыстовой малиновый язык-щупальце, вылетающий из пасти!
        const tongueReach = 1.0 + strike * 1.35 + Math.sin(t * 4.2) * 0.18;
        const tw = Math.sin(t * 6.5) * 10;
        const tEndX = -46 - 24 * tongueReach;
        const tEndY = 2 + tw * 0.6 - strike * 14;
        ctx.lineCap = "round";
        ctx.strokeStyle = INK; ctx.lineWidth = 13.5;
        ctx.beginPath(); ctx.moveTo(-4, -8); ctx.bezierCurveTo(-24, -18 - tw * 0.5, -42, 14 + tw, tEndX, tEndY); ctx.stroke();
        ctx.strokeStyle = "#be185d"; ctx.lineWidth = 8.2;
        ctx.beginPath(); ctx.moveTo(-4, -8); ctx.bezierCurveTo(-24, -18 - tw * 0.5, -42, 14 + tw, tEndX, tEndY); ctx.stroke();
        ctx.strokeStyle = "#f9a8d4"; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(-6, -10); ctx.bezierCurveTo(-24, -20 - tw * 0.5, -42, 12 + tw, tEndX + 2, tEndY - 2); ctx.stroke();
        ctx.restore();

        // Верхняя крышка на шарнире справа!
        withBone(ctx, 42, -10, mawOpen, 1, 1, () => {
          drawPart(ctx, parts.barrelUpper, hitFlash);
        });
      });

      // Слюна/винные капли при укусе
      if (strike > 0.22) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.22) * 1.15;
        ctx.strokeStyle = "#fb7185";
        ctx.lineWidth = 5 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(mx - 48, my - 10, 42, Math.PI * 0.65, Math.PI * 1.35);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
