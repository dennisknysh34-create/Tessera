import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Глыбы-ноги из вулканического базальта с раскалёнными трещинами
  parts.legs = bakePart(116, 64, 58, 14, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-40, -6); c.lineTo(-10, -8); c.lineTo(-12, 42);
      c.lineTo(-48, 44); c.lineTo(-44, 16); c.closePath();
    }, gradL(ctx, -48, 0, -10, 0, [[0, "#57534e"], [0.55, "#292524"], [1, "#0c0a09"]]), INK, 3.0);
    inkShape(ctx, (c) => {
      c.moveTo(10, -8); c.lineTo(40, -6); c.lineTo(48, 44);
      c.lineTo(12, 42); c.closePath();
    }, gradL(ctx, 10, 0, 48, 0, [[0, "#0c0a09"], [0.5, "#292524"], [1, "#44403c"]]), INK, 3.0);

    // Трещины лавы на каменных ногах
    ctx.strokeStyle = "#f97316"; ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-34, 6); ctx.lineTo(-24, 18); ctx.lineTo(-30, 34);
    ctx.moveTo(28, 6); ctx.lineTo(22, 20); ctx.lineTo(32, 34);
    ctx.stroke();
  });

  // Монументальный гранёный базальтовый торс с высеченной огненной РУНОЙ и бронзовыми скобами!
  parts.torso = bakePart(148, 126, 74, 68, (ctx) => {
    // Основная каменная глыба груди
    inkShape(ctx, (c) => {
      c.moveTo(-46, 16);
      c.lineTo(-58, -28); c.lineTo(-30, -58); c.lineTo(30, -58); c.lineTo(58, -28);
      c.lineTo(46, 16); c.lineTo(22, 46); c.lineTo(-22, 46);
      c.closePath();
    }, gradL(ctx, -58, -58, 58, 46, [
      [0, "#57534e"], [0.38, "#292524"], [0.76, "#1c1917"], [1, "#090808"]
    ]), INK, 3.3);

    // Нависающие базальтовые наплечники-монолиты
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 24, -56); c.lineTo(s * 58, -64); c.lineTo(s * 70, -28);
        c.lineTo(s * 50, -6); c.lineTo(s * 28, -24); c.closePath();
      }, gradV(ctx, -64, -6, [[0, "#78716c"], [0.5, "#292524"], [1, "#0c0a09"]]), INK, 2.9);
      // Гномья бронзовая скоба на камне
      inkShape(ctx, (c) => { c.roundRect(s * 36 - 8, -46, 16, 9, 2); }, "#d97706", INK, 1.8);
    }

    // Огненное ядро и высеченные по всему торсу трещины магмы!
    ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(0, -34); ctx.lineTo(18, -6); ctx.lineTo(0, 24); ctx.lineTo(-18, -6); ctx.closePath();
    ctx.moveTo(-18, -6); ctx.lineTo(-42, -20);
    ctx.moveTo(18, -6); ctx.lineTo(42, -20);
    ctx.moveTo(0, 24); ctx.lineTo(-14, 42);
    ctx.moveTo(0, 24); ctx.lineTo(14, 42);
    ctx.stroke();

    ctx.strokeStyle = "#fde047"; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -34); ctx.lineTo(18, -6); ctx.lineTo(0, 24); ctx.lineTo(-18, -6); ctx.closePath();
    ctx.moveTo(0, -34); ctx.lineTo(0, 24);
    ctx.stroke();

    // Глубокая гравюрная штриховка сколов базальта
    drawInkHatch(ctx, [
      [-48, -18, -32, -8], [-42, 4, -26, 14], [32, -16, 48, -6], [26, 6, 42, 16]
    ], "rgba(6,4,10,0.78)", 1.5);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-54, -28); c.lineTo(-30, -56); c.lineTo(28, -56);
    }, "rgba(255, 186, 108, 0.56)", 1.9);
  });

  // Монолитная каменная голова-обелиск с парящим рунным венцом и пылающей прорезью-оком!
  parts.head = bakePart(68, 70, 34, 46, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-20, -36); c.lineTo(0, -44); c.lineTo(20, -36);
      c.lineTo(24, 4); c.lineTo(12, 18); c.lineTo(-12, 18); c.lineTo(-24, 4);
      c.closePath();
    }, gradL(ctx, -24, -44, 24, 18, [[0, "#78716c"], [0.5, "#292524"], [1, "#0c0a09"]]), INK, 2.9);

    // Огненная прорезь-визор (циклопический взор голема)
    inkShape(ctx, (c) => {
      c.moveTo(-17, -12); c.lineTo(17, -12); c.lineTo(13, -3); c.lineTo(-13, -3); c.closePath();
    }, "#140404", "#f97316", 1.7);

    // Бронзовая накладка на лбу
    inkShape(ctx, (c) => {
      c.moveTo(-12, -36); c.lineTo(0, -24); c.lineTo(12, -36); c.lineTo(0, -42); c.closePath();
    }, "#d97706", INK, 1.8);

    drawRimStroke(ctx, (c) => { c.moveTo(-18, -34); c.lineTo(-22, 2); }, "rgba(255, 196, 120, 0.55)", 1.5);
  });

  // Левая массивная каменная рука-щит
  parts.leftArm = bakePart(76, 114, 24, 20, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-14, -12); c.lineTo(16, -12); c.lineTo(28, 34);
      c.lineTo(22, 82); c.lineTo(-8, 86); c.lineTo(-20, 44); c.closePath();
    }, gradL(ctx, -20, 0, 28, 80, [[0, "#57534e"], [0.55, "#292524"], [1, "#0c0a09"]]), INK, 3.0);
    ctx.strokeStyle = "#f97316"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(4, 12); ctx.lineTo(14, 44); ctx.lineTo(2, 74); ctx.stroke();
    inkShape(ctx, (c) => { c.roundRect(-14, 42, 34, 10, 2); }, "#b45309", INK, 2.0);
  });

  // Правая гигантская магмовая рука-таран (бьёт как кузнечный молот!)
  parts.hammerArm = bakePart(96, 130, 56, 26, (ctx) => {
    // Верхний каменный сегмент
    inkShape(ctx, (c) => {
      c.moveTo(10, -14); c.lineTo(-20, -10); c.lineTo(-32, 36); c.lineTo(-2, 42); c.closePath();
    }, gradV(ctx, -14, 42, [[0, "#57534e"], [1, "#1c1917"]]), INK, 2.9);

    // ОГРОМНЫЙ РАСКАЛЁННЫЙ КУЛАК-ТАРАН ИЗ БАЗАЛЬТА И ЛАВЫ!
    inkShape(ctx, (c) => {
      c.moveTo(-42, 34); c.lineTo(4, 32); c.lineTo(16, 66);
      c.lineTo(0, 98); c.lineTo(-36, 100); c.lineTo(-52, 68); c.closePath();
    }, gradR(ctx, -20, 70, 4, -20, 70, 38, [
      [0, "#fde047"], [0.35, "#ef4444"], [0.68, "#292524"], [1, "#0c0a09"]
    ]), INK, 3.2);

    // Бронзовый обруч и пылающая руна удара на кулаке
    inkShape(ctx, (c) => { c.roundRect(-42, 42, 48, 9, 2); }, "#d97706", INK, 2.0);
    ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-18, 56); ctx.lineTo(-8, 72); ctx.lineTo(-18, 88); ctx.lineTo(-28, 72); ctx.closePath();
    ctx.stroke();

    drawRimStroke(ctx, (c) => { c.moveTo(-40, 36); c.lineTo(-50, 68); c.lineTo(-35, 97); }, "rgba(255, 200, 120, 0.62)", 1.8);
  });

  return {
    shadowRx: 68,
    shadowRy: 14,
    auraY: -72,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const pulse = Math.sin(t * 2.4);
      const lev = Math.sin(t * 2.4 - 0.8) * 3.0;
      const recoil = Math.min(1, knockback / 16);

      const gx = -strike * 28 + windup * 12 + recoil * 13;
      const gy = -64 + pulse * 2.5 - windup * 6 + strike * 9 + death * 46;
      const gRot = -strike * 0.22 + windup * 0.14 + recoil * 0.18 + death * 0.68;

      // 1. Ноги-колонны из базальта
      withBone(ctx, gx * 0.35, -42 + death * 24, death * 0.3, 1, 1, () => {
        drawPart(ctx, parts.legs, hitFlash);
      });

      // 2. Корпус Рунного Голема
      withBone(ctx, gx, gy, gRot, 1 + pulse * 0.015, 1 - pulse * 0.015, () => {
        // Левая рука-щит
        withBone(ctx, 42, -16 + lev * 0.4, -0.06 + pulse * 0.05 + strike * 0.32 - windup * 0.2, 1, 1, () => {
          drawPart(ctx, parts.leftArm, hitFlash);
        });

        // Гранёный торс
        drawPart(ctx, parts.torso, hitFlash);

        // Пульсирующее рунное ядро в центре груди!
        if (death < 0.7) {
          const ea = Math.max(0, 1 - death * 1.4);
          drawGlowEye(ctx, 0, -6, 7.2 + Math.sin(t * 5.0) * 1.8 + strike * 2.8, "#ef4444", "#fef08a", ea);
        }

        // Парящая каменная голова-обелиск
        withBone(ctx, 0, -52 + lev * 0.6, -0.02 + Math.sin(t * 1.9) * 0.05 - windup * 0.14 + strike * 0.14 + recoil * 0.25, 1, 1, () => {
          drawPart(ctx, parts.head, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            // Циклопическое пылающее око в визоре
            drawGlowEye(ctx, 0, -7.5, 4.2 + strike * 1.2, "#ef4444", "#ffffff", ea);
          }
        });

        // Правая магмовая рука-таран (мощнейший сокрушающий удар сверху!)
        const armRot = 0.06 + pulse * 0.05 + windup * 1.26 - strike * 1.76 + recoil * 0.26;
        withBone(ctx, -44, -20 + lev * 0.4, armRot, 1, 1, () => {
          drawPart(ctx, parts.hammerArm, hitFlash);
          if (death < 0.7) {
            drawGlowEye(ctx, -18, 72, 5.2 + strike * 2.6, "#f97316", "#fef08a", 0.9 * (1 - death));
          }
        });
      });

      // Магмовая ударная волна при ударе кулаком-тараном
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.15;
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 9.2 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(gx - 42, gy - 10, 66, Math.PI * 0.54, Math.PI * 1.46);
        ctx.stroke();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3.8 * strike;
        ctx.beginPath();
        ctx.arc(gx - 46, gy - 10, 60, Math.PI * 0.60, Math.PI * 1.40);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
