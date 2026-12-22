import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Монументальный изорванный рыцарский плащ холодного сланцево-ледяного цвета
  parts.cape = bakePart(150, 146, 75, 22, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-36, -12);
      c.bezierCurveTo(-58, 28, -68, 76, -58, 114);
      c.lineTo(-36, 98); c.lineTo(-16, 118); c.lineTo(6, 102); c.lineTo(30, 118); c.lineTo(56, 104);
      c.bezierCurveTo(66, 66, 56, 20, 36, -12);
      c.closePath();
    }, gradV(ctx, -12, 118, [[0, "#1d3a5c"], [0.5, "#0e1d33"], [1, "#050a14"]]), INK, 3.1);

    // Потёртая серебряно-голубая кайма
    drawRimStroke(ctx, (c) => {
      c.moveTo(-54, 106); c.lineTo(-36, 93); c.lineTo(-16, 112); c.lineTo(6, 97); c.lineTo(30, 112);
    }, "rgba(125, 211, 252, 0.42)", 2.0);
    drawInkHatch(ctx, [
      [-40, 16, -46, 86], [-18, 22, -22, 92], [14, 22, 18, 92], [38, 16, 44, 82]
    ], "rgba(4, 3, 10, 0.78)", 1.6);
  });

  // Тяжёлые рифлёные готические поножи и шипастые наколенники
  parts.greaves = bakePart(114, 72, 57, 14, (ctx) => {
    // Левая латная нога
    inkShape(ctx, (c) => {
      c.moveTo(-34, -8); c.lineTo(-10, -8); c.lineTo(-14, 46);
      c.lineTo(-42, 52); c.lineTo(-38, 34); c.closePath();
    }, gradL(ctx, -42, 0, -10, 0, [[0, "#94a3b8"], [0.5, "#475569"], [1, "#1e293b"]]), INK, 2.8);
    // Правая латная нога
    inkShape(ctx, (c) => {
      c.moveTo(10, -8); c.lineTo(34, -8); c.lineTo(42, 52);
      c.lineTo(14, 46); c.closePath();
    }, gradL(ctx, 10, 0, 42, 0, [[0, "#1e293b"], [0.5, "#475569"], [1, "#7c8ea3"]]), INK, 2.8);

    // Острые наколенники-шипы
    for (let sx of [-24, 24]) {
      inkShape(ctx, (c) => {
        c.moveTo(sx, 6); c.lineTo(sx + 10, 16); c.lineTo(sx, 26); c.lineTo(sx - 10, 16); c.closePath();
      }, gradV(ctx, 6, 26, [[0, "#cbd5e1"], [1, "#334155"]]), INK, 2.1);
    }
    drawInkHatch(ctx, [[-34, 30, -18, 34], [-36, 39, -18, 43], [18, 32, 34, 36], [18, 41, 36, 45]], "rgba(6,4,10,0.72)", 1.35);
  });

  // Могучая готическая кираса с проломом в груди (сквозь трещину видны светящиеся рёбра!) и шипастыми наплечниками
  parts.cuirass = bakePart(142, 118, 71, 62, (ctx) => {
    // Основная латная кираса
    inkShape(ctx, (c) => {
      c.moveTo(-40, -34);
      c.quadraticCurveTo(0, -48, 40, -34);
      c.bezierCurveTo(46, -6, 36, 22, 26, 36);
      c.lineTo(0, 48); c.lineTo(-26, 36);
      c.bezierCurveTo(-36, 22, -46, -6, -40, -34);
      c.closePath();
    }, gradL(ctx, -44, -44, 44, 44, [
      [0, "#94a3b8"], [0.35, "#475569"], [0.72, "#1e293b"], [1, "#0b1120"]
    ]), INK, 3.2);

    // Глубокий пролом в центре груди с призрачными рёбрами и ледяным сиянием!
    inkShape(ctx, (c) => {
      c.moveTo(-18, -22); c.lineTo(18, -24); c.lineTo(22, 6); c.lineTo(4, 24); c.lineTo(-16, 12); c.closePath();
    }, "#040814", INK, 2.4);
    // Призрачное сияние в груди
    const core = gradR(ctx, 0, -2, 2, 0, -2, 22, [[0, "#7dd3fc"], [0.55, "rgba(56,189,248,0.45)"], [1, "rgba(0,0,0,0)"]]);
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(0, -2, 22, 0, Math.PI * 2); ctx.fill();
    // Обнажённые рёбра в трещине лат
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 2.6;
    [-12, -4, 4, 12].forEach((ry) => {
      ctx.beginPath(); ctx.moveTo(-14, ry); ctx.quadraticCurveTo(0, ry - 4, 14, ry); ctx.stroke();
    });

    // Свисающие латные набедренники (тассеты)
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 8, 32); c.lineTo(s * 34, 26); c.lineTo(s * 38, 48); c.lineTo(s * 12, 52); c.closePath();
      }, gradV(ctx, 26, 52, [[0, "#64748b"], [1, "#1e293b"]]), INK, 2.3);
    }

    // МОГУЧИЕ ШИПАСТЫЕ ГОТИЧЕСКИЕ НАПЛЕЧНИКИ (символ «+1 Броня каждый ход»!)
    for (let s of [-1, 1]) {
      // Главный шип наплечника
      inkShape(ctx, (c) => {
        c.moveTo(s * 36, -34); c.lineTo(s * 64, -52); c.lineTo(s * 50, -22); c.closePath();
      }, gradV(ctx, -52, -22, [[0, "#e2e8f0"], [1, "#334155"]]), INK, 2.4);
      // Многослойная пластина наплечника
      inkShape(ctx, (c) => {
        c.moveTo(s * 18, -38);
        c.bezierCurveTo(s * 46, -46, s * 64, -22, s * 56, 2);
        c.quadraticCurveTo(s * 36, 4, s * 22, -12);
        c.closePath();
      }, gradL(ctx, s * 18, -40, s * 60, 4, [[0, "#cbd5e1"], [0.5, "#475569"], [1, "#0f172a"]]), INK, 2.9);
      // Рёбра жёсткости на наплечнике
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(s * 28, -32); ctx.quadraticCurveTo(s * 44, -28, s * 50, -10); ctx.stroke();
    }

    drawInkHatch(ctx, [[-34, 6, -20, 12], [-32, 16, -18, 22], [20, 6, 34, 12], [18, 16, 32, 22]], "rgba(6,4,10,0.72)", 1.4);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-54, -4); c.bezierCurveTo(-60, -24, -46, -42, -22, -38);
    }, "rgba(186, 230, 253, 0.72)", 1.8);
  });

  // Левая латная рука с огромным готическим башенным щитом!
  parts.shieldArm = bakePart(76, 114, 24, 52, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-14, -44);
      c.lineTo(14, -50); c.lineTo(42, -40);
      c.bezierCurveTo(48, -4, 38, 34, 14, 56);
      c.bezierCurveTo(-10, 36, -18, -2, -14, -44);
      c.closePath();
    }, gradL(ctx, -16, -48, 46, 56, [[0, "#94a3b8"], [0.45, "#475569"], [0.85, "#1e293b"], [1, "#090f1c"]]), INK, 3.2);

    // Внутренний ледяной щиток с высеченной руной Брони
    inkShape(ctx, (c) => {
      c.moveTo(-6, -34); c.lineTo(14, -39); c.lineTo(34, -31);
      c.bezierCurveTo(38, -2, 30, 26, 14, 44);
      c.bezierCurveTo(-2, 28, -8, -2, -6, -34); c.closePath();
    }, gradV(ctx, -38, 44, [[0, "#172554"], [1, "#050914"]]), "#7dd3fc", 1.8);

    // Светящаяся руна-крепость в центре щита
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(14, -24); ctx.lineTo(24, -6); ctx.lineTo(14, 24); ctx.lineTo(4, -6); ctx.closePath();
    ctx.moveTo(14, -24); ctx.lineTo(14, 24);
    ctx.stroke();

    // Кованые шипы по ободу щита
    [[-14, -26, -22, -28], [-12, 6, -20, 10], [42, -22, 50, -24], [36, 12, 44, 16]].forEach(([x0, y0, x1, y1]) => {
      inkShape(ctx, (c) => { c.moveTo(x0, y0 - 4); c.lineTo(x1, y1); c.lineTo(x0, y0 + 4); c.closePath(); }, "#cbd5e1", INK, 1.7);
    });

    drawRimStroke(ctx, (c) => {
      c.moveTo(-12, -40); c.bezierCurveTo(-15, 0, -6, 30, 12, 52);
    }, "rgba(224, 242, 254, 0.72)", 1.9);
  });

  // Правая латная рука с гигантским Двуручным Мечом Палача!
  parts.swordArm = bakePart(114, 174, 72, 114, (ctx) => {
    // Латный наруч и рукавица
    inkShape(ctx, (c) => {
      c.moveTo(10, -4); c.lineTo(-14, 8); c.lineTo(-32, 4); c.lineTo(-30, -10); c.lineTo(-8, -8); c.lineTo(8, -14); c.closePath();
    }, gradV(ctx, -14, 10, [[0, "#94a3b8"], [1, "#1e293b"]]), INK, 2.7);

    // Рукоять и тяжёлое навершие
    inkShape(ctx, (c) => { c.roundRect(-30, 8, 9, 28, 2); }, "#2c1a16", INK, 2.2);
    inkShape(ctx, (c) => { c.arc(-25.5, 40, 7.5, 0, Math.PI * 2); }, "#94a3b8", INK, 2.2);

    // Гарда-крылья с мини-черепом в центре!
    inkShape(ctx, (c) => {
      c.moveTo(-54, -12); c.quadraticCurveTo(-26, -2, 2, -12);
      c.lineTo(-4, 2); c.quadraticCurveTo(-26, 8, -48, 2); c.closePath();
    }, gradV(ctx, -12, 8, [[0, "#cbd5e1"], [1, "#334155"]]), INK, 2.5);
    inkShape(ctx, (c) => { c.ellipse(-26, -3, 6.5, 7, 0, 0, Math.PI * 2); }, "#e2e8f0", INK, 1.8);

    // ГИГАНТСКИЙ ЗАЗУБРЕННЫЙ КЛИНОК С ЛЕДЯНОЙ РУНОЙ ПО ДОЛУ!
    inkShape(ctx, (c) => {
      c.moveTo(-36, -6);
      c.lineTo(-39, -54); c.lineTo(-33, -60); c.lineTo(-40, -68); // боевая зазубрина!
      c.lineTo(-37, -94);
      c.lineTo(-26, -112); // остриё
      c.lineTo(-15, -94);
      c.lineTo(-14, -46); c.lineTo(-20, -40); c.lineTo(-14, -34);
      c.lineTo(-16, -6);
      c.closePath();
    }, gradL(ctx, -40, -60, -14, -60, [
      [0, "#f0f9ff"], [0.35, "#94a3b8"], [0.65, "#475569"], [1, "#1e293b"]
    ]), INK, 2.9);

    // Светящийся морозный дол вдоль клинка
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-26, -14); ctx.lineTo(-26, -92); ctx.stroke();
    drawRimStroke(ctx, (c) => {
      c.moveTo(-37, -8); c.lineTo(-38, -94); c.lineTo(-26, -110);
    }, "rgba(240, 249, 255, 0.85)", 1.7);

    // Железная латная перчатка поверх рукояти
    inkShape(ctx, (c) => { c.roundRect(-34, -4, 17, 15, 4); }, "#cbd5e1", INK, 2.4);
  });

  // Рогатый готический Большой Шлем с расколотым забралом и обломком короны!
  parts.helmet = bakePart(96, 104, 48, 70, (ctx) => {
    // Два массивных изогнутых железных рога на шлеме
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 18, -28);
        c.bezierCurveTo(s * 42, -34, s * 46, -56, s * 32, -66);
        c.bezierCurveTo(s * 34, -50, s * 28, -42, s * 14, -38);
        c.closePath();
      }, gradV(ctx, -66, -28, [[0, "#e2e8f0"], [0.55, "#64748b"], [1, "#1e293b"]]), INK, 2.5);
    }

    // Купол шлема с острым центральным гребнем
    inkShape(ctx, (c) => {
      c.moveTo(0, -56);
      c.bezierCurveTo(-22, -48, -28, -24, -24, 6);
      c.lineTo(0, 24);
      c.lineTo(24, 6);
      c.bezierCurveTo(28, -24, 22, -48, 0, -56);
      c.closePath();
    }, gradL(ctx, -28, -50, 28, 22, [
      [0, "#cbd5e1"], [0.42, "#64748b"], [0.8, "#1e293b"], [1, "#090f1c"]
    ]), INK, 3.0);

    // Чёрный T-образный прорезь-провал забрала
    inkShape(ctx, (c) => {
      c.moveTo(-19, -16); c.lineTo(19, -16); c.lineTo(17, -6);
      c.lineTo(4, -6); c.lineTo(3, 14); c.lineTo(-3, 14); c.lineTo(-4, -6);
      c.lineTo(-17, -6); c.closePath();
    }, "#03050a", INK, 1.8);

    // Дыхательные прорези на щёчных пластинах
    ctx.strokeStyle = INK; ctx.lineWidth = 1.9;
    [[-15, 0, -8, 4], [-13, 6, -7, 10], [15, 0, 8, 4], [13, 6, 7, 10]].forEach(([a, b, c2, d2]) => {
      ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c2, d2); ctx.stroke();
    });

    // Трещина-рассечение на левой стороне шлема
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-14, -40); ctx.lineTo(-8, -24); ctx.lineTo(-13, -18); ctx.stroke();

    drawRimStroke(ctx, (c) => {
      c.moveTo(-2, -52); c.bezierCurveTo(-20, -44, -25, -22, -22, 4);
    }, "rgba(224, 242, 254, 0.78)", 1.8);
  });

  return {
    shadowRx: 68,
    shadowRy: 14,
    auraY: -78,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const breath = Math.sin(t * 2.2);
      const breath2 = Math.sin(t * 2.2 - 0.8);
      const recoil = Math.min(1, knockback / 16);

      const kx = -strike * 28 + windup * 12 + recoil * 14;
      const ky = -64 + breath * 2.4 - windup * 6 + strike * 5 + death * 46;
      const kRot = -strike * 0.18 + windup * 0.14 + recoil * 0.2 + death * 0.78;

      // 1. Тяжёлые поножи на камнях
      withBone(ctx, kx * 0.4, -54 + death * 26, death * 0.35, 1, 1 - breath * 0.015, () => {
        drawPart(ctx, parts.greaves, hitFlash);
      });

      // 2. Главный корпус Костяного Рыцаря
      withBone(ctx, kx, ky, kRot, 1 + breath * 0.018, 1 - breath * 0.015, () => {
        // Плащ
        withBone(ctx, 2, -36, Math.sin(t * 1.9) * 0.07 + strike * 0.22, 1, 1, () => {
          drawPart(ctx, parts.cape, hitFlash);
        });

        // Кираса с шипастыми наплечниками и сияющим костяным ядром
        drawPart(ctx, parts.cuirass, hitFlash);

        // Левая рука с башенным щитом (тяжёлая защитная стойка)
        withBone(ctx, 32, -12, -0.04 + breath2 * 0.05 - recoil * 0.24 + strike * 0.22, 1, 1, () => {
          drawPart(ctx, parts.shieldArm, hitFlash);
        });

        // Рогатый Большой Шлем + два пылающих морозных глаза в прорези!
        withBone(ctx, 0, -48, -0.03 + breath2 * 0.04 - windup * 0.16 + strike * 0.14 + recoil * 0.26, 1, 1, () => {
          drawPart(ctx, parts.helmet, hitFlash);

          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            const rEye = 3.4 + strike * 1.1;
            drawGlowEye(ctx, -8.5, -11, rEye, "#38bdf8", "#ffffff", ea);
            drawGlowEye(ctx, 8.5, -11, rEye, "#38bdf8", "#ffffff", ea);

            // Тонкие струйки призрачного инея из прорезей шлема (2 короткие волны, 0 shadowBlur)
            ctx.save();
            ctx.globalAlpha = 0.35 * ea;
            ctx.strokeStyle = "#bae6fd"; ctx.lineWidth = 2.0; ctx.lineCap = "round";
            const w = Math.sin(t * 4.5) * 4;
            ctx.beginPath(); ctx.moveTo(-10, -10); ctx.quadraticCurveTo(-20, -16 + w, -28, -24 - w * 0.5); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(10, -10); ctx.quadraticCurveTo(20, -16 - w, 28, -24 + w * 0.5); ctx.stroke();
            ctx.restore();
          }
        });

        // Правая рука с Двуручным Мечом Палача (мощнейший вертикальный размах!)
        const swordRot = 0.08 + breath * 0.05 + windup * 1.18 - strike * 1.72 + recoil * 0.3;
        withBone(ctx, -32, -16, swordRot, 1, 1, () => {
          drawPart(ctx, parts.swordArm, hitFlash);
        });
      });

      // Мощная морозно-белая ударная волна двуручника при атаке
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.15;
        ctx.strokeStyle = "#7dd3fc";
        ctx.lineWidth = 9.0 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(kx - 42, ky - 18, 66, Math.PI * 0.55, Math.PI * 1.48);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.6 * strike;
        ctx.beginPath();
        ctx.arc(kx - 44, ky - 18, 62, Math.PI * 0.62, Math.PI * 1.42);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
