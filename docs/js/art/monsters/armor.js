import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Обожжённый огненно-угольный табард за спиной доспеха
  parts.tabard = bakePart(96, 118, 48, 18, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-24, -8);
      c.bezierCurveTo(-36, 24, -44, 62, -36, 92);
      c.lineTo(-18, 76); c.lineTo(0, 96); c.lineTo(18, 78); c.lineTo(36, 90);
      c.bezierCurveTo(42, 58, 36, 20, 24, -8);
      c.closePath();
    }, gradV(ctx, -8, 96, [[0, "#7c2d12"], [0.55, "#3b1108"], [0.88, "#1c0a07"], [1, "#f97316"]]), INK, 2.8);
    drawInkHatch(ctx, [[-24, 16, -28, 66], [-8, 22, -10, 72], [10, 20, 14, 70], [26, 16, 28, 62]], "rgba(6,4,10,0.74)", 1.35);
  });

  // Парящие пустые поножи и латные сабатоны (разъединённые с кирасой!)
  parts.greaves = bakePart(96, 70, 48, 14, (ctx) => {
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 12, -4); c.lineTo(s * 32, -6); c.lineTo(s * 36, 46);
        c.lineTo(s * 10, 50); c.closePath();
      }, gradL(ctx, s * 10, 0, s * 36, 0, [[0, "#92400e"], [0.45, "#475569"], [1, "#1e293b"]]), INK, 2.7);
      // Бронзовая окантовка и острый наколенник
      inkShape(ctx, (c) => {
        c.moveTo(s * 22, 2); c.lineTo(s * 32, 12); c.lineTo(s * 22, 22); c.lineTo(s * 12, 12); c.closePath();
      }, "#d97706", INK, 1.9);
    }
    drawInkHatch(ctx, [[-30, 28, -14, 32], [14, 28, 30, 32]], "rgba(6,4,10,0.7)", 1.3);
  });

  // Полая кузнечная кираса с печной решёткой на груди и бронзовой окантовкой!
  parts.cuirass = bakePart(126, 108, 63, 56, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-34, -32); c.quadraticCurveTo(0, -44, 34, -32);
      c.bezierCurveTo(40, -6, 32, 22, 22, 34);
      c.lineTo(0, 46); c.lineTo(-22, 34);
      c.bezierCurveTo(-32, 22, -40, -6, -34, -32); c.closePath();
    }, gradL(ctx, -38, -40, 38, 44, [[0, "#64748b"], [0.4, "#334155"], [0.78, "#1e293b"], [1, "#090f1a"]]), INK, 3.1);

    // Печная решётка в центре груди — внутри бушует горнило!
    inkShape(ctx, (c) => {
      c.moveTo(-18, -18); c.lineTo(18, -18); c.lineTo(14, 18); c.lineTo(0, 28); c.lineTo(-14, 18); c.closePath();
    }, gradR(ctx, 0, 2, 2, 0, 2, 22, [[0, "#fef08a"], [0.45, "#f97316"], [1, "#7c2d12"]]), INK, 2.3);
    // Прутья печной решётки поверх огня
    ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 3.0;
    [-8, 0, 8].forEach((gx) => { ctx.beginPath(); ctx.moveTo(gx, -18); ctx.lineTo(gx * 0.7, 22); ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.stroke();

    // Позолоченные угловатые наплечники-пластины с острыми кантами
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 18, -36); c.lineTo(s * 48, -42); c.lineTo(s * 54, -12);
        c.lineTo(s * 34, -2); c.lineTo(s * 20, -16); c.closePath();
      }, gradV(ctx, -42, -2, [[0, "#f59e0b"], [0.35, "#475569"], [1, "#0f172a"]]), INK, 2.8);
      drawRimStroke(ctx, (c) => { c.moveTo(s * 20, -35); c.lineTo(s * 46, -40); }, "rgba(253, 224, 71, 0.72)", 1.7);
    }

    drawInkHatch(ctx, [[-30, 8, -18, 14], [18, 8, 30, 14]], "rgba(6,4,10,0.72)", 1.3);
  });

  // Парящий латный щит с раскалённым швом и заклёпками
  parts.shieldArm = bakePart(72, 100, 22, 46, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-12, -38); c.lineTo(14, -44); c.lineTo(38, -34);
      c.bezierCurveTo(44, -2, 34, 30, 14, 48);
      c.bezierCurveTo(-8, 32, -16, -2, -12, -38); c.closePath();
    }, gradL(ctx, -14, -42, 42, 48, [[0, "#f59e0b"], [0.22, "#475569"], [0.7, "#1e293b"], [1, "#090f1a"]]), INK, 3.0);

    // Огненный герб-наковальня в центре щита
    inkShape(ctx, (c) => {
      c.moveTo(14, -24); c.lineTo(26, -6); c.lineTo(14, 24); c.lineTo(2, -6); c.closePath();
    }, gradV(ctx, -24, 24, [[0, "#fef08a"], [0.55, "#f97316"], [1, "#9a3412"]]), INK, 2.0);

    drawRimStroke(ctx, (c) => { c.moveTo(-10, -34); c.bezierCurveTo(-13, 0, -4, 26, 12, 45); }, "rgba(253, 224, 71, 0.65)", 1.7);
  });

  // Парящая железная рукавица с пламенным Фламбергом (волнистым двуручником)!
  parts.flambergeArm = bakePart(110, 166, 68, 108, (ctx) => {
    // Отдельно парящий налокотник
    inkShape(ctx, (c) => { c.ellipse(0, -4, 12, 9, -0.2, 0, Math.PI * 2); }, "#475569", INK, 2.3);

    // Рукоять и огненно-бронзовая гарда
    inkShape(ctx, (c) => { c.roundRect(-29, 8, 8, 26, 2); }, "#3b170c", INK, 2.1);
    inkShape(ctx, (c) => {
      c.moveTo(-50, -10); c.quadraticCurveTo(-25, -2, 0, -10);
      c.lineTo(-4, 2); c.quadraticCurveTo(-25, 8, -46, 2); c.closePath();
    }, gradV(ctx, -10, 8, [[0, "#fbbf24"], [1, "#92400e"]]), INK, 2.4);

    // Волнистый раскалённый клинок Фламберга!
    inkShape(ctx, (c) => {
      c.moveTo(-33, -6);
      c.lineTo(-37, -24); c.lineTo(-31, -40); c.lineTo(-38, -58); c.lineTo(-31, -76); c.lineTo(-36, -92);
      c.lineTo(-25, -108);
      c.lineTo(-14, -92); c.lineTo(-19, -76); c.lineTo(-12, -58); c.lineTo(-19, -40); c.lineTo(-13, -24);
      c.lineTo(-17, -6);
      c.closePath();
    }, gradL(ctx, -38, -58, -12, -58, [[0, "#fef08a"], [0.35, "#f97316"], [0.7, "#475569"], [1, "#1e293b"]]), INK, 2.7);

    // Латная перчатка
    inkShape(ctx, (c) => { c.roundRect(-33, -4, 16, 15, 4); }, gradV(ctx, -4, 11, [[0, "#f59e0b"], [1, "#334155"]]), INK, 2.3);
  });

  // Пустой остроконечный готический шлем-салад с пылающим забралом и плюмажем из искр!
  parts.helmet = bakePart(76, 86, 38, 56, (ctx) => {
    // Гребень-корона на шлеме
    inkShape(ctx, (c) => {
      c.moveTo(-4, -54); c.lineTo(4, -54); c.lineTo(10, -24); c.lineTo(-10, -24); c.closePath();
    }, gradV(ctx, -54, -24, [[0, "#fde047"], [1, "#b45309"]]), INK, 2.2);

    // Заострённый шлем с клювовидным забралом
    inkShape(ctx, (c) => {
      c.moveTo(0, -44);
      c.bezierCurveTo(-22, -38, -28, -16, -24, 6);
      c.lineTo(0, 22); c.lineTo(24, 6);
      c.bezierCurveTo(28, -16, 22, -38, 0, -44); c.closePath();
    }, gradL(ctx, -26, -42, 26, 22, [[0, "#94a3b8"], [0.42, "#334155"], [0.82, "#1e293b"], [1, "#090f1a"]]), INK, 2.9);

    // Бронзовая обводка забрала и узкая пылающая щель
    inkShape(ctx, (c) => {
      c.moveTo(-18, -12); c.lineTo(18, -12); c.lineTo(15, -3); c.lineTo(-15, -3); c.closePath();
    }, "#070304", "#f59e0b", 1.8);

    drawRimStroke(ctx, (c) => { c.moveTo(-2, -41); c.bezierCurveTo(-20, -34, -24, -14, -22, 4); }, "rgba(253, 224, 71, 0.68)", 1.7);
  });

  return {
    shadowRx: 54,
    shadowRy: 12,
    auraY: -76,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      // Разные фазы левитации для каждого элемента — фирменный эффект «ожившей брони»!
      const lev1 = Math.sin(t * 2.8) * 4.5;
      const lev2 = Math.sin(t * 2.8 - 1.1) * 3.8;
      const lev3 = Math.sin(t * 2.8 + 0.9) * 3.5;
      const recoil = Math.min(1, knockback / 16);
      const scatter = death * 28; // при смерти части доспеха разваливаются в стороны!

      const ax = -strike * 26 + windup * 12 + recoil * 14;
      const ay = -66 + lev1 - windup * 6 + strike * 4 + death * 42;
      const aRot = -strike * 0.2 + windup * 0.14 + recoil * 0.24 + death * 0.65;

      // 1. Нижние поножи (чуть парят над камнями)
      withBone(ctx, ax * 0.4, -52 + lev2 * 0.35 + death * 24, death * 0.3, 1, 1, () => {
        drawPart(ctx, parts.greaves, hitFlash);
      });

      // 2. Главная ось Живых Лат
      withBone(ctx, ax, ay, aRot, 1, 1, () => {
        // Обожжённый табард
        withBone(ctx, 0, -24, Math.sin(t * 2.1) * 0.08 + strike * 0.22, 1, 1, () => {
          drawPart(ctx, parts.tabard, hitFlash);
        });

        // Пламенные перемычки-души в разрывах суставов!
        if (death < 0.7) {
          const ea = Math.max(0, 1 - death * 1.4);
          drawGlowEye(ctx, 0, 32, 6.0 + Math.sin(t * 7.2) * 1.4, "#f97316", "#fef08a", ea * 0.85);
          drawGlowEye(ctx, 0, -34, 5.2 + Math.cos(t * 6.5) * 1.2, "#f59e0b", "#fef9c3", ea * 0.9);
        }

        // Полая кираса
        drawPart(ctx, parts.cuirass, hitFlash);

        // Внутренний огонь в печной решётке груди
        if (death < 0.7) {
          drawGlowEye(ctx, 0, 2, 6.2 + Math.sin(t * 8.4) * 1.4 + strike * 2.0, "#f97316", "#ffffff", 0.95 * (1 - death));
        }

        // Парящий щит справа (живёт со своим сдвигом по высоте!)
        withBone(ctx, 32 + scatter * 0.6, -10 + lev3, -0.05 + Math.sin(t * 2.4) * 0.06 - recoil * 0.24 + strike * 0.18, 1, 1, () => {
          drawPart(ctx, parts.shieldArm, hitFlash);
        });

        // Парящий над воротником шлем с пылающей прорезью!
        withBone(ctx, 0, -50 + lev2 * 0.65 - scatter * 0.5, -0.03 + Math.sin(t * 2.2) * 0.06 - windup * 0.16 + strike * 0.14 + recoil * 0.3, 1, 1, () => {
          drawPart(ctx, parts.helmet, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            drawGlowEye(ctx, -7, -7.5, 3.0 + strike * 0.9, "#fbbf24", "#ffffff", ea);
            drawGlowEye(ctx, 7, -7.5, 3.0 + strike * 0.9, "#fbbf24", "#ffffff", ea);
          }
        });

        // Парящая перчатка с волнистым Фламбергом (мощнейший огненный взмах!)
        const swRot = 0.08 + Math.sin(t * 2.6) * 0.06 + windup * 1.18 - strike * 1.72 + recoil * 0.32;
        withBone(ctx, -32 - scatter * 0.6, -14 + lev2 * 0.5, swRot, 1, 1, () => {
          drawPart(ctx, parts.flambergeArm, hitFlash);
        });
      });

      // Пламенный росчерк фламберга
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.15;
        ctx.strokeStyle = "#f97316";
        ctx.lineWidth = 8.4 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(ax - 42, ay - 16, 62, Math.PI * 0.55, Math.PI * 1.46);
        ctx.stroke();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 3.2 * strike;
        ctx.beginPath();
        ctx.arc(ax - 46, ay - 16, 56, Math.PI * 0.62, Math.PI * 1.40);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
