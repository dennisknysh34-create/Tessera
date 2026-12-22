import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Задняя широкая мантия со шлейфом лохмотьев
  parts.backMantle = bakePart(114, 134, 57, 22, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-26, -8);
      c.bezierCurveTo(-46, 28, -54, 72, -46, 102);
      c.lineTo(-26, 86); c.lineTo(-10, 108); c.lineTo(8, 90); c.lineTo(28, 106); c.lineTo(48, 86);
      c.bezierCurveTo(50, 52, 42, 18, 26, -8);
      c.closePath();
    }, gradV(ctx, -8, 108, [[0, "#3b1d66"], [0.5, "#1b0d33"], [1, "#080412"]]), INK, 2.9);
    drawInkHatch(ctx, [
      [-32, 18, -36, 76], [-14, 24, -18, 84], [12, 24, 16, 82], [30, 18, 36, 74]
    ], "rgba(6, 3, 12, 0.78)", 1.45);
  });

  // Основная обсидианово-фиолетовая ряса с серебряным рунным столом, поясом и черепами
  parts.robes = bakePart(96, 132, 48, 42, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-26, -24);
      c.quadraticCurveTo(0, -34, 26, -24);
      c.bezierCurveTo(32, 12, 42, 54, 34, 84);
      c.lineTo(14, 74); c.lineTo(0, 86); c.lineTo(-14, 74); c.lineTo(-34, 84);
      c.bezierCurveTo(-42, 54, -32, 12, -26, -24);
      c.closePath();
    }, gradL(ctx, -38, -28, 38, 86, [
      [0, "#5b21b6"], [0.38, "#2e1065"], [0.78, "#14082b"], [1, "#07030f"]
    ]), INK, 3.0);

    // Глубокая тень складок
    inkShape(ctx, (c) => {
      c.moveTo(4, -22); c.bezierCurveTo(24, 10, 32, 46, 32, 80);
      c.lineTo(8, 72); c.quadraticCurveTo(10, 26, 4, -22); c.closePath();
    }, DEEP_SHADOW, null);

    // Длинный центральный рунический епитрахиль-лента (серебро + фиолетовые глифы)
    inkShape(ctx, (c) => {
      c.moveTo(-9, -20); c.lineTo(9, -20); c.lineTo(12, 68); c.lineTo(0, 78); c.lineTo(-12, 68); c.closePath();
    }, gradV(ctx, -20, 78, [[0, "#1e1b4b"], [1, "#09071a"]]), "#c4b5fd", 1.8);
    // Глифы на ленте
    ctx.strokeStyle = "#e9d5ff"; ctx.lineWidth = 1.6;
    [-6, 12, 30, 48].forEach((gy) => {
      ctx.beginPath();
      ctx.moveTo(0, gy - 5); ctx.lineTo(5, gy); ctx.lineTo(0, gy + 5); ctx.lineTo(-5, gy); ctx.closePath();
      ctx.stroke();
    });

    // Пояс с привязанным мини-черепом и свитком
    inkShape(ctx, (c) => { c.roundRect(-24, 10, 48, 8, 2); }, "#382520", INK, 2.0);
    // Малый череп-амулет на поясе
    inkShape(ctx, (c) => { c.ellipse(-16, 22, 8.5, 9, -0.1, 0, Math.PI * 2); }, "#dfd4b8", INK, 2.0);
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-19, 21, 1.8, 0, Math.PI * 2); ctx.arc(-13, 21, 1.8, 0, Math.PI * 2); ctx.fill();

    // Костяной воротник-оплечье из острых рёбер!
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 14, -26);
        c.quadraticCurveTo(s * 34, -36, s * 42, -20);
        c.lineTo(s * 32, -16); c.lineTo(s * 38, -8);
        c.quadraticCurveTo(s * 24, -6, s * 12, -14); c.closePath();
      }, gradV(ctx, -36, -6, [[0, "#eee4cb"], [1, "#7c7058"]]), INK, 2.2);
    }

    drawRimStroke(ctx, (c) => {
      c.moveTo(-26, -20); c.bezierCurveTo(-34, 16, -38, 52, -33, 80);
    }, "rgba(196, 181, 253, 0.50)", 1.7);
  });

  // Левая рука с костяным посохом и рогатым черепом-фонарём!
  parts.staffArm = bakePart(90, 152, 26, 86, (ctx) => {
    // Рукав и костлявая кисть
    inkShape(ctx, (c) => {
      c.moveTo(-12, -8); c.quadraticCurveTo(10, -10, 22, 0);
      c.lineTo(18, 16); c.quadraticCurveTo(0, 14, -14, 6); c.closePath();
    }, "#2e1065", INK, 2.5);

    // Искривлённый костяной посох (позвоночник!)
    inkShape(ctx, (c) => {
      c.moveTo(20, 62); c.quadraticCurveTo(12, 20, 22, -24);
      c.quadraticCurveTo(30, -48, 24, -62);
      c.lineTo(31, -60); c.quadraticCurveTo(38, -44, 29, -22);
      c.quadraticCurveTo(20, 20, 27, 62); c.closePath();
    }, gradL(ctx, 12, 0, 36, 0, [[0, "#e5dac0"], [0.55, "#9c8e72"], [1, "#453d2e"]]), INK, 2.4);

    // Рога-крюки навершия вокруг парящей души
    inkShape(ctx, (c) => {
      c.moveTo(24, -56); c.bezierCurveTo(4, -66, 2, -84, 16, -86);
      c.bezierCurveTo(12, -76, 16, -66, 28, -62); c.closePath();
      c.moveTo(30, -56); c.bezierCurveTo(50, -66, 54, -84, 38, -86);
      c.bezierCurveTo(42, -76, 38, -66, 28, -62); c.closePath();
    }, "#dfd4b8", INK, 2.2);

    // Крошечный череп в основании фонаря
    inkShape(ctx, (c) => { c.ellipse(27, -56, 10, 9, 0.08, 0, Math.PI * 2); }, "#eee4cc", INK, 2.1);
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(23.5, -56, 2.2, 0, Math.PI * 2); ctx.arc(30.5, -56, 2.2, 0, Math.PI * 2); ctx.fill();

    // Костлявые пальцы поверх древка
    inkShape(ctx, (c) => { c.ellipse(22, 4, 8, 6.5, 0.1, 0, Math.PI * 2); }, "#d6c8aa", INK, 2.1);
  });

  // Правая колдующая рука в бинтах и длинных ногтях
  parts.castArm = bakePart(82, 72, 62, 34, (ctx) => {
    // Широкий свисающий рукав мантии
    inkShape(ctx, (c) => {
      c.moveTo(10, -10); c.quadraticCurveTo(-12, -16, -30, -8);
      c.lineTo(-28, 12); c.lineTo(-14, 24); c.lineTo(-4, 14); c.lineTo(10, 18); c.closePath();
    }, gradV(ctx, -16, 24, [[0, "#4c1d95"], [1, "#120624"]]), INK, 2.6);

    // Иссохшая колдовская кисть с растопыренными когтистыми пальцами
    inkShape(ctx, (c) => {
      c.moveTo(-28, -6); c.lineTo(-48, -14); c.lineTo(-42, -4);
      c.lineTo(-56, -2); c.lineTo(-44, 4);
      c.lineTo(-52, 12); c.lineTo(-36, 8);
      c.lineTo(-26, 8); c.closePath();
    }, "#cfc2a6", INK, 2.0);
    drawInkHatch(ctx, [[-26, -4, -22, 6], [-20, -4, -16, 6]], "rgba(8,5,11,0.7)", 1.3);
  });

  // Глубокий остроконечный капюшон с чёрным провалом лица и костяной полумаской!
  parts.hoodHead = bakePart(76, 86, 38, 58, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(0, -54);
      c.bezierCurveTo(-18, -42, -32, -20, -28, 6);
      c.quadraticCurveTo(0, 22, 28, 6);
      c.bezierCurveTo(32, -20, 18, -42, 0, -54);
      c.closePath();
    }, gradL(ctx, -30, -52, 30, 18, [[0, "#6d28d9"], [0.45, "#2e1065"], [1, "#0d041c"]]), INK, 3.0);

    // Кромешная чернота под капюшоном
    inkShape(ctx, (c) => {
      c.moveTo(0, -34); c.bezierCurveTo(-18, -24, -22, -2, -16, 12);
      c.quadraticCurveTo(0, 20, 16, 12); c.bezierCurveTo(22, -2, 18, -24, 0, -34); c.closePath();
    }, "#040208", INK, 2.2);

    // Костяная нижняя маска-челюсть, поблёскивающая из темноты капюшона
    inkShape(ctx, (c) => {
      c.moveTo(-14, 0); c.quadraticCurveTo(0, -6, 14, 0);
      c.lineTo(11, 13); c.quadraticCurveTo(0, 19, -11, 13); c.closePath();
    }, gradV(ctx, -6, 18, [[0, "#e5dac0"], [1, "#6b604c"]]), INK, 2.0);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    [-6, -2, 2, 6].forEach((tx) => { ctx.beginPath(); ctx.moveTo(tx, 2); ctx.lineTo(tx, 10); ctx.stroke(); });

    // Серебряная кайма по краю капюшона
    drawRimStroke(ctx, (c) => {
      c.moveTo(-2, -51); c.bezierCurveTo(-18, -38, -28, -18, -26, 4);
    }, "rgba(216, 180, 254, 0.65)", 1.7);
  });

  return {
    shadowRx: 50,
    shadowRy: 11,
    auraY: -78,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const hover = Math.sin(t * 2.4) * 5.5;
      const sway = Math.sin(t * 1.9);
      const recoil = Math.min(1, knockback / 16);

      const nx = -strike * 20 + windup * 10 + recoil * 14;
      const ny = -78 + hover - windup * 6 + death * 42;
      const nRot = sway * 0.04 - strike * 0.14 + windup * 0.12 + recoil * 0.22 + death * 0.65;

      // 0. Пульсирующий некромантский круг под парящими ногами на камнях
      if (death < 0.7) {
        ctx.save();
        ctx.globalAlpha = (0.45 + Math.sin(t * 3.5) * 0.18) * (1 - death);
        ctx.strokeStyle = "#a855f7"; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.ellipse(nx * 0.4, 0, 44, 10, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // 1. Задние вращающиеся осколки костей / души на орбите (позади тела)
      for (let i = 0; i < 3; i++) {
        const ang = t * 1.6 + (i * Math.PI * 2) / 3;
        if (Math.sin(ang) < 0) {
          const ox = nx + Math.cos(ang) * 56;
          const oy = ny + Math.sin(ang) * 16 - 10;
          drawGlowEye(ctx, ox, oy, 2.8, "#c084fc", "#ffffff", 0.72 * (1 - death));
        }
      }

      // 2. Корпус парящего Некроманта
      withBone(ctx, nx, ny, nRot, 1, 1, () => {
        // Шлейф мантии
        withBone(ctx, 0, -24, sway * 0.08 + strike * 0.16, 1, 1, () => {
          drawPart(ctx, parts.backMantle, hitFlash);
        });

        // Основная ряса
        drawPart(ctx, parts.robes, hitFlash);

        // Левая рука с костяным посохом + живой сгусток душ в рогах навершия!
        const staffRot = 0.04 + Math.sin(t * 2.2) * 0.05 - windup * 0.22 + strike * 0.28;
        withBone(ctx, 22, -16, staffRot, 1, 1, () => {
          drawPart(ctx, parts.staffArm, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            const pulse = 5.2 + Math.sin(t * 6.4) * 1.1 + windup * 2.8 + strike * 2.5;
            drawGlowEye(ctx, 27, -75, pulse, "#a855f7", "#e0f2fe", ea);
          }
        });

        // Голова в глубоком капюшоне + горящие фиолетовые глаза в пустоте
        withBone(ctx, 0, -26, sway * 0.04 - windup * 0.14 + strike * 0.12 + recoil * 0.25, 1, 1, () => {
          drawPart(ctx, parts.hoodHead, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            const ec = strike > 0.15 ? "#38bdf8" : "#d946ef";
            drawGlowEye(ctx, -6.5, -12, 2.8 + strike * 0.9, ec, "#ffffff", ea);
            drawGlowEye(ctx, 6.5, -12, 2.8 + strike * 0.9, ec, "#ffffff", ea);
          }
        });

        // Правая колдующая рука (вздымается при касте, выпускает дугу проклятия!)
        const castRot = -0.06 + Math.cos(t * 2.6) * 0.07 + windup * 0.95 - strike * 1.05 + recoil * 0.3;
        withBone(ctx, -20, -14, castRot, 1, 1, () => {
          drawPart(ctx, parts.castArm, hitFlash);
          if ((windup > 0.1 || strike > 0.1) && death < 0.6) {
            drawGlowEye(ctx, -48, 0, 5.5 + (windup + strike) * 4.5, "#38bdf8", "#f5d0fe", 0.95);
          }
        });
      });

      // 3. Передние орбитальные огоньки душ (перед телом — эффект 3D-орбиты!)
      for (let i = 0; i < 3; i++) {
        const ang = t * 1.6 + (i * Math.PI * 2) / 3;
        if (Math.sin(ang) >= 0) {
          const ox = nx + Math.cos(ang) * 56;
          const oy = ny + Math.sin(ang) * 16 - 10;
          drawGlowEye(ctx, ox, oy, 3.3, "#38bdf8", "#f5d0fe", 0.85 * (1 - death));
        }
      }

      // Магический проклятый росчерк при атаке
      if (strike > 0.2) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.2) * 1.15;
        ctx.strokeStyle = "#e879f9";
        ctx.lineWidth = 6.5 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(nx - 42, ny - 4, 52, Math.PI * 0.62, Math.PI * 1.38);
        ctx.stroke();
        ctx.strokeStyle = "#7dd3fc";
        ctx.lineWidth = 2.8 * strike;
        ctx.beginPath();
        ctx.arc(nx - 48, ny - 4, 42, Math.PI * 0.70, Math.PI * 1.30);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
