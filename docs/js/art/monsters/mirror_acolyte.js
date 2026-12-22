import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Серебристо-фиолетовый шлейф соборной рясы
  parts.cloakBack = bakePart(110, 134, 55, 22, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-24, -8);
      c.bezierCurveTo(-44, 28, -50, 72, -42, 102);
      c.lineTo(-22, 86); c.lineTo(-4, 108); c.lineTo(14, 88); c.lineTo(36, 102);
      c.bezierCurveTo(46, 68, 40, 24, 24, -8);
      c.closePath();
    }, gradV(ctx, -8, 108, [[0, "#312e81"], [0.55, "#1e1b4b"], [1, "#09071a"]]), INK, 2.8);
    drawInkHatch(ctx, [[-28, 18, -32, 76], [-8, 22, -10, 82], [12, 22, 16, 80], [28, 16, 32, 72]], "rgba(6,4,14,0.75)", 1.4);
  });

  // Литургическое облачение послушника с зеркальной вставкой и серебряным шитьём
  parts.robes = bakePart(92, 132, 46, 42, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-24, -24); c.quadraticCurveTo(0, -34, 24, -24);
      c.bezierCurveTo(30, 12, 38, 54, 30, 84);
      c.lineTo(12, 74); c.lineTo(0, 86); c.lineTo(-12, 74); c.lineTo(-30, 84);
      c.bezierCurveTo(-38, 54, -30, 12, -24, -24); c.closePath();
    }, gradL(ctx, -34, -28, 34, 86, [
      [0, "#6d28d9"], [0.42, "#3730a3"], [0.8, "#171438"], [1, "#080614"]
    ]), INK, 3.0);

    // Глубокая тень складок
    inkShape(ctx, (c) => {
      c.moveTo(4, -20); c.bezierCurveTo(22, 14, 28, 48, 28, 80);
      c.lineTo(6, 72); c.quadraticCurveTo(10, 26, 4, -20); c.closePath();
    }, DEEP_SHADOW, null);

    // Серебряный пояс и ромб-призма на груди
    inkShape(ctx, (c) => { c.roundRect(-24, 10, 48, 8, 2); }, "#94a3b8", INK, 2.0);
    inkShape(ctx, (c) => {
      c.moveTo(0, -18); c.lineTo(13, 0); c.lineTo(0, 18); c.lineTo(-13, 0); c.closePath();
    }, gradL(ctx, -13, -18, 13, 18, [[0, "#ffffff"], [0.45, "#c4b5fd"], [1, "#312e81"]]), INK, 2.1);

    // Высокий острый воротник-ореол
    inkShape(ctx, (c) => {
      c.moveTo(-30, -24); c.lineTo(-36, -42); c.lineTo(-14, -28);
      c.lineTo(14, -28); c.lineTo(36, -42); c.lineTo(30, -24);
      c.quadraticCurveTo(0, -14, -30, -24); c.closePath();
    }, gradV(ctx, -42, -14, [[0, "#e2e8f0"], [0.45, "#4c1d95"], [1, "#1e1b4b"]]), INK, 2.3);

    drawRimStroke(ctx, (c) => { c.moveTo(-24, -18); c.bezierCurveTo(-32, 16, -34, 52, -29, 80); }, "rgba(221, 214, 254, 0.65)", 1.7);
  });

  // Левая рука, держащая старинное резное СЕРЕБРЯНОЕ ЗЕРКАЛО!
  parts.mirrorArm = bakePart(76, 98, 22, 54, (ctx) => {
    // Рукав
    inkShape(ctx, (c) => {
      c.moveTo(-10, -8); c.quadraticCurveTo(10, -10, 24, -2);
      c.lineTo(20, 14); c.quadraticCurveTo(2, 14, -12, 6); c.closePath();
    }, "#3730a3", INK, 2.4);

    // Рукоять и оправа соборного зеркала
    inkShape(ctx, (c) => { c.roundRect(18, 4, 8, 24, 2); }, "#cbd5e1", INK, 2.0);
    inkShape(ctx, (c) => { c.ellipse(22, -20, 22, 28, 0.08, 0, Math.PI * 2); },
      gradV(ctx, -48, 8, [[0, "#f1f5f9"], [0.5, "#94a3b8"], [1, "#334155"]]), INK, 2.6);

    // Зеркальное полотно с диагональным бликом и трещиной!
    inkShape(ctx, (c) => { c.ellipse(22, -20, 16, 22, 0.08, 0, Math.PI * 2); },
      gradL(ctx, 6, -40, 38, 0, [[0, "#f5f3ff"], [0.4, "#a78bfa"], [0.75, "#38bdf8"], [1, "#1e1b4b"]]), INK, 1.8);
    // Резкая трещина-молния по стеклу
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(14, -36); ctx.lineTo(24, -20); ctx.lineTo(18, -10); ctx.lineTo(30, -4); ctx.stroke();

    // Перчатка
    inkShape(ctx, (c) => { c.ellipse(22, 8, 7.5, 6.5, 0, 0, Math.PI * 2); }, "#e2e8f0", INK, 2.0);
  });

  // Правая рука, направляющая призматический луч
  parts.castArm = bakePart(80, 68, 60, 32, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(10, -10); c.quadraticCurveTo(-12, -16, -28, -8);
      c.lineTo(-26, 12); c.lineTo(-14, 22); c.lineTo(-4, 14); c.lineTo(10, 16); c.closePath();
    }, gradV(ctx, -16, 22, [[0, "#5b21b6"], [1, "#1e1b4b"]]), INK, 2.6);
    inkShape(ctx, (c) => {
      c.moveTo(-26, -6); c.lineTo(-46, -12); c.lineTo(-42, -3);
      c.lineTo(-54, 0); c.lineTo(-42, 5); c.lineTo(-48, 12); c.lineTo(-26, 8); c.closePath();
    }, "#cbd5e1", INK, 2.0);
  });

  // Голова послушника: капюшон и гладкая БЕЗЛИКАЯ ЗЕРКАЛЬНАЯ МАСКА с трещиной!
  parts.mirrorHead = bakePart(72, 84, 36, 54, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(0, -50);
      c.bezierCurveTo(-18, -40, -28, -18, -24, 6);
      c.quadraticCurveTo(0, 20, 24, 6);
      c.bezierCurveTo(28, -18, 18, -40, 0, -50); c.closePath();
    }, gradL(ctx, -26, -48, 26, 16, [[0, "#6d28d9"], [0.5, "#312e81"], [1, "#0f0c29"]]), INK, 2.9);

    // Идеально гладкая овальная зеркальная маска вместо лица!
    inkShape(ctx, (c) => {
      c.ellipse(0, -8, 16, 22, 0, 0, Math.PI * 2);
    }, gradL(ctx, -16, -28, 16, 14, [
      [0, "#ffffff"], [0.3, "#e0e7ff"], [0.65, "#818cf8"], [1, "#1e1b4b"]
    ]), INK, 2.5);

    // Отражающий блик + трещина через глазницу маски
    inkShape(ctx, (c) => {
      c.moveTo(-10, -22); c.lineTo(-2, -24); c.lineTo(-10, 4); c.lineTo(-14, 0); c.closePath();
    }, "rgba(255, 255, 255, 0.72)", null);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(6, -26); ctx.lineTo(1, -10); ctx.lineTo(10, 0); ctx.lineTo(5, 11); ctx.stroke();

    drawRimStroke(ctx, (c) => { c.moveTo(-2, -47); c.bezierCurveTo(-16, -36, -24, -16, -22, 4); }, "rgba(221, 214, 254, 0.75)", 1.6);
  });

  // Парящий осколок зеркала (рисуется 4 раза на 3D-орбите вокруг послушника!)
  parts.shard = bakePart(24, 34, 12, 17, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(0, -14); c.lineTo(9, -2); c.lineTo(2, 14); c.lineTo(-8, 4); c.closePath();
    }, gradL(ctx, -8, -14, 9, 14, [[0, "#ffffff"], [0.45, "#a78bfa"], [1, "#38bdf8"]]), INK, 1.8);
  });

  return {
    shadowRx: 50,
    shadowRy: 11,
    auraY: -78,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const hover = Math.sin(t * 2.5) * 5.2;
      const sway = Math.sin(t * 1.9);
      const recoil = Math.min(1, knockback / 16);

      const ax = -strike * 22 + windup * 10 + recoil * 14;
      const ay = -78 + hover - windup * 6 + death * 42;
      const aRot = sway * 0.04 - strike * 0.14 + windup * 0.12 + recoil * 0.22 + death * 0.65;

      // 1. Задние парящие осколки зеркал (3D-орбита за спиной)
      for (let i = 0; i < 4; i++) {
        const ang = t * 1.85 + (i * Math.PI * 2) / 4;
        if (Math.sin(ang) < 0) {
          const ox = ax + Math.cos(ang) * (54 + windup * 14);
          const oy = ay + Math.sin(ang) * 16 - 10 + Math.sin(t * 3 + i) * 4;
          withBone(ctx, ox, oy, ang * 0.6, 0.78, 0.78, () => drawPart(ctx, parts.shard, hitFlash));
        }
      }

      // 2. Корпус Зеркального Послушника
      withBone(ctx, ax, ay, aRot, 1, 1, () => {
        withBone(ctx, 0, -24, sway * 0.08 + strike * 0.18, 1, 1, () => {
          drawPart(ctx, parts.cloakBack, hitFlash);
        });

        drawPart(ctx, parts.robes, hitFlash);

        // Рука со старинным зеркалом
        const mirRot = 0.04 + Math.sin(t * 2.3) * 0.06 - windup * 0.22 + strike * 0.3;
        withBone(ctx, 22, -12, mirRot, 1, 1, () => {
          drawPart(ctx, parts.mirrorArm, hitFlash);
          if (death < 0.7) {
            drawGlowEye(ctx, 22, -20, 4.5 + Math.sin(t * 6.0) * 1.0 + windup * 3.0, "#a78bfa", "#ffffff", 0.85 * (1 - death));
          }
        });

        // Безликая зеркальная маска + вспышки света из трещины!
        withBone(ctx, 0, -26, sway * 0.05 - windup * 0.14 + strike * 0.12 + recoil * 0.26, 1, 1, () => {
          drawPart(ctx, parts.mirrorHead, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            drawGlowEye(ctx, 2, -10, 2.8 + strike * 1.2, "#c084fc", "#ffffff", ea);
          }
        });

        // Колдующая рука
        const castRot = -0.06 + Math.cos(t * 2.5) * 0.08 + windup * 0.98 - strike * 1.08 + recoil * 0.3;
        withBone(ctx, -20, -14, castRot, 1, 1, () => {
          drawPart(ctx, parts.castArm, hitFlash);
          if ((windup > 0.1 || strike > 0.1) && death < 0.6) {
            drawGlowEye(ctx, -46, 0, 5.5 + (windup + strike) * 4.5, "#67e8f9", "#ffffff", 0.95);
          }
        });
      });

      // 3. Передние парящие осколки зеркал (перед телом!)
      for (let i = 0; i < 4; i++) {
        const ang = t * 1.85 + (i * Math.PI * 2) / 4;
        if (Math.sin(ang) >= 0) {
          const ox = ax + Math.cos(ang) * (54 + windup * 14);
          const oy = ay + Math.sin(ang) * 16 - 10 + Math.sin(t * 3 + i) * 4;
          withBone(ctx, ox, oy, ang * 0.6, 0.95, 0.95, () => drawPart(ctx, parts.shard, hitFlash));
        }
      }

      // Призматический росчерк осколков при атаке
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.18;
        ctx.strokeStyle = "#a78bfa";
        ctx.lineWidth = 6.8 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(ax - 44, ay - 6, 54, Math.PI * 0.60, Math.PI * 1.40);
        ctx.stroke();
        ctx.strokeStyle = "#67e8f9";
        ctx.lineWidth = 2.8 * strike;
        ctx.beginPath();
        ctx.arc(ax - 50, ay - 6, 44, Math.PI * 0.66, Math.PI * 1.34);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
