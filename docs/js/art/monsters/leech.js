import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Хвостовой сегмент-присоска с кольчатыми складками
  parts.tail = bakePart(92, 68, 24, 34, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-14, -14);
      c.bezierCurveTo(18, -22, 48, -14, 62, 10);
      c.bezierCurveTo(66, 22, 52, 28, 36, 24);
      c.bezierCurveTo(14, 20, -4, 18, -16, 14);
      c.closePath();
    }, gradV(ctx, -20, 26, [[0, "#701a3c"], [0.55, "#3d0a20"], [1, "#17030c"]]), INK, 2.8);
    // Кольца-сегменты на хвосте
    ctx.strokeStyle = "rgba(8, 3, 7, 0.78)"; ctx.lineWidth = 2.2;
    [4, 20, 36, 48].forEach((sx) => {
      ctx.beginPath(); ctx.moveTo(sx, -16 + sx * 0.14); ctx.quadraticCurveTo(sx - 5, 4, sx + 2, 21); ctx.stroke();
    });
    drawRimStroke(ctx, (c) => {
      c.moveTo(-8, -14); c.bezierCurveTo(18, -20, 44, -12, 58, 8);
    }, "rgba(251, 113, 133, 0.45)", 1.5);
  });

  // Раздутый кровавый спинной мешок (центральное брюхо-резервуар!)
  parts.belly = bakePart(114, 92, 57, 50, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-42, 16);
      c.bezierCurveTo(-50, -18, -26, -42, 6, -40);
      c.bezierCurveTo(38, -38, 52, -8, 44, 20);
      c.bezierCurveTo(34, 38, -28, 40, -42, 16);
      c.closePath();
    }, gradR(ctx, -10, -16, 6, 0, 0, 52, [
      [0, "#e11d48"], [0.38, "#881337"], [0.76, "#3b0718"], [1, "#140209"]
    ]), INK, 3.1);

    // Глубокая тень брюха снизу
    inkShape(ctx, (c) => {
      c.moveTo(-36, 12); c.quadraticCurveTo(4, 22, 42, 10);
      c.bezierCurveTo(32, 38, -24, 40, -36, 12); c.closePath();
    }, DEEP_SHADOW, null);

    // Толстые кольчатые перетяжки с глянцевым мокрым бликом
    ctx.strokeStyle = "rgba(8, 2, 6, 0.82)"; ctx.lineWidth = 2.6;
    [-22, -4, 14, 30].forEach((rx) => {
      ctx.beginPath(); ctx.moveTo(rx, -36 + Math.abs(rx) * 0.25); ctx.quadraticCurveTo(rx - 8, 2, rx + 2, 32); ctx.stroke();
    });

    // Слизистые спинные шипики
    [[-16, -38, -20, -47, -10, -39], [2, -40, 1, -49, 9, -40], [20, -35, 24, -44, 28, -32]].forEach(([a, b, c2, d2, e, f]) => {
      inkShape(ctx, (c) => { c.moveTo(a, b); c.lineTo(c2, d2); c.lineTo(e, f); c.closePath(); }, "#fb7185", INK, 1.6);
    });

    // Мокрый слизистый блик на вздутом боку
    inkShape(ctx, (c) => {
      c.moveTo(-26, -24); c.quadraticCurveTo(-4, -34, 18, -26);
      c.quadraticCurveTo(-2, -20, -26, -24); c.closePath();
    }, "rgba(255, 205, 215, 0.45)", null);

    drawInkHatch(ctx, [[-12, 8, 2, 14], [6, 10, 20, 16], [22, 4, 34, 10]], "rgba(8,2,6,0.7)", 1.3);
  });

  // Мускулистая передняя шея-кольцо (поднимается к игроку)
  parts.neck = bakePart(74, 72, 44, 48, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(16, 16);
      c.bezierCurveTo(22, -16, 6, -38, -20, -36);
      c.bezierCurveTo(-36, -34, -40, -10, -28, 12);
      c.quadraticCurveTo(-8, 22, 16, 16);
      c.closePath();
    }, gradL(ctx, -38, -34, 22, 16, [[0, "#be123c"], [0.5, "#6b0d28"], [1, "#1e040d"]]), INK, 2.9);

    ctx.strokeStyle = "rgba(8, 2, 6, 0.8)"; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-26, -24); ctx.quadraticCurveTo(-6, -14, 12, -18);
    ctx.moveTo(-30, -8); ctx.quadraticCurveTo(-8, 2, 14, -2);
    ctx.stroke();

    drawRimStroke(ctx, (c) => {
      c.moveTo(-28, -28); c.quadraticCurveTo(-12, -38, 10, -28);
    }, "rgba(253, 164, 175, 0.55)", 1.6);
  });

  // Гигантская круглая зубастая пасть-присоска (главный фокус пиявки!)
  parts.maw = bakePart(82, 82, 41, 41, (ctx) => {
    // Внешний мясистый обод присоски
    inkShape(ctx, (c) => { c.ellipse(0, 0, 32, 34, -0.1, 0, Math.PI * 2); },
      gradR(ctx, -6, -8, 4, 0, 0, 35, [[0, "#fb7185"], [0.55, "#881337"], [1, "#2a0510"]]), INK, 3.0);

    // Чёрная глотка-воронка
    inkShape(ctx, (c) => { c.ellipse(-2, 0, 22, 24, -0.1, 0, Math.PI * 2); },
      gradR(ctx, -2, 0, 2, -2, 0, 24, [[0, "#050103"], [0.7, "#24030c"], [1, "#4c0519"]]), INK, 2.2);

    // Внешнее кольцо из 10 бритвенных хитиновых клыков, направленных внутрь!
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      const x0 = -2 + Math.cos(a - 0.16) * 23;
      const y0 = Math.sin(a - 0.16) * 25;
      const x1 = -2 + Math.cos(a + 0.16) * 23;
      const y1 = Math.sin(a + 0.16) * 25;
      const xt = -2 + Math.cos(a) * 11.5;
      const yt = Math.sin(a) * 12.5;
      inkShape(ctx, (c) => {
        c.moveTo(x0, y0); c.lineTo(xt, yt); c.lineTo(x1, y1); c.closePath();
      }, "#fef3c7", INK, 1.5);
    }

    // Внутреннее кольцо мелких глоточных зубов
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 + 0.3;
      const x0 = -2 + Math.cos(a - 0.2) * 12;
      const y0 = Math.sin(a - 0.2) * 13;
      const x1 = -2 + Math.cos(a + 0.2) * 12;
      const y1 = Math.sin(a + 0.2) * 13;
      const xt = -2 + Math.cos(a) * 5.5;
      const yt = Math.sin(a) * 6;
      inkShape(ctx, (c) => { c.moveTo(x0, y0); c.lineTo(xt, yt); c.lineTo(x1, y1); c.closePath(); }, "#fda4af", INK, 1.2);
    }

    drawRimStroke(ctx, (c) => {
      c.arc(0, 0, 30, Math.PI * 0.78, Math.PI * 1.48);
    }, "rgba(255, 228, 230, 0.65)", 1.7);
  });

  return {
    shadowRx: 64,
    shadowRy: 12,
    auraY: -44,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const wave1 = Math.sin(t * 3.4);
      const wave2 = Math.sin(t * 3.4 - 0.9);
      const pulse = Math.sin(t * 5.2);
      const recoil = Math.min(1, knockback / 16);

      const lx = -strike * 32 + windup * 16 + recoil * 14;
      const ly = -30 + wave1 * 3.0 - windup * 6 + strike * 2 + death * 22;

      // 1. Хвостовой сегмент с запаздывающей змеиной волной
      withBone(ctx, lx + 30, ly + 8, 0.08 + wave2 * 0.14 - strike * 0.18 + death * 0.2, 1, 1, () => {
        drawPart(ctx, parts.tail, hitFlash);
      });

      // 2. Раздутый пульсирующий кровавый резервуар
      const bSx = 1 + pulse * 0.045 + windup * 0.12 - strike * 0.08 + death * 0.35;
      const bSy = 1 - pulse * 0.035 - windup * 0.1 + strike * 0.06 - death * 0.45;
      withBone(ctx, lx + 4, ly, wave1 * 0.05 - strike * 0.12 + recoil * 0.18 + death * 0.4, bSx, Math.max(0.3, bSy), () => {
        drawPart(ctx, parts.belly, hitFlash);

        // 3. Передняя шея (сворачивается пружиной на замахе и выстреливает при укусе!)
        const neckX = -26 - strike * 16 + windup * 10;
        const neckY = -12 - windup * 8 + strike * 4;
        const neckRot = -0.14 + wave2 * 0.12 + windup * 0.38 - strike * 0.34 + recoil * 0.3;
        withBone(ctx, neckX, neckY, neckRot, 1 + strike * 0.16, 1 - strike * 0.06, () => {
          drawPart(ctx, parts.neck, hitFlash);

          // 4. Вращающаяся зубастая пасть-присоска!
          const mawScale = 0.92 + Math.max(0, pulse) * 0.06 + windup * 0.14 + strike * 0.28;
          const mawSpin = Math.sin(t * 2.2) * 0.16 + strike * 0.45;
          withBone(ctx, -28, -18, mawSpin, mawScale, mawScale, () => {
            drawPart(ctx, parts.maw, hitFlash);

            // Тёмно-алое свечение в глубине глотки
            if (death < 0.7) {
              const ea = Math.max(0, 1 - death * 1.4);
              drawGlowEye(ctx, -2, 0, 4.4 + strike * 2.4, "#ff1e4d", "#fecdd3", ea * 0.9);
            }
          });
        });
      });

      // Алые брызги крови при укусе
      if (strike > 0.2) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.2) * 1.15;
        ctx.strokeStyle = "#fb7185";
        ctx.lineWidth = 5.5 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(lx - 54, ly - 18, 36, Math.PI * 0.65, Math.PI * 1.35);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
