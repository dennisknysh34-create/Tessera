import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Рваный капюшон/плащ на спине с мешком награбленного
  parts.cloakBack = bakePart(96, 108, 48, 22, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-24, -6);
      c.bezierCurveTo(-36, 22, -44, 54, -36, 78);
      c.lineTo(-18, 66); c.lineTo(-4, 80); c.lineTo(14, 68); c.lineTo(36, 78);
      c.bezierCurveTo(40, 48, 34, 16, 22, -6);
      c.closePath();
    }, gradV(ctx, -6, 80, [[0, "#4a3326"], [0.55, "#281b15"], [1, "#120c0a"]]), INK, 2.8);
    drawInkHatch(ctx, [
      [-24, 16, -28, 56], [-10, 22, -12, 62], [10, 20, 14, 60], [24, 18, 28, 54]
    ], "rgba(8,5,11,0.7)", 1.35);
    // Узел мешка с бутылками за спиной
    inkShape(ctx, (c) => {
      c.ellipse(26, 24, 18, 22, 0.25, 0, Math.PI * 2);
    }, gradV(ctx, 2, 46, [[0, "#75593c"], [1, "#332316"]]), INK, 2.5);
    drawInkHatch(ctx, [[18, 18, 34, 24], [16, 28, 32, 34]], "rgba(8,5,11,0.65)", 1.2);
  });

  // Короткие кривые ноги в обмотках
  parts.legs = bakePart(82, 54, 41, 14, (ctx) => {
    // Левая нога
    inkShape(ctx, (c) => {
      c.moveTo(-24, -6); c.lineTo(-6, -6); c.lineTo(-10, 28);
      c.quadraticCurveTo(-24, 34, -34, 30); c.quadraticCurveTo(-32, 22, -24, 18); c.closePath();
    }, gradV(ctx, -6, 32, [[0, "#4d6b26"], [0.5, "#3b2c20"], [1, "#1c130e"]]), INK, 2.5);
    // Правая нога
    inkShape(ctx, (c) => {
      c.moveTo(6, -6); c.lineTo(24, -6); c.lineTo(28, 26);
      c.quadraticCurveTo(22, 34, 6, 32); c.lineTo(8, 18); c.closePath();
    }, gradV(ctx, -6, 32, [[0, "#4d6b26"], [0.5, "#3b2c20"], [1, "#1c130e"]]), INK, 2.5);
    // Обмотки крест-накрест
    drawInkHatch(ctx, [
      [-23, 8, -9, 14], [-24, 16, -10, 21],
      [9, 8, 25, 14], [9, 16, 26, 21]
    ], "#8c7254", 2.0);
  });

  // Сгорбленный торс в потёртой кожаной жилетке и ремнях
  parts.torso = bakePart(86, 86, 43, 52, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-28, -28);
      c.bezierCurveTo(-10, -40, 14, -40, 30, -24);
      c.bezierCurveTo(36, -6, 30, 18, 22, 28);
      c.lineTo(-24, 28);
      c.bezierCurveTo(-34, 14, -36, -8, -28, -28);
      c.closePath();
    }, gradL(ctx, -32, -36, 32, 28, [[0, "#664935"], [0.55, "#3b281c"], [1, "#180f0b"]]), INK, 3.0);

    // Глубокая тень под грудью и диагональный кожаный ремень с пряжкой
    inkShape(ctx, (c) => {
      c.moveTo(-28, 4); c.quadraticCurveTo(0, 14, 26, 2);
      c.lineTo(22, 28); c.lineTo(-24, 28); c.closePath();
    }, DEEP_SHADOW, null);

    inkShape(ctx, (c) => {
      c.moveTo(-26, -24); c.lineTo(-16, -28); c.lineTo(26, 14); c.lineTo(18, 22); c.closePath();
    }, "#734625", INK, 2.1);
    inkShape(ctx, (c) => {
      c.roundRect(-6, -7, 13, 12, 2);
    }, "#e2b258", INK, 1.8);

    // Воротник-тряпьё
    inkShape(ctx, (c) => {
      c.moveTo(-26, -26); c.quadraticCurveTo(0, -14, 28, -24);
      c.lineTo(20, -36); c.lineTo(-20, -36); c.closePath();
    }, "#2c221e", INK, 2.4);

    drawInkHatch(ctx, [[-20, -12, -8, -6], [-18, -2, -6, 4], [10, -16, 22, -10]], "rgba(8,5,11,0.7)", 1.3);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-28, -24); c.quadraticCurveTo(-32, -4, -26, 16);
    }, "rgba(255, 210, 145, 0.36)", 1.5);
  });

  // Левая рука со щитом из крышки винной бочки!
  parts.shieldArm = bakePart(66, 78, 22, 34, (ctx) => {
    inkShape(ctx, (c) => {
      c.ellipse(12, 6, 22, 30, 0.14, 0, Math.PI * 2);
    }, gradL(ctx, -10, -24, 34, 34, [[0, "#7c5432"], [0.55, "#4d311c"], [1, "#21140c"]]), INK, 2.9);
    // Доски и трещина на бочке-щите
    drawInkHatch(ctx, [[4, -22, 0, 32], [16, -22, 12, 34], [24, -14, 22, 24]], "rgba(8,5,11,0.72)", 1.6);
    // Ржавый железный обод с заклёпками
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.ellipse(12, 6, 19, 27, 0.14, 0, Math.PI * 2); ctx.stroke();
    inkShape(ctx, (c) => {
      c.arc(12, 6, 6.5, 0, Math.PI * 2);
    }, gradV(ctx, 0, 12, [[0, "#94a3b8"], [1, "#334155"]]), INK, 2.0);
  });

  // Правая рука с зазубренным мясницким тесаком!
  parts.cleaverArm = bakePart(92, 102, 58, 64, (ctx) => {
    // Предплечье гоблина
    inkShape(ctx, (c) => {
      c.moveTo(8, 2); c.quadraticCurveTo(-8, 12, -24, 6);
      c.lineTo(-26, -6); c.quadraticCurveTo(-6, -2, 8, -10); c.closePath();
    }, gradV(ctx, -10, 12, [[0, "#84b038"], [1, "#3b5418"]]), INK, 2.5);

    // Рукоять тесака
    inkShape(ctx, (c) => {
      c.moveTo(-26, 14); c.lineTo(-20, 16); c.lineTo(-14, -10); c.lineTo(-22, -12); c.closePath();
    }, "#5c361c", INK, 2.0);

    // Широкое зазубренное ржавое лезвие тесака
    inkShape(ctx, (c) => {
      c.moveTo(-22, -10);
      c.lineTo(-46, -54);
      c.quadraticCurveTo(-32, -58, -16, -50);
      c.lineTo(-10, -34); c.lineTo(-16, -28); c.lineTo(-10, -22); // щербины!
      c.lineTo(-12, -8);
      c.closePath();
    }, gradL(ctx, -46, -54, -10, -10, [[0, "#cbd5e1"], [0.45, "#64748b"], [1, "#27303f"]]), INK, 2.7);

    // Ржавчина и кровавый след у кромки
    inkShape(ctx, (c) => {
      c.moveTo(-43, -52); c.lineTo(-34, -34); c.lineTo(-39, -32); c.lineTo(-46, -52); c.closePath();
    }, "rgba(185, 28, 28, 0.55)", null);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-45, -52); c.lineTo(-22, -12);
    }, "rgba(241, 245, 249, 0.72)", 1.6);

    // Сжатый зелёный кулак поверх рукояти
    inkShape(ctx, (c) => {
      c.ellipse(-20, 2, 8, 7.5, -0.2, 0, Math.PI * 2);
    }, "#739e2f", INK, 2.3);
  });

  // Голова гоблина: хищный крючковатый нос, насупленный лоб, широкая зубастая ухмылка
  parts.head = bakePart(88, 74, 44, 42, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-24, -6);
      c.bezierCurveTo(-28, -28, -4, -34, 14, -26);
      c.bezierCurveTo(28, -18, 28, 4, 16, 18);
      c.bezierCurveTo(4, 26, -16, 22, -24, 10);
      c.closePath();
    }, gradL(ctx, -26, -28, 24, 22, [[0, "#9bc644"], [0.48, "#628624"], [1, "#26380d"]]), INK, 2.9);

    // Теневая маска вокруг глаз (Darkest Dungeon)
    inkShape(ctx, (c) => {
      c.moveTo(-22, -8); c.quadraticCurveTo(-4, -18, 16, -8);
      c.quadraticCurveTo(10, 4, -2, 2); c.quadraticCurveTo(-14, 4, -22, -8); c.closePath();
    }, "#07040a", null);

    // Длинный острый крючковатый нос
    inkShape(ctx, (c) => {
      c.moveTo(-8, -4); c.bezierCurveTo(-24, 2, -32, 10, -24, 14);
      c.quadraticCurveTo(-12, 12, -2, 6); c.closePath();
    }, gradV(ctx, -4, 14, [[0, "#9bc644"], [1, "#445e17"]]), INK, 2.2);

    // Злобный оскал с неровными клыками
    inkShape(ctx, (c) => {
      c.moveTo(-16, 13); c.quadraticCurveTo(0, 10, 14, 12);
      c.quadraticCurveTo(2, 22, -16, 16); c.closePath();
    }, "#1f080d", INK, 1.8);
    inkShape(ctx, (c) => {
      c.moveTo(-12, 14); c.lineTo(-10, 19); c.lineTo(-7, 13);
      c.moveTo(-3, 13); c.lineTo(-1, 18); c.lineTo(2, 13);
      c.moveTo(6, 12); c.lineTo(8, 18); c.lineTo(11, 13);
    }, "#f3e6be", INK, 1.2);

    drawInkHatch(ctx, [[-12, -24, 4, -22], [6, -19, 18, -14], [12, 2, 20, 8]], "rgba(8,5,11,0.68)", 1.2);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-20, -16); c.quadraticCurveTo(-4, -30, 14, -22);
    }, "rgba(217, 249, 157, 0.45)", 1.5);
  });

  // Длинное заострённое ухо с вырезом
  parts.earL = bakePart(54, 34, 46, 18, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(2, -4);
      c.quadraticCurveTo(-18, -14, -42, -10);
      c.lineTo(-28, 0); c.lineTo(-34, 4); c.lineTo(-18, 8);
      c.quadraticCurveTo(-6, 10, 2, 5);
      c.closePath();
    }, gradL(ctx, -42, -10, 4, 8, [[0, "#8eb83c"], [1, "#415c16"]]), INK, 2.4);
    drawInkHatch(ctx, [[-26, -3, -6, 0]], "rgba(8,5,11,0.65)", 1.2);
  });

  parts.earR = bakePart(54, 34, 8, 18, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-2, -4);
      c.quadraticCurveTo(18, -14, 42, -10);
      c.quadraticCurveTo(26, 8, -2, 6);
      c.closePath();
    }, gradL(ctx, 42, -10, -4, 8, [[0, "#7ea632"], [1, "#354c12"]]), INK, 2.4);
  });

  return {
    shadowRx: 46,
    shadowRy: 11,
    auraY: -62,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const breath = Math.sin(t * 3.6);
      const bob = Math.sin(t * 3.6 - 0.7);
      const twitch = Math.sin(t * 8.2) * Math.max(0, Math.sin(t * 2.1));
      const recoil = Math.min(1, knockback / 16);

      const gx = -strike * 24 + windup * 10 + recoil * 14;
      const gy = -34 + breath * 2.5 - windup * 4 + death * 28;
      const gRot = -strike * 0.20 + windup * 0.16 + recoil * 0.25 + death * 0.85;

      // 1. Ноги (пружинят на полу)
      withBone(ctx, gx * 0.45, -30 + death * 16, death * 0.3, 1, 1 - breath * 0.03, () => {
        drawPart(ctx, parts.legs, hitFlash);
      });

      // 2. Главный корпус
      withBone(ctx, gx, gy, gRot, 1 + breath * 0.02, 1 - breath * 0.02, () => {
        // Плащ и мешок за спиной
        withBone(ctx, 4, -22, Math.sin(t * 2.4) * 0.06 + strike * 0.18, 1, 1, () => {
          drawPart(ctx, parts.cloakBack, hitFlash);
        });

        // Торс
        drawPart(ctx, parts.torso, hitFlash);

        // Рука со щитом-бочкой (поднимается при защите и отдаче)
        withBone(ctx, 22, -14, -0.06 + bob * 0.07 - recoil * 0.25 + strike * 0.22, 1, 1, () => {
          drawPart(ctx, parts.shieldArm, hitFlash);
        });

        // Голова с дёргающимися ушами и безумными глазами
        withBone(ctx, -4, -38, -0.06 + bob * 0.07 - windup * 0.22 + strike * 0.16 + recoil * 0.3, 1, 1, () => {
          withBone(ctx, -18, -10, -0.15 + twitch * 0.22, 1, 1, () => drawPart(ctx, parts.earL, hitFlash));
          withBone(ctx, 18, -10, 0.15 - twitch * 0.22, 1, 1, () => drawPart(ctx, parts.earR, hitFlash));
          drawPart(ctx, parts.head, hitFlash);

          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            const ec = strike > 0.15 ? "#ff4d2e" : "#fde047";
            drawGlowEye(ctx, -11, -6, 2.9 + strike * 0.7, ec, "#ffffff", ea);
            drawGlowEye(ctx, 5, -5.5, 2.8 + strike * 0.7, ec, "#ffffff", ea);
          }
        });

        // Боевая рука с тесаком (мощный верхний замах и рубящий удар!)
        const armRot = 0.12 + breath * 0.08 + windup * 1.05 - strike * 1.55 + recoil * 0.35;
        withBone(ctx, -20, -14, armRot, 1, 1, () => {
          drawPart(ctx, parts.cleaverArm, hitFlash);
        });
      });

      // Дуга удара тесака
      if (strike > 0.22) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.22) * 1.15;
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 6.0 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(gx - 38, gy - 12, 46, Math.PI * 0.65, Math.PI * 1.42);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
