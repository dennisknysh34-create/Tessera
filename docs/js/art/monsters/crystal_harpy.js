import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Левое широкое крыло из острых хрустальных перьев-клинков!
  parts.wingL = bakePart(132, 118, 118, 72, (ctx) => {
    // Веер острых хрустальных перьев-призм
    const feathers = [
      [0, -4, -56, -64, -112, -52, -74, -22],
      [-6, 0, -58, -38, -104, -14, -64, 4],
      [-6, 6, -48, -14, -84, 18, -46, 20],
      [-4, 10, -34, 4, -54, 34, -24, 24]
    ];
    feathers.forEach(([x0, y0, x1, y1, xt, yt, x2, y2], idx) => {
      inkShape(ctx, (c) => {
        c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(xt, yt); c.lineTo(x2, y2); c.closePath();
      }, gradL(ctx, xt, yt, x0, y0, [
        [0, idx % 2 ? "#e0f2fe" : "#cffafe"],
        [0.45, idx % 2 ? "#22d3ee" : "#67e8f9"],
        [1, "#164e63"]
      ]), INK, 2.4);
      // Грань преломления на каждом кристальном пере
      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)"; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5); ctx.lineTo(xt, yt); ctx.stroke();
    });

    // Бронированная кромка-плечо крыла
    inkShape(ctx, (c) => {
      c.moveTo(4, -6); c.quadraticCurveTo(-30, -44, -66, -54);
      c.lineTo(-56, -34); c.quadraticCurveTo(-24, -24, 2, 4); c.closePath();
    }, gradV(ctx, -54, 4, [[0, "#f0f9ff"], [0.5, "#38bdf8"], [1, "#0c4a6e"]]), INK, 2.6);
  });

  // Правое хрустальное крыло
  parts.wingR = bakePart(132, 118, 14, 72, (ctx) => {
    const feathers = [
      [0, -4, 56, -64, 112, -52, 74, -22],
      [6, 0, 58, -38, 104, -14, 64, 4],
      [6, 6, 48, -14, 84, 18, 46, 20],
      [4, 10, 34, 4, 54, 34, 24, 24]
    ];
    feathers.forEach(([x0, y0, x1, y1, xt, yt, x2, y2], idx) => {
      inkShape(ctx, (c) => {
        c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(xt, yt); c.lineTo(x2, y2); c.closePath();
      }, gradL(ctx, xt, yt, x0, y0, [
        [0, idx % 2 ? "#bae6fd" : "#a5f3fc"],
        [0.45, idx % 2 ? "#0891b2" : "#06b6d4"],
        [1, "#0c3547"]
      ]), INK, 2.4);
    });
    inkShape(ctx, (c) => {
      c.moveTo(-4, -6); c.quadraticCurveTo(30, -44, 66, -54);
      c.lineTo(56, -34); c.quadraticCurveTo(24, -24, -2, 4); c.closePath();
    }, gradV(ctx, -54, 4, [[0, "#bae6fd"], [0.5, "#0284c7"], [1, "#082f49"]]), INK, 2.6);
  });

  // Хвостовой веер из ледяных перьев-пик
  parts.tail = bakePart(66, 74, 33, 12, (ctx) => {
    [[-16, 46], [0, 58], [16, 46]].forEach(([tx, ty], i) => {
      inkShape(ctx, (c) => {
        c.moveTo(-6 + i * 6, -4); c.lineTo(tx - 7, ty - 16); c.lineTo(tx, ty); c.lineTo(tx + 7, ty - 16); c.closePath();
      }, gradV(ctx, -4, ty, [[0, "#155e75"], [0.55, "#22d3ee"], [1, "#ecfeff"]]), INK, 2.1);
    });
  });

  // Бритвенные птичьи лапы-когти гарпии из голубого льда!
  parts.talonL = bakePart(54, 68, 28, 12, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-6, -6); c.lineTo(8, -6); c.lineTo(4, 24); c.lineTo(-10, 32); c.lineTo(-14, 14); c.closePath();
    }, gradV(ctx, -6, 34, [[0, "#38bdf8"], [1, "#0c4a6e"]]), INK, 2.4);
    [[-12, 30, -24, 48], [-4, 32, -8, 54], [4, 28, 10, 48]].forEach(([x0, y0, x1, y1]) => {
      inkShape(ctx, (c) => {
        c.moveTo(x0 - 2, y0 - 2); c.quadraticCurveTo((x0 + x1) * 0.5 - 3, (y0 + y1) * 0.5, x1, y1);
        c.lineTo(x0 + 3, y0 + 1); c.closePath();
      }, "#ecfeff", INK, 1.6);
    });
  });

  parts.talonR = bakePart(54, 68, 26, 12, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(6, -6); c.lineTo(-8, -6); c.lineTo(-4, 24); c.lineTo(10, 32); c.lineTo(14, 14); c.closePath();
    }, gradV(ctx, -6, 34, [[0, "#0284c7"], [1, "#082f49"]]), INK, 2.4);
    [[12, 30, 24, 48], [4, 32, 8, 54], [-4, 28, -10, 48]].forEach(([x0, y0, x1, y1]) => {
      inkShape(ctx, (c) => {
        c.moveTo(x0 - 3, y0 + 1); c.quadraticCurveTo((x0 + x1) * 0.5 + 3, (y0 + y1) * 0.5, x1, y1);
        c.lineTo(x0 + 2, y0 - 2); c.closePath();
      }, "#cffafe", INK, 1.6);
    });
  });

  // Грациозный бронированный хрустальный торс с сияющей призмой в груди
  parts.torso = bakePart(82, 88, 41, 44, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-20, -32); c.quadraticCurveTo(0, -40, 20, -32);
      c.bezierCurveTo(28, -12, 22, 16, 12, 34);
      c.lineTo(0, 40); c.lineTo(-12, 34);
      c.bezierCurveTo(-22, 16, -28, -12, -20, -32); c.closePath();
    }, gradL(ctx, -26, -36, 26, 38, [
      [0, "#e0f2fe"], [0.35, "#38bdf8"], [0.75, "#155e75"], [1, "#082032"]
    ]), INK, 2.9);

    // Воротник из острых хрустальных лепестков
    inkShape(ctx, (c) => {
      c.moveTo(-26, -24); c.lineTo(-14, -36); c.lineTo(0, -24); c.lineTo(14, -36); c.lineTo(26, -24);
      c.lineTo(14, -14); c.lineTo(0, -8); c.lineTo(-14, -14); c.closePath();
    }, "#a5f3fc", INK, 2.0);

    // Сияющий кристальный ромб-сердце в груди
    inkShape(ctx, (c) => {
      c.moveTo(0, -14); c.lineTo(11, 2); c.lineTo(0, 18); c.lineTo(-11, 2); c.closePath();
    }, gradV(ctx, -14, 18, [[0, "#ffffff"], [0.5, "#67e8f9"], [1, "#0284c7"]]), INK, 1.8);

    drawInkHatch(ctx, [[10, 4, 20, 10], [8, 16, 17, 22], [-18, 6, -10, 12]], "rgba(6, 14, 26, 0.65)", 1.3);
    drawRimStroke(ctx, (c) => { c.moveTo(-22, -22); c.bezierCurveTo(-24, -4, -18, 16, -10, 32); }, "rgba(255, 255, 255, 0.78)", 1.6);
  });

  // Аристократическая хищная голова гарпии в хрустальной маске-короне с острым клювом!
  parts.head = bakePart(76, 84, 38, 52, (ctx) => {
    // Острый хрустальный гребень-тиара
    inkShape(ctx, (c) => {
      c.moveTo(-22, -16); c.lineTo(-32, -40); c.lineTo(-12, -28);
      c.lineTo(0, -50); c.lineTo(12, -28); c.lineTo(32, -40); c.lineTo(22, -16);
      c.closePath();
    }, gradV(ctx, -50, -16, [[0, "#ffffff"], [0.5, "#67e8f9"], [1, "#0284c7"]]), INK, 2.2);

    // Гладкое ледяное лицо-маска
    inkShape(ctx, (c) => {
      c.moveTo(-18, -16); c.quadraticCurveTo(0, -32, 18, -16);
      c.bezierCurveTo(22, 0, 14, 16, 0, 22);
      c.bezierCurveTo(-14, 16, -22, 0, -18, -16); c.closePath();
    }, gradL(ctx, -20, -28, 20, 22, [[0, "#f0f9ff"], [0.55, "#7dd3fc"], [1, "#1e3a8a"]]), INK, 2.7);

    // Глубокая чёрная тень глазниц хищной птицы
    inkShape(ctx, (c) => {
      c.moveTo(-16, -8); c.quadraticCurveTo(-8, -16, -1, -7); c.quadraticCurveTo(-8, 1, -16, -3); c.closePath();
      c.moveTo(16, -8); c.quadraticCurveTo(8, -16, 1, -7); c.quadraticCurveTo(8, 1, 16, -3); c.closePath();
    }, "#040814", null);

    // Острый изогнутый хищный клюв-маска
    inkShape(ctx, (c) => {
      c.moveTo(-6, -2); c.lineTo(6, -2); c.lineTo(2, 14); c.lineTo(0, 22); c.lineTo(-4, 12); c.closePath();
    }, gradV(ctx, -2, 22, [[0, "#e0f2fe"], [1, "#0284c7"]]), INK, 2.0);
  });

  return {
    shadowRx: 58,
    shadowRy: 11,
    auraY: -92,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const flap = Math.sin(t * 5.8);
      const hover = Math.cos(t * 5.8 - 0.5) * 7.5;
      const recoil = Math.min(1, knockback / 16);

      const hx = -strike * 32 + windup * 16 + recoil * 16;
      const hy = -92 + hover - windup * 16 + strike * 16 + death * 68;
      const hRot = -0.05 - strike * 0.28 + windup * 0.22 + recoil * 0.28 + death * 0.9;

      withBone(ctx, hx, hy, hRot, 1, 1, () => {
        // 1. Хрустальный хвостовой веер
        withBone(ctx, 2, 26, Math.sin(t * 3.4) * 0.1 + strike * 0.25, 1, 1, () => {
          drawPart(ctx, parts.tail, hitFlash);
        });

        // 2. Дальнее и ближнее хрустальные крылья (стремительный птичий взмах!)
        const wingRRot = -0.18 - flap * 0.48 - windup * 0.5 + strike * 0.62;
        const wingLRot = 0.18 + flap * 0.52 + windup * 0.55 - strike * 0.68;
        withBone(ctx, 14, -18, wingRRot, 0.98, 1 - Math.abs(flap) * 0.14, () => drawPart(ctx, parts.wingR, hitFlash));
        withBone(ctx, -14, -18, wingLRot, 1.02, 1 - Math.abs(flap) * 0.14, () => drawPart(ctx, parts.wingL, hitFlash));

        // 3. Хищные лапы-когти (выбрасываются вперёд в пикирующем ударе!)
        const talonKick = -0.1 + Math.sin(t * 4.2) * 0.08 - windup * 0.35 + strike * 0.95;
        withBone(ctx, -10, 22, talonKick, 1, 1, () => drawPart(ctx, parts.talonL, hitFlash));
        withBone(ctx, 10, 22, -talonKick * 0.7 + strike * 0.45, 1, 1, () => drawPart(ctx, parts.talonR, hitFlash));

        // 4. Торс
        drawPart(ctx, parts.torso, hitFlash);

        if (death < 0.7) {
          drawGlowEye(ctx, 0, 2, 4.2 + Math.sin(t * 6.0) * 0.9, "#67e8f9", "#ffffff", 0.85 * (1 - death));
        }

        // 5. Голова с горящими ледяными глазами
        withBone(ctx, -2, -36, Math.sin(t * 3.2) * 0.06 - windup * 0.22 + strike * 0.22 + recoil * 0.3, 1, 1, () => {
          drawPart(ctx, parts.head, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            const ec = strike > 0.15 ? "#f43f5e" : "#22d3ee";
            drawGlowEye(ctx, -7.5, -7, 2.8 + strike * 0.9, ec, "#ffffff", ea);
            drawGlowEye(ctx, 7.5, -7, 2.8 + strike * 0.9, ec, "#ffffff", ea);
          }
        });
      });

      // Тройной хрустальный росчерк пикирующей гарпии
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.18;
        ctx.lineCap = "round";
        for (let k = -1; k <= 1; k++) {
          ctx.strokeStyle = k === 0 ? "#ffffff" : "#67e8f9";
          ctx.lineWidth = (4.2 - Math.abs(k) * 0.9) * strike;
          ctx.beginPath();
          ctx.arc(hx - 40 + k * 9, hy + 8 + k * 7, 50, Math.PI * 0.58, Math.PI * 1.38);
          ctx.stroke();
        }
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
