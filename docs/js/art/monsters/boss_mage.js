import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Геометрический ореол из граней d20 за спиной Хранителя Правил!
  parts.diceHalo = bakePart(152, 152, 76, 76, (ctx) => {
    // Десятиугольник икосаэдра с внутренними рёбрами
    const outer = [];
    const inner = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 - Math.PI / 2;
      outer.push([Math.cos(a) * 66, Math.sin(a) * 66]);
      inner.push([Math.cos(a + Math.PI / 6) * 42, Math.sin(a + Math.PI / 6) * 42]);
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 6.5;
    ctx.beginPath();
    outer.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.closePath(); ctx.stroke();

    ctx.strokeStyle = "#c084fc"; ctx.lineWidth = 2.8;
    ctx.beginPath();
    outer.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.closePath(); ctx.stroke();

    ctx.strokeStyle = "rgba(244, 211, 126, 0.72)"; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const [ox, oy] = outer[i];
      const [ix, iy] = inner[i];
      const [ixPrev, iyPrev] = inner[(i + 5) % 6];
      ctx.moveTo(ox, oy); ctx.lineTo(ix, iy);
      ctx.moveTo(ox, oy); ctx.lineTo(ixPrev, iyPrev);
    }
    ctx.stroke();
  });

  // Тяжёлая пурпурно-золотая мантия Судьи Правил
  parts.robes = bakePart(124, 146, 62, 50, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-32, -32); c.quadraticCurveTo(0, -44, 32, -32);
      c.bezierCurveTo(42, 10, 50, 56, 42, 88);
      c.lineTo(20, 76); c.lineTo(0, 92); c.lineTo(-20, 76); c.lineTo(-42, 88);
      c.bezierCurveTo(-50, 56, -42, 10, -32, -32); c.closePath();
    }, gradL(ctx, -46, -40, 46, 90, [
      [0, "#6b21a8"], [0.38, "#3b0764"], [0.78, "#18052c"], [1, "#080212"]
    ]), INK, 3.2);

    // Глубокая тень складок
    inkShape(ctx, (c) => {
      c.moveTo(6, -28); c.bezierCurveTo(28, 12, 38, 52, 38, 84);
      c.lineTo(12, 74); c.quadraticCurveTo(16, 26, 6, -28); c.closePath();
    }, DEEP_SHADOW, null);

    // Золотой нагрудник-табличка с разметкой граней d6
    inkShape(ctx, (c) => {
      c.moveTo(-14, -22); c.lineTo(14, -22); c.lineTo(17, 68); c.lineTo(0, 82); c.lineTo(-17, 68); c.closePath();
    }, gradV(ctx, -22, 82, [[0, "#2e1065"], [1, "#090414"]]), "#f4d37e", 2.0);
    // Золотые точки-грани кубика на столах
    ctx.fillStyle = "#fde047";
    [[-5, -8], [5, -8], [0, 6], [-5, 20], [5, 20], [-5, 36], [5, 36], [0, 44]].forEach(([px, py]) => {
      ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
    });

    // Бронзово-золотые наплечники с резьбой
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 20, -34); c.bezierCurveTo(s * 46, -40, s * 54, -18, s * 46, 2);
        c.quadraticCurveTo(s * 32, 4, s * 22, -12); c.closePath();
      }, gradV(ctx, -40, 2, [[0, "#fde047"], [0.45, "#b45309"], [1, "#3b1506"]]), INK, 2.7);
    }

    drawRimStroke(ctx, (c) => { c.moveTo(-32, -22); c.bezierCurveTo(-42, 16, -46, 52, -40, 82); }, "rgba(233, 213, 255, 0.65)", 1.8);
  });

  // Парящий раскрытый ГИГАНТСКИЙ ТОМ ПРАВИЛ перед Хранителем!
  parts.openBook = bakePart(96, 66, 48, 34, (ctx) => {
    // Кожаная обложка с золотыми уголками
    inkShape(ctx, (c) => {
      c.moveTo(-42, -16); c.quadraticCurveTo(-20, -24, 0, -14);
      c.quadraticCurveTo(20, -24, 42, -16);
      c.lineTo(44, 20); c.quadraticCurveTo(20, 12, 0, 24);
      c.quadraticCurveTo(-20, 12, -44, 20); c.closePath();
    }, "#451a03", INK, 2.7);

    // Раскрытые сияющие пергаментные развороты!
    inkShape(ctx, (c) => {
      c.moveTo(-37, -14); c.quadraticCurveTo(-18, -22, -1, -12);
      c.lineTo(-1, 18); c.quadraticCurveTo(-18, 8, -38, 15); c.closePath();
      c.moveTo(37, -14); c.quadraticCurveTo(18, -22, 1, -12);
      c.lineTo(1, 18); c.quadraticCurveTo(18, 8, 38, 15); c.closePath();
    }, gradV(ctx, -22, 18, [[0, "#fffdf5"], [0.6, "#ede0c4"], [1, "#c4b08b"]]), INK, 1.8);

    // Строчки правил и руны на страницах
    drawInkHatch(ctx, [
      [-32, -8, -8, -5], [-32, -2, -8, 1], [-32, 4, -10, 7],
      [8, -5, 32, -8], [8, 1, 32, -2], [10, 7, 32, 4]
    ], "#6b21a8", 1.4);
  });

  // Правая рука со СКИПЕТРОМ-ВЕСАМИ ПРАВОСУДИЯ!
  parts.scaleArm = bakePart(114, 152, 68, 96, (ctx) => {
    // Рукав и перчатка
    inkShape(ctx, (c) => {
      c.moveTo(10, -4); c.lineTo(-14, 10); c.lineTo(-30, 4); c.lineTo(-28, -10); c.lineTo(-6, -8); c.lineTo(8, -14); c.closePath();
    }, "#3b0764", INK, 2.6);

    // Золотой жезл-посох
    inkShape(ctx, (c) => {
      c.moveTo(-28, 48); c.lineTo(-21, 48); c.lineTo(-24, -76); c.lineTo(-31, -76); c.closePath();
    }, gradL(ctx, -31, 0, -21, 0, [[0, "#fde047"], [0.55, "#b45309"], [1, "#451a03"]]), INK, 2.3);

    // Коромысло весов наверху посоха
    inkShape(ctx, (c) => {
      c.moveTo(-62, -68); c.quadraticCurveTo(-28, -80, 6, -68);
      c.lineTo(4, -60); c.quadraticCurveTo(-28, -70, -60, -60); c.closePath();
    }, gradV(ctx, -80, -60, [[0, "#fef08a"], [1, "#b45309"]]), INK, 2.3);
    inkShape(ctx, (c) => { c.arc(-28, -78, 7.5, 0, Math.PI * 2); }, "#c084fc", INK, 2.0);

    // Золотая перчатка
    inkShape(ctx, (c) => { c.roundRect(-33, -4, 16, 14, 4); }, "#f4d37e", INK, 2.2);
  });

  // Подвесная чаша весов (2 шт., качаются на маятниках!)
  parts.scalePan = bakePart(34, 44, 17, 6, (ctx) => {
    ctx.strokeStyle = "#fde047"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-11, 24);
    ctx.moveTo(0, 0); ctx.lineTo(11, 24);
    ctx.stroke();
    inkShape(ctx, (c) => {
      c.moveTo(-13, 24); c.lineTo(13, 24);
      c.quadraticCurveTo(0, 36, -13, 24); c.closePath();
    }, gradV(ctx, 24, 36, [[0, "#fef08a"], [1, "#92400e"]]), INK, 1.9);
  });

  // Голова Судьи: золотая маска правосудия с повязкой на глазах и митрой-весами!
  parts.judgeHead = bakePart(82, 92, 41, 60, (ctx) => {
    // Острая пурпурная митра с золотым остриём
    inkShape(ctx, (c) => {
      c.moveTo(0, -56); c.bezierCurveTo(-22, -44, -28, -20, -24, 4);
      c.quadraticCurveTo(0, 18, 24, 4); c.bezierCurveTo(28, -20, 22, -44, 0, -56); c.closePath();
    }, gradL(ctx, -26, -54, 26, 16, [[0, "#7e22ce"], [0.5, "#3b0764"], [1, "#120420"]]), INK, 2.9);

    // Золотая безэмоциональная маска-лицо
    inkShape(ctx, (c) => {
      c.moveTo(-17, -20); c.quadraticCurveTo(0, -30, 17, -20);
      c.bezierCurveTo(20, -2, 14, 16, 0, 24);
      c.bezierCurveTo(-14, 16, -20, -2, -17, -20); c.closePath();
    }, gradL(ctx, -18, -28, 18, 24, [[0, "#fef08a"], [0.5, "#d97706"], [1, "#78350f"]]), INK, 2.4);

    // Пурпурная повязка "слепого правосудия" с просвечивающими сквозь ткань глазами!
    inkShape(ctx, (c) => {
      c.moveTo(-20, -14); c.quadraticCurveTo(0, -10, 20, -14);
      c.lineTo(19, -2); c.quadraticCurveTo(0, 2, -19, -2); c.closePath();
    }, "#4c1d95", INK, 2.0);

    drawRimStroke(ctx, (c) => { c.moveTo(-2, -53); c.bezierCurveTo(-18, -40, -24, -20, -22, 2); }, "rgba(253, 224, 71, 0.72)", 1.7);
  });

  return {
    shadowRx: 58,
    shadowRy: 12,
    auraY: -84,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const hover = Math.sin(t * 2.2) * 5.5;
      const sway = Math.sin(t * 1.7);
      const recoil = Math.min(1, knockback / 16);

      const mx = -strike * 24 + windup * 12 + recoil * 14;
      const my = -84 + hover - windup * 6 + death * 48;
      const mRot = sway * 0.035 - strike * 0.16 + windup * 0.12 + recoil * 0.22 + death * 0.68;

      // 1. Главный корпус Хранителя Правил
      withBone(ctx, mx, my, mRot, 1, 1, () => {
        // Вращающийся геометрический ореол d20 за спиной
        withBone(ctx, 0, -40, -t * 0.4 + strike * 0.4, 1, 1, () => {
          drawPart(ctx, parts.diceHalo, hitFlash * 0.55);
        });

        // Мантия
        drawPart(ctx, parts.robes, hitFlash);

        // Правая рука со скипетром-весами и двумя маятниковыми чашами!
        const armRot = 0.05 + Math.sin(t * 2.1) * 0.05 + windup * 1.05 - strike * 1.55 + recoil * 0.3;
        withBone(ctx, -30, -14, armRot, 1, 1, () => {
          drawPart(ctx, parts.scaleArm, hitFlash);
          const panSwing = -armRot * 0.75 + Math.sin(t * 3.0) * 0.18;
          withBone(ctx, -58, -64, panSwing, 1, 1, () => drawPart(ctx, parts.scalePan, hitFlash));
          withBone(ctx, 2, -64, panSwing + 0.08, 1, 1, () => drawPart(ctx, parts.scalePan, hitFlash));
          if (death < 0.7) {
            drawGlowEye(ctx, -28, -78, 4.8 + Math.sin(t * 5.8) * 1.1 + strike * 2.4, "#c084fc", "#ffffff", 0.92 * (1 - death));
          }
        });

        // Голова с золотой маской и просвечивающим взглядом сквозь повязку!
        withBone(ctx, 0, -38, sway * 0.04 - windup * 0.14 + strike * 0.12 + recoil * 0.24, 1, 1, () => {
          drawPart(ctx, parts.judgeHead, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            drawGlowEye(ctx, -7, -7, 3.0 + strike * 0.9, "#e879f9", "#ffffff", ea);
            drawGlowEye(ctx, 7, -7, 3.0 + strike * 0.9, "#e879f9", "#ffffff", ea);
          }
        });

        // Парящий раскрытый ТОМ ПРАВИЛ прямо перед Судьёй!
        const bookY = 6 + Math.sin(t * 3.2 - 0.6) * 4.5 - windup * 10;
        const bookRot = Math.sin(t * 2.0) * 0.07 - strike * 0.18;
        withBone(ctx, 24 - strike * 12, bookY, bookRot, 1, 1, () => {
          drawPart(ctx, parts.openBook, hitFlash);
          if (death < 0.7) {
            drawGlowEye(ctx, 0, -6, 5.2 + Math.sin(t * 6.0) * 1.2 + (windup + strike) * 3.2, "#c084fc", "#fef08a", 0.85 * (1 - death));
          }
        });
      });

      // Судебный пурпурно-золотой росчерк весов и закона
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.18;
        ctx.strokeStyle = "#c084fc";
        ctx.lineWidth = 8.4 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(mx - 46, my - 12, 64, Math.PI * 0.56, Math.PI * 1.46);
        ctx.stroke();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3.4 * strike;
        ctx.beginPath();
        ctx.arc(mx - 52, my - 12, 56, Math.PI * 0.62, Math.PI * 1.40);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
