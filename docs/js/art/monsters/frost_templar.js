import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Заиндевевший соборный плащ с обледеневшей бахромой за спиной
  parts.cloak = bakePart(106, 124, 53, 20, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-26, -10);
      c.bezierCurveTo(-42, 24, -50, 62, -42, 94);
      c.lineTo(-24, 80); c.lineTo(-8, 98); c.lineTo(10, 82); c.lineTo(28, 96); c.lineTo(44, 80);
      c.bezierCurveTo(48, 48, 40, 16, 26, -10);
      c.closePath();
    }, gradV(ctx, -10, 98, [[0, "#1e3a8a"], [0.5, "#172554"], [0.85, "#0b132b"], [1, "#60a5fa"]]), INK, 2.9);

    drawInkHatch(ctx, [
      [-28, 16, -34, 68], [-10, 22, -14, 74], [10, 20, 14, 74], [28, 16, 32, 66]
    ], "rgba(6, 4, 12, 0.76)", 1.4);

    // Морозная кромка по рваному подолу
    drawRimStroke(ctx, (c) => {
      c.moveTo(-40, 88); c.lineTo(-24, 76); c.lineTo(-8, 93); c.lineTo(10, 78); c.lineTo(28, 91);
    }, "rgba(186, 230, 253, 0.62)", 1.7);
  });

  // Латные поножи храмовника с ледяными наростами
  parts.greaves = bakePart(102, 68, 51, 14, (ctx) => {
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 10, -8); c.lineTo(s * 32, -8); c.lineTo(s * 38, 46);
        c.lineTo(s * 12, 48); c.closePath();
      }, gradL(ctx, s * 10, 0, s * 38, 0, [[0, "#93c5fd"], [0.45, "#3b5998"], [1, "#172554"]]), INK, 2.7);
      // Ребристые наколенники
      inkShape(ctx, (c) => {
        c.moveTo(s * 22, 4); c.lineTo(s * 33, 14); c.lineTo(s * 22, 24); c.lineTo(s * 11, 14); c.closePath();
      }, gradV(ctx, 4, 24, [[0, "#e0f2fe"], [1, "#1e3a8a"]]), INK, 2.0);
    }
    drawInkHatch(ctx, [[-31, 28, -15, 32], [-33, 37, -15, 41], [15, 28, 31, 32], [15, 37, 33, 41]], "rgba(6,4,12,0.7)", 1.3);
  });

  // Готическая кираса с табардом-крестом и ледяными кристаллами на наплечниках!
  parts.cuirass = bakePart(134, 114, 67, 60, (ctx) => {
    // Латная грудь
    inkShape(ctx, (c) => {
      c.moveTo(-36, -34); c.quadraticCurveTo(0, -46, 36, -34);
      c.bezierCurveTo(44, -6, 34, 24, 24, 38);
      c.lineTo(0, 48); c.lineTo(-24, 38);
      c.bezierCurveTo(-34, 24, -44, -6, -36, -34); c.closePath();
    }, gradL(ctx, -40, -42, 40, 46, [
      [0, "#bfdbfe"], [0.32, "#476a9e"], [0.72, "#1e293b"], [1, "#090f1f"]
    ]), INK, 3.1);

    // Замёрзший соборный табард с серебряно-голубым крестом-снежинкой
    inkShape(ctx, (c) => {
      c.moveTo(-18, -24); c.lineTo(18, -24); c.lineTo(22, 36); c.lineTo(0, 48); c.lineTo(-22, 36); c.closePath();
    }, gradV(ctx, -24, 48, [[0, "#1d4ed8"], [0.6, "#172554"], [1, "#090d20"]]), INK, 2.2);

    ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(0, 32);
    ctx.moveTo(-13, 2); ctx.lineTo(13, 2);
    ctx.stroke();
    ctx.strokeStyle = "#60a5fa"; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-7, -5); ctx.lineTo(7, 9);
    ctx.moveTo(7, -5); ctx.lineTo(-7, 9);
    ctx.stroke();

    // Пояс с цепью-чётками
    inkShape(ctx, (c) => { c.roundRect(-28, 14, 56, 9, 2); }, "#1e293b", INK, 2.0);
    inkShape(ctx, (c) => { c.roundRect(-7, 13, 14, 11, 2); }, "#93c5fd", INK, 1.8);

    // Мощные наплечники, проросшие острыми кристаллами вечного льда!
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 30, -34); c.lineTo(s * 54, -56); c.lineTo(s * 48, -28); c.closePath();
        c.moveTo(s * 40, -24); c.lineTo(s * 62, -36); c.lineTo(s * 50, -14); c.closePath();
      }, gradV(ctx, -56, -14, [[0, "#e0f2fe"], [0.5, "#60a5fa"], [1, "#1e3a8a"]]), INK, 2.1);

      inkShape(ctx, (c) => {
        c.moveTo(s * 18, -38);
        c.bezierCurveTo(s * 44, -44, s * 58, -22, s * 50, 2);
        c.quadraticCurveTo(s * 34, 4, s * 20, -12); c.closePath();
      }, gradL(ctx, s * 18, -40, s * 56, 2, [[0, "#dbeafe"], [0.45, "#475569"], [1, "#0f172a"]]), INK, 2.8);
    }

    drawRimStroke(ctx, (c) => {
      c.moveTo(-48, -4); c.bezierCurveTo(-54, -22, -42, -40, -20, -38);
    }, "rgba(224, 242, 254, 0.78)", 1.8);
  });

  // Левая рука с готическим хрустально-стальным щитом храмовника
  parts.shieldArm = bakePart(74, 106, 22, 48, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-12, -40); c.lineTo(14, -46); c.lineTo(40, -36);
      c.bezierCurveTo(46, -2, 36, 32, 14, 52);
      c.bezierCurveTo(-8, 34, -16, -2, -12, -40); c.closePath();
    }, gradL(ctx, -14, -44, 44, 52, [[0, "#e0f2fe"], [0.35, "#60a5fa"], [0.75, "#1e3a8a"], [1, "#0b132b"]]), INK, 3.1);

    // Гранёное ледяное зеркало внутри стальной рамы щита
    inkShape(ctx, (c) => {
      c.moveTo(-4, -31); c.lineTo(14, -36); c.lineTo(32, -28);
      c.bezierCurveTo(36, -2, 28, 24, 14, 40);
      c.bezierCurveTo(0, 26, -6, -2, -4, -31); c.closePath();
    }, gradV(ctx, -36, 40, [[0, "#bae6fd"], [0.45, "#2563eb"], [1, "#0f172a"]]), INK, 1.9);

    // Снежинковая эмблема собора
    ctx.strokeStyle = "#f0f9ff"; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(14, -22); ctx.lineTo(14, 24);
    ctx.moveTo(0, -4); ctx.lineTo(28, -4);
    ctx.moveTo(4, -14); ctx.lineTo(24, 6);
    ctx.moveTo(24, -14); ctx.lineTo(4, 6);
    ctx.stroke();

    drawRimStroke(ctx, (c) => { c.moveTo(-10, -36); c.bezierCurveTo(-13, 0, -4, 28, 12, 48); }, "rgba(240, 249, 255, 0.82)", 1.8);
  });

  // Правая рука с тяжёлым Ледяным Боевым Молотом-Кропилом!
  parts.hammerArm = bakePart(122, 162, 74, 102, (ctx) => {
    // Латное предплечье
    inkShape(ctx, (c) => {
      c.moveTo(10, -4); c.lineTo(-14, 10); c.lineTo(-32, 4); c.lineTo(-30, -10); c.lineTo(-8, -8); c.lineTo(8, -14); c.closePath();
    }, gradV(ctx, -14, 10, [[0, "#bfdbfe"], [0.55, "#475569"], [1, "#1e293b"]]), INK, 2.7);

    // Длинное кованое древко
    inkShape(ctx, (c) => {
      c.moveTo(-29, 38); c.lineTo(-21, 38); c.lineTo(-24, -66); c.lineTo(-32, -66); c.closePath();
    }, gradL(ctx, -32, 0, -21, 0, [[0, "#94a3b8"], [1, "#1e293b"]]), INK, 2.3);

    // Моссивная голова молота: спереди — гранёная глыба льда, сзади — острый клевец!
    inkShape(ctx, (c) => {
      c.moveTo(-66, -74); c.lineTo(-36, -80); c.lineTo(-16, -76);
      c.lineTo(14, -64); c.lineTo(-14, -50); // клевец
      c.lineTo(-36, -46); c.lineTo(-66, -50); c.lineTo(-72, -62);
      c.closePath();
    }, gradL(ctx, -72, -64, 14, -64, [
      [0, "#f0f9ff"], [0.3, "#60a5fa"], [0.65, "#334155"], [1, "#0f172a"]
    ]), INK, 2.9);

    // Ледяные шипы-сосульки на бойке и навершии молота
    inkShape(ctx, (c) => {
      c.moveTo(-34, -78); c.lineTo(-28, -98); c.lineTo(-20, -76); c.closePath();
      c.moveTo(-64, -70); c.lineTo(-78, -74); c.lineTo(-68, -58); c.closePath();
      c.moveTo(-56, -48); c.lineTo(-62, -34); c.lineTo(-46, -47); c.closePath();
    }, gradV(ctx, -98, -34, [[0, "#ffffff"], [0.5, "#7dd3fc"], [1, "#1d4ed8"]]), INK, 1.8);

    // Стальная оковка + латная рукавица
    inkShape(ctx, (c) => { c.roundRect(-36, -72, 18, 20, 2); }, "#475569", INK, 2.0);
    inkShape(ctx, (c) => { c.roundRect(-34, -4, 17, 15, 4); }, "#cbd5e1", INK, 2.4);
  });

  // Ведерный шлем-топфхельм храмовника с ледяным венцом и инеем!
  parts.helmet = bakePart(82, 92, 41, 60, (ctx) => {
    // Ледяная корона-сосульки поверх шлема
    inkShape(ctx, (c) => {
      c.moveTo(-20, -34); c.lineTo(-26, -52); c.lineTo(-10, -40);
      c.lineTo(0, -58); c.lineTo(10, -40); c.lineTo(26, -52); c.lineTo(20, -34);
      c.closePath();
    }, gradV(ctx, -58, -34, [[0, "#ffffff"], [0.55, "#7dd3fc"], [1, "#2563eb"]]), INK, 2.2);

    // Строгий ведерный шлем крестоносца
    inkShape(ctx, (c) => {
      c.moveTo(-23, -36); c.quadraticCurveTo(0, -44, 23, -36);
      c.lineTo(25, 10); c.lineTo(0, 22); c.lineTo(-25, 10); c.closePath();
    }, gradL(ctx, -25, -40, 25, 20, [[0, "#dbeafe"], [0.42, "#475569"], [0.82, "#1e293b"], [1, "#090f1f"]]), INK, 2.9);

    // Золотисто-ледяной крест на лицевой пластине + узкая чёрная прорезь глаз
    inkShape(ctx, (c) => {
      c.moveTo(-20, -14); c.lineTo(20, -14); c.lineTo(18, -5); c.lineTo(-18, -5); c.closePath();
    }, "#040814", "#93c5fd", 1.7);
    ctx.strokeStyle = "#93c5fd"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 18); ctx.stroke();

    // Дыхательные отверстия на щёках
    ctx.fillStyle = INK;
    [[-14, 2], [-8, 4], [-13, 9], [14, 2], [8, 4], [13, 9]].forEach(([dx, dy]) => {
      ctx.beginPath(); ctx.arc(dx, dy, 1.8, 0, Math.PI * 2); ctx.fill();
    });

    drawRimStroke(ctx, (c) => { c.moveTo(-22, -34); c.lineTo(-23, 8); }, "rgba(240, 249, 255, 0.8)", 1.7);
  });

  return {
    shadowRx: 58,
    shadowRy: 13,
    auraY: -72,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const breath = Math.sin(t * 2.4);
      const breath2 = Math.sin(t * 2.4 - 0.8);
      const recoil = Math.min(1, knockback / 16);

      const tx = -strike * 26 + windup * 12 + recoil * 14;
      const ty = -60 + breath * 2.2 - windup * 5 + strike * 5 + death * 42;
      const tRot = -strike * 0.2 + windup * 0.14 + recoil * 0.22 + death * 0.78;

      // 1. Ноги-поножи на ледяном полу
      withBone(ctx, tx * 0.4, -48 + death * 24, death * 0.35, 1, 1 - breath * 0.015, () => {
        drawPart(ctx, parts.greaves, hitFlash);
      });

      // 2. Корпус Ледяного Храмовника
      withBone(ctx, tx, ty, tRot, 1 + breath * 0.018, 1 - breath * 0.016, () => {
        withBone(ctx, 2, -30, Math.sin(t * 2.0) * 0.06 + strike * 0.2, 1, 1, () => {
          drawPart(ctx, parts.cloak, hitFlash);
        });

        drawPart(ctx, parts.cuirass, hitFlash);

        // Левая рука со щитом
        withBone(ctx, 30, -12, -0.05 + breath2 * 0.05 - recoil * 0.24 + strike * 0.2, 1, 1, () => {
          drawPart(ctx, parts.shieldArm, hitFlash);
        });

        // Шлем с холодными голубыми глазами в прорези
        withBone(ctx, 0, -46, -0.03 + breath2 * 0.04 - windup * 0.16 + strike * 0.14 + recoil * 0.26, 1, 1, () => {
          drawPart(ctx, parts.helmet, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            drawGlowEye(ctx, -8, -9.5, 3.0 + strike * 0.9, "#60a5fa", "#ffffff", ea);
            drawGlowEye(ctx, 8, -9.5, 3.0 + strike * 0.9, "#60a5fa", "#ffffff", ea);
          }
        });

        // Правая рука с Ледяным Молотом (тяжёлый сокрушающий удар!)
        const hamRot = 0.08 + breath * 0.05 + windup * 1.2 - strike * 1.72 + recoil * 0.3;
        withBone(ctx, -30, -16, hamRot, 1, 1, () => {
          drawPart(ctx, parts.hammerArm, hitFlash);
          if (death < 0.7) {
            drawGlowEye(ctx, -56, -62, 4.0 + strike * 2.4, "#7dd3fc", "#ffffff", 0.82 * (1 - death));
          }
        });
      });

      // Морозная ударная волна молота
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.15;
        ctx.strokeStyle = "#60a5fa";
        ctx.lineWidth = 8.4 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(tx - 44, ty - 16, 64, Math.PI * 0.55, Math.PI * 1.46);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.2 * strike;
        ctx.beginPath();
        ctx.arc(tx - 48, ty - 16, 58, Math.PI * 0.62, Math.PI * 1.40);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
