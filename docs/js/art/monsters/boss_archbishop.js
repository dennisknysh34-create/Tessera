import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // ВЕЛИЧЕСТВЕННЫЙ ГОТИЧЕСКИЙ ВИТРАЖ-НИМБ ЗА СПИНОЙ (медленно вращается как колесо собора!)
  parts.haloWheel = bakePart(176, 176, 88, 88, (ctx) => {
    // Внешнее кольцо-арка из почерневшего серебра и льда
    inkShape(ctx, (c) => { c.arc(0, 0, 68, 0, Math.PI * 2); }, null, INK, 7.5);
    ctx.strokeStyle = "#818cf8"; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.stroke();

    ctx.strokeStyle = "rgba(186, 230, 253, 0.72)"; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();

    // 8 готических лучей-шпилей витражной розы!
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const isMajor = i % 2 === 0;
      const tipR = isMajor ? 85 : 78;
      inkShape(ctx, (c) => {
        c.moveTo(Math.cos(a - 0.14) * 50, Math.sin(a - 0.14) * 50);
        c.lineTo(Math.cos(a) * tipR, Math.sin(a) * tipR);
        c.lineTo(Math.cos(a + 0.14) * 50, Math.sin(a + 0.14) * 50);
        c.closePath();
      }, gradR(ctx, 0, 0, 48, 0, 0, tipR, [
        [0, "#312e81"], [0.55, isMajor ? "#c7d2fe" : "#7dd3fc"], [1, "#ffffff"]
      ]), INK, 2.0);
    }
  });

  // Левая и правая призрачные соборные ленты-крылья (развеваются как хоругви!)
  parts.wingStoleL = bakePart(110, 124, 102, 26, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(0, 0);
      c.bezierCurveTo(-36, -24, -76, -12, -96, 28);
      c.bezierCurveTo(-78, 48, -68, 72, -74, 92);
      c.lineTo(-50, 74); c.lineTo(-34, 90);
      c.bezierCurveTo(-24, 52, -16, 24, 0, 12); c.closePath();
    }, gradL(ctx, -96, 0, 0, 90, [[0, "#67e8f9"], [0.4, "#4f46e5"], [0.85, "#1e1b4b"], [1, "#09071a"]]), INK, 2.6);
    drawInkHatch(ctx, [[-68, 22, -56, 64], [-44, 16, -36, 62], [-24, 14, -20, 44]], "rgba(6,4,14,0.68)", 1.35);
    drawRimStroke(ctx, (c) => { c.moveTo(-4, -2); c.bezierCurveTo(-36, -22, -74, -10, -92, 26); }, "rgba(224, 242, 254, 0.72)", 1.7);
  });

  parts.wingStoleR = bakePart(110, 124, 8, 26, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(0, 0);
      c.bezierCurveTo(36, -24, 76, -12, 96, 28);
      c.bezierCurveTo(78, 48, 68, 72, 74, 92);
      c.lineTo(50, 74); c.lineTo(34, 90);
      c.bezierCurveTo(24, 52, 16, 24, 0, 12); c.closePath();
    }, gradL(ctx, 96, 0, 0, 90, [[0, "#38bdf8"], [0.4, "#3730a3"], [0.85, "#171438"], [1, "#070512"]]), INK, 2.6);
    drawInkHatch(ctx, [[68, 22, 56, 64], [44, 16, 36, 62], [24, 14, 20, 44]], "rgba(6,4,14,0.68)", 1.35);
  });

  // Царственное обледенелое соборное облачение Архиепископа с золотым шитьём и рёберным омофором!
  parts.vestments = bakePart(132, 154, 66, 54, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-34, -34); c.quadraticCurveTo(0, -48, 34, -34);
      c.bezierCurveTo(46, 10, 56, 60, 46, 94);
      c.lineTo(24, 80); c.lineTo(8, 98); c.lineTo(-8, 82); c.lineTo(-26, 98); c.lineTo(-46, 86);
      c.bezierCurveTo(-56, 56, -46, 10, -34, -34); c.closePath();
    }, gradL(ctx, -48, -42, 48, 96, [
      [0, "#4f46e5"], [0.35, "#2e1065"], [0.75, "#130c2e"], [1, "#05040f"]
    ]), INK, 3.3);

    // Глубокая тень складок
    inkShape(ctx, (c) => {
      c.moveTo(6, -30); c.bezierCurveTo(32, 12, 44, 54, 44, 90);
      c.lineTo(14, 80); c.quadraticCurveTo(18, 28, 6, -30); c.closePath();
    }, DEEP_SHADOW, null);

    // Монументальный наплечный омофор-накидка из серебра и льда
    inkShape(ctx, (c) => {
      c.moveTo(-54, -22); c.quadraticCurveTo(0, -48, 54, -22);
      c.lineTo(44, 4); c.lineTo(22, -6); c.lineTo(0, 12); c.lineTo(-22, -6); c.lineTo(-44, 4); c.closePath();
    }, gradV(ctx, -46, 12, [[0, "#e0e7ff"], [0.45, "#6366f1"], [1, "#1e1b4b"]]), INK, 2.7);

    // Центральный расшитый паллиум с тремя соборными ледяными печатями
    inkShape(ctx, (c) => {
      c.moveTo(-12, -24); c.lineTo(12, -24); c.lineTo(15, 76); c.lineTo(0, 90); c.lineTo(-15, 76); c.closePath();
    }, gradV(ctx, -24, 90, [[0, "#1e1b4b"], [1, "#09071a"]]), "#c7d2fe", 2.0);
    // Глифы-печати на паллиуме
    ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 2.0;
    [-6, 18, 42].forEach((gy) => {
      ctx.beginPath();
      ctx.moveTo(0, gy - 7); ctx.lineTo(7, gy); ctx.lineTo(0, gy + 7); ctx.lineTo(-7, gy); ctx.closePath();
      ctx.stroke();
    });

    // Острые ледяные кристаллы, вырастающие из плеч архиепископа
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 34, -30); c.lineTo(s * 58, -54); c.lineTo(s * 50, -22); c.closePath();
      }, gradV(ctx, -54, -22, [[0, "#ffffff"], [0.55, "#67e8f9"], [1, "#3730a3"]]), INK, 2.2);
    }

    drawRimStroke(ctx, (c) => { c.moveTo(-34, -24); c.bezierCurveTo(-46, 18, -50, 56, -44, 84); }, "rgba(199, 210, 254, 0.7)", 1.9);
  });

  // Левая благословляющая / запечатывающая латная рука (над ней крутится Ледяная Печать!)
  parts.sealArm = bakePart(76, 86, 20, 44, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-10, -8); c.quadraticCurveTo(12, -12, 26, -2);
      c.lineTo(22, 16); c.quadraticCurveTo(4, 16, -12, 8); c.closePath();
    }, "#2e1065", INK, 2.6);
    // Удлинённая серебряная латная кисть с вытянутыми вверх пальцами
    inkShape(ctx, (c) => {
      c.moveTo(18, 8); c.lineTo(36, 4); c.lineTo(44, -14); c.lineTo(36, -12);
      c.lineTo(36, -24); c.lineTo(28, -10); c.lineTo(24, -20); c.lineTo(18, -4); c.closePath();
    }, gradV(ctx, -24, 8, [[0, "#f1f5f9"], [1, "#475569"]]), INK, 2.1);
  });

  // Правая рука с ГИГАНТСКИМ СОБОРНЫМ ПОСОХОМ-КРОЗЬЕРА ИЗ ВЕЧНОГО ЛЬДА!
  parts.crozierArm = bakePart(116, 184, 72, 114, (ctx) => {
    // Рукав и рукавица
    inkShape(ctx, (c) => {
      c.moveTo(12, -4); c.lineTo(-14, 10); c.lineTo(-32, 4); c.lineTo(-30, -12); c.lineTo(-8, -8); c.lineTo(10, -14); c.closePath();
    }, gradV(ctx, -14, 10, [[0, "#4f46e5"], [1, "#130c2e"]]), INK, 2.7);

    // Длинное серебряное древко посоха
    inkShape(ctx, (c) => {
      c.moveTo(-29, 64); c.lineTo(-21, 64); c.lineTo(-24, -64); c.lineTo(-32, -64); c.closePath();
    }, gradL(ctx, -32, 0, -21, 0, [[0, "#e0e7ff"], [0.5, "#64748b"], [1, "#1e293b"]]), INK, 2.4);

    // ВЕЛИЧЕСТВЕННОЕ ГОТИЧЕСКОЕ НАВЕРШИЕ-ПОЛУМЕСЯЦ С ОСТРЫМ ЛЕДЯНЫМ КЛИНКОМ!
    inkShape(ctx, (c) => {
      c.moveTo(-28, -110); // шпиль
      c.lineTo(-16, -80);
      c.bezierCurveTo(6, -78, 12, -52, -16, -48);
      c.lineTo(-28, -42);
      c.lineTo(-40, -48);
      c.bezierCurveTo(-68, -52, -62, -78, -40, -80);
      c.closePath();
    }, gradL(ctx, -64, -108, 10, -44, [
      [0, "#ffffff"], [0.35, "#7dd3fc"], [0.7, "#6366f1"], [1, "#1e1b4b"]
    ]), INK, 2.8);

    // Внутренний вырез-роза внутри навершия
    inkShape(ctx, (c) => { c.arc(-28, -66, 12, 0, Math.PI * 2); }, "#060412", "#c7d2fe", 1.8);

    // Серебряная латная кисть поверх древка
    inkShape(ctx, (c) => { c.roundRect(-34, -4, 17, 15, 4); }, "#e2e8f0", INK, 2.3);
  });

  // ВЫСОКАЯ РАСКОЛОТАЯ МИТРА АРХИЕПИСКОПА ПУСТОТЫ (внутри — звёздная бездна и глаза!)
  parts.miterHead = bakePart(96, 118, 48, 86, (ctx) => {
    // Высокая двурогая соборная митра, расколотая пополам разломом Пустоты!
    // Левая половина митры
    inkShape(ctx, (c) => {
      c.moveTo(-24, -18); c.bezierCurveTo(-30, -44, -22, -68, -8, -82);
      c.lineTo(-2, -46); c.lineTo(-8, -22); c.closePath();
    }, gradL(ctx, -30, -82, -2, -18, [[0, "#e0e7ff"], [0.45, "#6366f1"], [1, "#1e1b4b"]]), INK, 2.7);
    // Правая половина митры
    inkShape(ctx, (c) => {
      c.moveTo(24, -18); c.bezierCurveTo(30, -44, 22, -68, 8, -82);
      c.lineTo(2, -46); c.lineTo(8, -22); c.closePath();
    }, gradL(ctx, 2, -82, 30, -18, [[0, "#1e1b4b"], [0.55, "#4f46e5"], [1, "#a5b4fc"]]), INK, 2.7);

    // Золотисто-ледяной венец в основании митры
    inkShape(ctx, (c) => {
      c.moveTo(-28, -14); c.quadraticCurveTo(0, -24, 28, -14);
      c.lineTo(24, -2); c.quadraticCurveTo(0, -10, -24, -2); c.closePath();
    }, gradV(ctx, -24, -2, [[0, "#ffffff"], [0.5, "#93c5fd"], [1, "#312e81"]]), INK, 2.4);

    // Пустая безликая впадина лица-бездны с нижней серебряной полумаской!
    inkShape(ctx, (c) => {
      c.moveTo(-21, -8); c.lineTo(21, -8); c.lineTo(16, 18); c.lineTo(0, 28); c.lineTo(-16, 18); c.closePath();
    }, "#04020a", INK, 2.6);

    // Острая серебряная нижняя челюсть-маска
    inkShape(ctx, (c) => {
      c.moveTo(-16, 8); c.quadraticCurveTo(0, 2, 16, 8);
      c.lineTo(13, 20); c.lineTo(0, 28); c.lineTo(-13, 20); c.closePath();
    }, gradV(ctx, 2, 28, [[0, "#e2e8f0"], [1, "#334155"]]), INK, 2.0);

    drawRimStroke(ctx, (c) => { c.moveTo(-24, -20); c.bezierCurveTo(-28, -44, -20, -66, -8, -79); }, "rgba(255, 255, 255, 0.85)", 1.7);
  });

  return {
    shadowRx: 72,
    shadowRy: 14,
    auraY: -88,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const hover = Math.sin(t * 2.1) * 6.0;
      const sway = Math.sin(t * 1.6);
      const recoil = Math.min(1, knockback / 16);

      const bx = -strike * 26 + windup * 12 + recoil * 15;
      const by = -86 + hover - windup * 8 + strike * 4 + death * 52;
      const bRot = sway * 0.035 - strike * 0.16 + windup * 0.12 + recoil * 0.2 + death * 0.7;

      // 0. Двойная Ледяная Печать на каменном полу под парящим Архиепископом
      if (death < 0.7) {
        ctx.save();
        ctx.globalAlpha = (0.5 + Math.sin(t * 3.0) * 0.16) * (1 - death);
        ctx.strokeStyle = "#818cf8"; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(bx * 0.35, 0, 58, 12, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#67e8f9"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(bx * 0.35, 0, 38, 7.5, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // 1. Главный корпус Архиепископа Пустоты
      withBone(ctx, bx, by, bRot, 1, 1, () => {
        // ВЕЛИЧЕСТВЕННОЕ ВРАЩАЮЩЕЕСЯ ВИТРАЖНОЕ КОЛЕСО-НИМБ ЗА СПИНОЙ!
        withBone(ctx, 0, -44, t * 0.32 + strike * 0.35, 1, 1, () => {
          drawPart(ctx, parts.haloWheel, hitFlash * 0.6);
        });

        // Две развевающиеся призрачные соборные ленты-крылья!
        const wFlap = Math.sin(t * 2.8) * 0.16;
        withBone(ctx, -28, -26, 0.1 + wFlap + windup * 0.28 - strike * 0.32, 1, 1, () => drawPart(ctx, parts.wingStoleL, hitFlash));
        withBone(ctx, 28, -26, -0.1 - wFlap - windup * 0.28 + strike * 0.32, 1, 1, () => drawPart(ctx, parts.wingStoleR, hitFlash));

        // Царственные соборные ризы
        drawPart(ctx, parts.vestments, hitFlash);

        // Левая рука + ПАРЯЩАЯ ВРАЩАЮЩАЯСЯ ЛЕДЯНАЯ ПЕЧАТЬ БРОНИ (визуальный маркер способности босса!)
        const sealArmRot = -0.05 + Math.sin(t * 2.2) * 0.06 - windup * 0.25 + strike * 0.32;
        withBone(ctx, 30, -16, sealArmRot, 1, 1, () => {
          drawPart(ctx, parts.sealArm, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            const sx = 34, sy = -38 + Math.sin(t * 3.8) * 3.5;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(t * 1.4 + strike * 1.2);
            ctx.globalAlpha = 0.9 * ea;
            ctx.strokeStyle = "#67e8f9"; ctx.lineWidth = 2.4;
            ctx.strokeRect(-11, -11, 22, 22);
            ctx.rotate(Math.PI / 4);
            ctx.strokeStyle = "#c7d2fe"; ctx.lineWidth = 1.8;
            ctx.strokeRect(-11, -11, 22, 22);
            ctx.restore();
            drawGlowEye(ctx, sx, sy, 5.2 + Math.sin(t * 6.0) * 1.2 + windup * 3.0, "#67e8f9", "#ffffff", ea);
          }
        });

        // Высокая расколотая митра + сияющий разлом Пустоты + 3 пронизывающих глаза!
        withBone(ctx, 0, -40, sway * 0.04 - windup * 0.14 + strike * 0.12 + recoil * 0.24, 1, 1, () => {
          drawPart(ctx, parts.miterHead, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            // Светящаяся щель разлома между половинками митры
            drawGlowEye(ctx, 0, -46, 5.5 + Math.sin(t * 5.0) * 1.3 + strike * 2.0, "#818cf8", "#ffffff", ea * 0.92);
            // Два ледяных глаза в бездне лица
            drawGlowEye(ctx, -8, -1, 3.3 + strike * 0.9, "#67e8f9", "#ffffff", ea);
            drawGlowEye(ctx, 8, -1, 3.3 + strike * 0.9, "#67e8f9", "#ffffff", ea);
          }
        });

        // Правая рука с Соборным Посохом-Крозьером (властный удар посохом!)
        const staffRot = 0.06 + Math.sin(t * 2.1) * 0.05 + windup * 1.12 - strike * 1.66 + recoil * 0.28;
        withBone(ctx, -32, -16, staffRot, 1, 1, () => {
          drawPart(ctx, parts.crozierArm, hitFlash);
          if (death < 0.7) {
            drawGlowEye(ctx, -28, -66, 5.6 + Math.sin(t * 6.4) * 1.2 + strike * 3.0, "#818cf8", "#e0f2fe", 0.95 * (1 - death));
          }
        });
      });

      // Мощная пустотно-ледяная волна кары при атаке
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.18;
        ctx.strokeStyle = "#818cf8";
        ctx.lineWidth = 9.2 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(bx - 48, by - 14, 70, Math.PI * 0.54, Math.PI * 1.48);
        ctx.stroke();
        ctx.strokeStyle = "#67e8f9";
        ctx.lineWidth = 4.2 * strike;
        ctx.beginPath();
        ctx.arc(bx - 54, by - 14, 62, Math.PI * 0.60, Math.PI * 1.42);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
