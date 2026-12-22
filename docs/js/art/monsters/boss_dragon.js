import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Колоссальное левое драконье крыло с багровой перепонкой, золотыми прожилками и шипами!
  parts.wingL = bakePart(154, 142, 140, 92, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(0, 0);
      c.bezierCurveTo(-28, -58, -82, -84, -134, -74);
      c.bezierCurveTo(-120, -32, -104, 6, -106, 40);
      c.quadraticCurveTo(-82, 16, -64, 34);
      c.quadraticCurveTo(-44, 12, -24, 30);
      c.quadraticCurveTo(-10, 10, 0, 0);
      c.closePath();
    }, gradL(ctx, -134, -74, 0, 34, [
      [0, "#b91c1c"], [0.38, "#7f1d1d"], [0.75, "#450a0a"], [1, "#1a0405"]
    ]), INK, 3.1);

    // Мощный костяной каркас крыла и роговой коготь на сгибе
    ctx.strokeStyle = "#290c0e"; ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-42, -62, -130, -72); ctx.stroke();

    ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
    [[-128, -70], [-104, 34], [-64, 30], [-24, 24]].forEach(([ex, ey]) => {
      ctx.beginPath(); ctx.moveTo(-22, -30); ctx.quadraticCurveTo((ex - 22) * 0.5, (ey - 30) * 0.5 - 10, ex, ey); ctx.stroke();
    });

    // Горящие лавовые жилы по перепонке
    ctx.strokeStyle = "rgba(251, 146, 60, 0.58)"; ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-42, -46); ctx.lineTo(-96, -14);
    ctx.moveTo(-34, -26); ctx.lineTo(-74, 10);
    ctx.moveTo(-24, -12); ctx.lineTo(-42, 14);
    ctx.stroke();

    inkShape(ctx, (c) => { c.moveTo(-60, -60); c.lineTo(-70, -84); c.lineTo(-48, -64); c.closePath(); }, "#fef3c7", INK, 2.0);
    drawRimStroke(ctx, (c) => { c.moveTo(-4, -4); c.bezierCurveTo(-34, -56, -84, -82, -132, -72); }, "rgba(254, 215, 170, 0.65)", 1.9);
  });

  // Правое колоссальное драконье крыло
  parts.wingR = bakePart(154, 142, 14, 92, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(0, 0);
      c.bezierCurveTo(28, -58, 82, -84, 134, -74);
      c.bezierCurveTo(120, -32, 104, 6, 106, 40);
      c.quadraticCurveTo(82, 16, 64, 34);
      c.quadraticCurveTo(44, 12, 24, 30);
      c.quadraticCurveTo(10, 10, 0, 0);
      c.closePath();
    }, gradL(ctx, 134, -74, 0, 34, [
      [0, "#991b1b"], [0.42, "#5c1111"], [0.8, "#2e0708"], [1, "#120304"]
    ]), INK, 3.1);

    ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
    [[128, -70], [104, 34], [64, 30], [24, 24]].forEach(([ex, ey]) => {
      ctx.beginPath(); ctx.moveTo(22, -30); ctx.quadraticCurveTo((ex + 22) * 0.5, (ey - 30) * 0.5 - 10, ex, ey); ctx.stroke();
    });
    inkShape(ctx, (c) => { c.moveTo(60, -60); c.lineTo(70, -84); c.lineTo(48, -64); c.closePath(); }, "#e2d6bc", INK, 1.9);
  });

  // Мощные задние драконьи лапы с чёрными обсидиановыми когтями
  parts.hindLegs = bakePart(126, 66, 63, 14, (ctx) => {
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 14, -8); c.bezierCurveTo(s * 42, -6, s * 48, 22, s * 46, 40);
        c.lineTo(s * 16, 42); c.bezierCurveTo(s * 18, 24, s * 16, 10, s * 10, 0); c.closePath();
      }, gradV(ctx, -8, 42, [[0, "#991b1b"], [0.55, "#450a0a"], [1, "#180405"]]), INK, 2.9);
      [[-8, 9], [2, 11], [12, 8]].forEach(([dx, dy]) => {
        const bx = s * 30 + dx * s;
        inkShape(ctx, (c) => { c.moveTo(bx, 38); c.lineTo(bx + 6 * s, 40 + dy); c.lineTo(bx - 4 * s, 41); c.closePath(); }, "#fef3c7", INK, 1.6);
      });
    }
  });

  // Бронированный чешуйчатый торс Алого Дракона с раскалённым горнилом в груди!
  parts.torso = bakePart(142, 128, 71, 68, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-44, 18);
      c.bezierCurveTo(-56, -14, -44, -56, -10, -60);
      c.quadraticCurveTo(10, -64, 34, -44);
      c.bezierCurveTo(54, -22, 54, 16, 36, 40);
      c.bezierCurveTo(18, 54, -18, 54, -36, 40);
      c.closePath();
    }, gradL(ctx, -50, -56, 52, 48, [
      [0, "#dc2626"], [0.38, "#991b1b"], [0.74, "#450a0a"], [1, "#180405"]
    ]), INK, 3.4);

    // Золотисто-янтарные бронированные брюшные пластины (раскалённые снизу!)
    inkShape(ctx, (c) => {
      c.moveTo(-30, -34); c.quadraticCurveTo(0, -44, 24, -28);
      c.bezierCurveTo(26, 8, 18, 36, -2, 46);
      c.bezierCurveTo(-24, 38, -36, 10, -30, -34); c.closePath();
    }, gradV(ctx, -40, 46, [[0, "#fbbf24"], [0.45, "#f97316"], [0.85, "#b91c1c"], [1, "#450a0a"]]), INK, 2.4);

    // Чёрные сегментные швы между брюшными щитками + тлеющие щели жара!
    for (let py = -22; py <= 32; py += 13) {
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-28, py); ctx.quadraticCurveTo(-2, py + 7, 22, py); ctx.stroke();
      ctx.strokeStyle = "rgba(254, 240, 138, 0.55)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-22, py + 2); ctx.quadraticCurveTo(-2, py + 8, 16, py + 2); ctx.stroke();
    }

    // Острые обсидиановые спинные гребни-шипы вдоль хребта
    [[20, -46, 36, -60, 34, -36], [36, -28, 54, -38, 44, -14], [42, -4, 58, -10, 46, 12]].forEach(([a, b, c2, d2, e, f]) => {
      inkShape(ctx, (c) => { c.moveTo(a, b); c.lineTo(c2, d2); c.lineTo(e, f); c.closePath(); }, "#1c1917", INK, 2.0);
    });

    drawInkHatch(ctx, [[-44, -12, -32, -6], [-42, 4, -30, 10], [26, -14, 42, -8], [26, 2, 42, 8]], "rgba(6,4,10,0.74)", 1.5);
    drawRimStroke(ctx, (c) => { c.moveTo(-46, -18); c.bezierCurveTo(-48, -42, -26, -58, 12, -56); }, "rgba(254, 215, 170, 0.62)", 1.9);
  });

  // Могучие передние когтистые лапы Алого Дракона
  parts.clawArm = bakePart(72, 92, 26, 16, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-10, -10); c.bezierCurveTo(14, -10, 24, 14, 16, 40);
      c.bezierCurveTo(18, 54, 8, 64, -8, 62);
      c.bezierCurveTo(-20, 60, -22, 44, -14, 30);
      c.closePath();
    }, gradV(ctx, -10, 64, [[0, "#dc2626"], [0.55, "#7f1d1d"], [1, "#290708"]]), INK, 2.8);
    [[-16, 56, -28, 70], [-6, 61, -12, 75], [4, 60, 6, 74], [12, 56, 18, 68]].forEach(([x0, y0, x1, y1]) => {
      inkShape(ctx, (c) => { c.moveTo(x0 - 2, y0 - 2); c.lineTo(x1, y1); c.lineTo(x0 + 3, y0 + 1); c.closePath(); }, "#fef3c7", INK, 1.6);
    });
    drawInkHatch(ctx, [[-10, 6, 10, 10], [-10, 20, 10, 24]], "rgba(6,4,10,0.72)", 1.4);
  });

  // Изогнутая бронированная драконья шея
  parts.neck = bakePart(72, 74, 38, 58, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-18, 10); c.bezierCurveTo(-26, -18, -22, -42, -4, -52);
      c.lineTo(22, -46); c.bezierCurveTo(28, -22, 24, 2, 16, 14); c.closePath();
    }, gradL(ctx, -24, -50, 26, 12, [[0, "#dc2626"], [0.5, "#7f1d1d"], [1, "#290708"]]), INK, 2.9);
    // Золотые шейные пластины спереди
    for (let ny = -40; ny <= 2; ny += 12) {
      inkShape(ctx, (c) => { c.moveTo(-20, ny); c.quadraticCurveTo(-8, ny + 5, 4, ny); c.lineTo(2, ny + 7); c.quadraticCurveTo(-8, ny + 11, -18, ny + 7); c.closePath(); }, "#f59e0b", INK, 1.6);
    }
    // Шипы на загривке
    [[14, -44, 30, -54, 24, -32], [20, -24, 36, -32, 26, -10]].forEach(([a, b, c2, d2, e, f]) => {
      inkShape(ctx, (c) => { c.moveTo(a, b); c.lineTo(c2, d2); c.lineTo(e, f); c.closePath(); }, "#1c1917", INK, 1.8);
    });
  });

  // Царственный рогатый череп Алого Дракона (корона из 4 рогов, яростный оскал и дым из ноздрей!)
  parts.headUpper = bakePart(132, 98, 82, 58, (ctx) => {
    // 2 гигантских загнутых королевских рога + 2 боковых шипа
    inkShape(ctx, (c) => {
      c.moveTo(10, -24); c.bezierCurveTo(28, -46, 46, -58, 50, -44);
      c.bezierCurveTo(40, -30, 28, -20, 18, -14); c.closePath();
      c.moveTo(-4, -26); c.bezierCurveTo(10, -48, 24, -58, 30, -48);
      c.bezierCurveTo(20, -34, 12, -24, 4, -18); c.closePath();
    }, gradV(ctx, -58, -14, [[0, "#fef3c7"], [0.45, "#a8a29e"], [1, "#1c1917"]]), INK, 2.6);

    // Мощный бронированный драконий череп и хищная морда
    inkShape(ctx, (c) => {
      c.moveTo(26, -16);
      c.bezierCurveTo(12, -38, -22, -34, -42, -14);
      c.lineTo(-68, -6); c.lineTo(-76, 4); c.lineTo(-68, 14);
      c.lineTo(-26, 12); c.lineTo(18, 16);
      c.bezierCurveTo(34, 12, 38, -4, 26, -16); c.closePath();
    }, gradL(ctx, -76, -32, 32, 16, [
      [0, "#ef4444"], [0.42, "#991b1b"], [0.82, "#450a0a"], [1, "#180405"]
    ]), INK, 3.2);

    // Золотой роговой гребень над носом и бровью
    inkShape(ctx, (c) => {
      c.moveTo(-66, -6); c.lineTo(-74, -16); c.lineTo(-56, -9); c.closePath();
    }, "#f59e0b", INK, 1.9);

    // Глубокий чёрный провал глазницы
    inkShape(ctx, (c) => {
      c.moveTo(-30, -12); c.quadraticCurveTo(-14, -26, 8, -12);
      c.quadraticCurveTo(-8, 4, -28, -2); c.closePath();
    }, "#050203", null);

    // Бритвенные драконьи клыки сверху
    inkShape(ctx, (c) => {
      c.moveTo(-64, 13); c.lineTo(-67, 27); c.lineTo(-57, 13);
      c.moveTo(-48, 12); c.lineTo(-48, 23); c.lineTo(-41, 12);
      c.moveTo(-34, 12); c.lineTo(-32, 21); c.lineTo(-26, 12);
      c.moveTo(-20, 12); c.lineTo(-17, 20); c.lineTo(-12, 12);
    }, "#fff8dc", INK, 1.7);

    // Пылающая ноздря и чешуйчатая штриховка
    ctx.fillStyle = "#fde047";
    ctx.beginPath(); ctx.ellipse(-66, 2, 3.4, 2.2, -0.2, 0, Math.PI * 2); ctx.fill();
    drawInkHatch(ctx, [[-12, -26, 6, -22], [6, -12, 22, -6], [-52, 0, -38, -2]], "rgba(6,4,10,0.74)", 1.35);
    drawRimStroke(ctx, (c) => { c.moveTo(-66, -6); c.lineTo(-42, -14); c.quadraticCurveTo(-16, -34, 14, -28); }, "rgba(254, 215, 170, 0.65)", 1.8);
  });

  // Нижняя ревущая огненная челюсть Алого Дракона (внутри пылает глотка!)
  parts.jaw = bakePart(82, 46, 58, 16, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(10, -4); c.lineTo(-54, -2);
      c.quadraticCurveTo(-48, 16, -20, 20); c.quadraticCurveTo(8, 20, 14, 2); c.closePath();
    }, gradV(ctx, -4, 20, [[0, "#f97316"], [0.42, "#7f1d1d"], [1, "#1c0506"]]), INK, 2.7);
    // Подбородочные шипы
    inkShape(ctx, (c) => {
      c.moveTo(-44, 14); c.lineTo(-50, 24); c.lineTo(-36, 17); c.closePath();
      c.moveTo(-28, 18); c.lineTo(-30, 28); c.lineTo(-20, 19); c.closePath();
    }, "#fef3c7", INK, 1.5);
    // Нижние клыки
    inkShape(ctx, (c) => {
      c.moveTo(-50, -2); c.lineTo(-52, -14); c.lineTo(-43, -2);
      c.moveTo(-36, -2); c.lineTo(-35, -11); c.lineTo(-29, -2);
      c.moveTo(-22, -2); c.lineTo(-20, -10); c.lineTo(-15, -2);
    }, "#fff8dc", INK, 1.5);
  });

  return {
    shadowRx: 78,
    shadowRy: 16,
    auraY: -86,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const breath = Math.sin(t * 2.4);
      const flap = Math.sin(t * 3.2);
      const recoil = Math.min(1, knockback / 16);

      const dx = -strike * 28 + windup * 14 + recoil * 15;
      const dy = -68 + breath * 3.4 - windup * 8 + strike * 6 + death * 48;
      const dRot = -strike * 0.22 + windup * 0.16 + recoil * 0.2 + death * 0.72;

      // 1. Огромный шипастый драконий хвост (извивается за спиной)
      ctx.save();
      const tx0 = dx + 38, ty0 = dy + 28;
      const w1 = Math.sin(t * 2.9) * 18 + strike * 20;
      const w2 = Math.cos(t * 2.9 - 1.0) * 24;
      const tx1 = tx0 + 30, ty1 = ty0 + 20 + w1 * 0.4;
      const tx2 = tx0 + 62, ty2 = ty0 - 8 + w2 * 0.6;
      const tx3 = tx0 + 70 + w1 * 0.25, ty3 = ty0 - 54 + w2 * 0.35;

      ctx.lineCap = "round";
      ctx.strokeStyle = INK; ctx.lineWidth = 18;
      ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.bezierCurveTo(tx1, ty1, tx2, ty2, tx3, ty3); ctx.stroke();
      ctx.strokeStyle = "#991b1b"; ctx.lineWidth = 11.5;
      ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.bezierCurveTo(tx1, ty1, tx2, ty2, tx3, ty3); ctx.stroke();
      ctx.strokeStyle = "rgba(251, 146, 60, 0.45)"; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(tx0, ty0 - 3); ctx.bezierCurveTo(tx1, ty1 - 3, tx2, ty2 - 3, tx3, ty3 - 3); ctx.stroke();
      // Костяная булава-навершие на хвосте
      inkShape(ctx, (c) => {
        c.moveTo(tx3 - 7, ty3 + 2); c.lineTo(tx3 + 14, ty3 - 16); c.lineTo(tx3 + 8, ty3 + 11); c.closePath();
      }, "#f59e0b", INK, 2.2);
      ctx.restore();

      // 2. Мощные задние лапы на плитах Кузни
      withBone(ctx, dx * 0.36, -40 + death * 24, death * 0.3, 1, 1 - breath * 0.015, () => {
        drawPart(ctx, parts.hindLegs, hitFlash);
      });

      // 3. Главный корпус Алого Дракона
      withBone(ctx, dx, dy, dRot, 1 + breath * 0.022, 1 - breath * 0.02, () => {
        // Оба колоссальных крыла за спиной (широкий властный взмах!)
        const wingRRot = -0.14 - flap * 0.28 - windup * 0.42 + strike * 0.48;
        const wingLRot = 0.14 + flap * 0.32 + windup * 0.46 - strike * 0.52;
        withBone(ctx, 20, -34, wingRRot, 1, 1 - Math.abs(flap) * 0.08, () => drawPart(ctx, parts.wingR, hitFlash));
        withBone(ctx, -18, -34, wingLRot, 1.04, 1 - Math.abs(flap) * 0.08, () => drawPart(ctx, parts.wingL, hitFlash));

        // Дальняя передняя лапа
        withBone(ctx, 32, 0, -0.08 + breath * 0.08 + strike * 0.42, 0.94, 0.94, () => {
          drawPart(ctx, parts.clawArm, hitFlash);
        });

        // Бронированный торс с раскалённым горнилом в груди
        drawPart(ctx, parts.torso, hitFlash);

        // Внутренний жар в груди дракона
        if (death < 0.7) {
          drawGlowEye(ctx, -4, -4, 6.5 + Math.sin(t * 5.2) * 1.6 + windup * 3.0 + strike * 3.5, "#f97316", "#fef08a", 0.75 * (1 - death));
        }

        // Изогнутая шея -> Царственный рогатый череп + Огненная пасть!
        const neckRot = -0.04 + Math.sin(t * 2.4 - 0.6) * 0.06 + windup * 0.28 - strike * 0.24 + recoil * 0.25;
        withBone(ctx, -14, -44, neckRot, 1, 1, () => {
          drawPart(ctx, parts.neck, hitFlash);

          const headRot = -0.05 + Math.sin(t * 2.4 - 1.1) * 0.06 - windup * 0.36 + strike * 0.22 + recoil * 0.32;
          withBone(ctx, -4, -44, headRot, 1, 1, () => {
            const jawOpen = 0.16 + Math.max(0, breath) * 0.1 + windup * 0.42 + strike * 0.65 + recoil * 0.4;
            withBone(ctx, -6, 12, -jawOpen, 1, 1, () => {
              drawPart(ctx, parts.jaw, hitFlash);
            });
            drawPart(ctx, parts.headUpper, hitFlash);

            if (death < 0.7) {
              const ea = Math.max(0, 1 - death * 1.4);
              // Пылающий золотой глаз дракона
              drawGlowEye(ctx, -14, -10, 4.2 + strike * 1.2, "#fbbf24", "#ffffff", ea);

              // Раскалённый жар из глотки на замахе и конус драконьего пламени на атаке!
              if (windup > 0.15) {
                drawGlowEye(ctx, -50, 10, 5.5 + windup * 6.5, "#f97316", "#fef9c3", 0.92 * ea);
              }
              if (strike > 0.12) {
                ctx.save();
                ctx.globalAlpha = Math.min(0.95, strike * 1.2) * ea;
                const flLen = 58 + strike * 52;
                const flG = gradL(ctx, -46, 12, -46 - flLen, 26, [
                  [0, "#ffffff"], [0.25, "#fef08a"], [0.6, "#f97316"], [1, "rgba(220,38,38,0)"]
                ]);
                ctx.fillStyle = flG;
                ctx.beginPath();
                ctx.moveTo(-44, 6);
                ctx.quadraticCurveTo(-46 - flLen * 0.5, -14 - strike * 12, -46 - flLen, 18);
                ctx.quadraticCurveTo(-46 - flLen * 0.5, 42 + strike * 14, -44, 18);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
              }
            }
          });
        });

        // Ближняя боевая когтистая лапа
        withBone(ctx, -32, 0, 0.12 + breath * 0.08 - windup * 0.65 + strike * 0.92 + recoil * 0.3, 1.04, 1.04, () => {
          drawPart(ctx, parts.clawArm, hitFlash);
        });
      });

      // Испепеляющая дуга тройного натиска Алого Дракона
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.15;
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 9.5 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(dx - 52, dy - 18, 72, Math.PI * 0.55, Math.PI * 1.48);
        ctx.stroke();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 4.0 * strike;
        ctx.beginPath();
        ctx.arc(dx - 58, dy - 18, 64, Math.PI * 0.62, Math.PI * 1.42);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
