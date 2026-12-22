import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Левое широкое кожистое крыло с пепельной мембраной, костяными спицами и тлеющими прожогами!
  parts.wingL = bakePart(126, 114, 114, 72, (ctx) => {
    // Обожжённая перепонка с рваным нижним краем
    inkShape(ctx, (c) => {
      c.moveTo(0, 0);
      c.bezierCurveTo(-24, -44, -68, -64, -108, -56);
      c.bezierCurveTo(-96, -24, -84, 4, -86, 30);
      c.quadraticCurveTo(-66, 12, -52, 26);
      c.quadraticCurveTo(-36, 6, -20, 22);
      c.quadraticCurveTo(-8, 6, 0, 0);
      c.closePath();
    }, gradL(ctx, -108, -56, 0, 22, [
      [0, "#57534e"], [0.45, "#292524"], [0.78, "#7f1d1d"], [1, "#1c0909"]
    ]), INK, 2.8);

    // Костяные крыловые спицы + верхний коготь-крюк
    ctx.strokeStyle = "#44403c"; ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-34, -48, -104, -55);
    ctx.stroke();

    ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    [[-102, -54], [-84, 24], [-52, 22], [-20, 18]].forEach(([ex, ey]) => {
      ctx.beginPath(); ctx.moveTo(-18, -24); ctx.quadraticCurveTo((ex - 18) * 0.5, (ey - 24) * 0.5 - 8, ex, ey); ctx.stroke();
    });

    // Тлеющие угольные прожилки на перепонке
    ctx.strokeStyle = "rgba(249, 115, 22, 0.55)"; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-36, -34); ctx.lineTo(-76, -12);
    ctx.moveTo(-26, -18); ctx.lineTo(-56, 4);
    ctx.stroke();

    // Коготь на сгибе крыла
    inkShape(ctx, (c) => { c.moveTo(-48, -46); c.lineTo(-56, -64); c.lineTo(-38, -50); c.closePath(); }, "#e2d6bc", INK, 1.8);
    drawRimStroke(ctx, (c) => { c.moveTo(-4, -4); c.bezierCurveTo(-28, -44, -68, -62, -106, -54); }, "rgba(255, 196, 128, 0.55)", 1.7);
  });

  // Правое (дальнее) крыло
  parts.wingR = bakePart(126, 114, 12, 72, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(0, 0);
      c.bezierCurveTo(24, -44, 68, -64, 108, -56);
      c.bezierCurveTo(96, -24, 84, 4, 86, 30);
      c.quadraticCurveTo(66, 12, 52, 26);
      c.quadraticCurveTo(36, 6, 20, 22);
      c.quadraticCurveTo(8, 6, 0, 0);
      c.closePath();
    }, gradL(ctx, 108, -56, 0, 22, [
      [0, "#44403c"], [0.45, "#1c1917"], [0.8, "#5c1111"], [1, "#120606"]
    ]), INK, 2.8);

    ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    [[102, -54], [84, 24], [52, 22], [20, 18]].forEach(([ex, ey]) => {
      ctx.beginPath(); ctx.moveTo(18, -24); ctx.quadraticCurveTo((ex + 18) * 0.5, (ey - 24) * 0.5 - 8, ex, ey); ctx.stroke();
    });
    inkShape(ctx, (c) => { c.moveTo(48, -46); c.lineTo(56, -64); c.lineTo(38, -50); c.closePath(); }, "#cfc2a6", INK, 1.7);
  });

  // Хищные когтистые лапы виверна
  parts.talons = bakePart(88, 62, 44, 14, (ctx) => {
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 10, -6); c.bezierCurveTo(s * 24, 4, s * 28, 22, s * 18, 34);
        c.lineTo(s * 8, 30); c.bezierCurveTo(s * 14, 18, s * 12, 8, s * 4, 2); c.closePath();
      }, gradV(ctx, -6, 36, [[0, "#57534e"], [1, "#1c1917"]]), INK, 2.4);
      // 3 изогнутых когтя на лапе
      [[-4, 10], [4, 13], [11, 8]].forEach(([dx, dy]) => {
        const bx = s * 14 + dx * s * 0.5;
        inkShape(ctx, (c) => { c.moveTo(bx, 30); c.lineTo(bx + dx * s * 0.9, 32 + dy); c.lineTo(bx + 3 * s, 33); c.closePath(); }, "#f2e5c4", INK, 1.4);
      });
    }
  });

  // Поджарый чешуйчатый корпус пепельного виверна с тлеющей грудной чешуёй
  parts.body = bakePart(92, 92, 46, 48, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-26, -14);
      c.bezierCurveTo(-30, -36, 10, -40, 28, -22);
      c.bezierCurveTo(40, -4, 34, 24, 12, 34);
      c.bezierCurveTo(-12, 40, -32, 22, -26, -14);
      c.closePath();
    }, gradL(ctx, -30, -34, 34, 36, [
      [0, "#78716c"], [0.42, "#3d3835"], [0.78, "#1c1917"], [1, "#0a0808"]
    ]), INK, 3.0);

    // Пластинчатое огненно-янтарное брюхо
    inkShape(ctx, (c) => {
      c.moveTo(-24, -10); c.quadraticCurveTo(-8, -20, 8, -8);
      c.bezierCurveTo(6, 16, -6, 28, -18, 26);
      c.bezierCurveTo(-28, 16, -28, 2, -24, -10); c.closePath();
    }, gradV(ctx, -18, 28, [[0, "#fb923c"], [0.55, "#b91c1c"], [1, "#450a0a"]]), INK, 2.0);
    drawInkHatch(ctx, [[-23, -2, 3, 2], [-22, 7, 1, 11], [-19, 16, -3, 19]], "rgba(8,4,4,0.75)", 1.5);

    // Спинной гребень шипов
    [[14, -30, 26, -42, 24, -22], [26, -16, 40, -24, 32, -6], [30, 0, 42, -4, 32, 12]].forEach(([a, b, c2, d2, e, f]) => {
      inkShape(ctx, (c) => { c.moveTo(a, b); c.lineTo(c2, d2); c.lineTo(e, f); c.closePath(); }, "#dc2626", INK, 1.7);
    });
    drawRimStroke(ctx, (c) => { c.moveTo(-24, -16); c.bezierCurveTo(-24, -34, 4, -38, 24, -24); }, "rgba(255, 196, 130, 0.48)", 1.6);
  });

  // Вытянутая рогатая башка виверна с дымящимися ноздрями и острыми клыками
  parts.headUpper = bakePart(110, 76, 68, 46, (ctx) => {
    // Два загнутых назад пепельных рога
    inkShape(ctx, (c) => {
      c.moveTo(10, -20); c.bezierCurveTo(24, -36, 36, -42, 40, -34);
      c.bezierCurveTo(32, -24, 24, -16, 16, -12); c.closePath();
      c.moveTo(-2, -22); c.bezierCurveTo(8, -38, 18, -44, 24, -38);
      c.bezierCurveTo(16, -28, 10, -20, 4, -16); c.closePath();
    }, gradV(ctx, -44, -12, [[0, "#f2e6ca"], [0.55, "#78716c"], [1, "#1c1917"]]), INK, 2.2);

    // Хищный вытянутый драконий череп
    inkShape(ctx, (c) => {
      c.moveTo(22, -14);
      c.bezierCurveTo(8, -32, -18, -28, -36, -12);
      c.lineTo(-58, -4); c.lineTo(-64, 4); c.lineTo(-56, 12);
      c.lineTo(-22, 10); c.lineTo(14, 14);
      c.bezierCurveTo(26, 10, 30, -4, 22, -14); c.closePath();
    }, gradL(ctx, -64, -24, 26, 14, [[0, "#78716c"], [0.45, "#44403c"], [0.85, "#1c1917"], [1, "#0a0808"]]), INK, 2.9);

    // Чёрный провал глазницы под острым надбровным рогом
    inkShape(ctx, (c) => {
      c.moveTo(-26, -10); c.quadraticCurveTo(-12, -22, 4, -10);
      c.quadraticCurveTo(-8, 2, -24, -2); c.closePath();
    }, "#060306", null);

    // Верхний ряд острых клыков
    inkShape(ctx, (c) => {
      c.moveTo(-54, 11); c.lineTo(-56, 22); c.lineTo(-48, 11);
      c.moveTo(-40, 10); c.lineTo(-40, 19); c.lineTo(-34, 10);
      c.moveTo(-28, 10); c.lineTo(-26, 18); c.lineTo(-21, 10);
    }, "#fef3c7", INK, 1.5);

    // Тлеющая ноздря и штриховка чешуи
    ctx.fillStyle = "#f97316";
    ctx.beginPath(); ctx.ellipse(-56, 1, 2.8, 1.8, -0.2, 0, Math.PI * 2); ctx.fill();
    drawInkHatch(ctx, [[-10, -22, 6, -18], [4, -10, 18, -6], [-44, 0, -32, -2]], "rgba(6,4,10,0.7)", 1.25);
    drawRimStroke(ctx, (c) => { c.moveTo(-56, -4); c.lineTo(-36, -12); c.quadraticCurveTo(-14, -28, 12, -24); }, "rgba(255, 196, 128, 0.56)", 1.6);
  });

  // Подвижная нижняя огненная челюсть виверна
  parts.jaw = bakePart(72, 40, 52, 14, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(8, -4); c.lineTo(-46, -2);
      c.quadraticCurveTo(-42, 14, -18, 16); c.quadraticCurveTo(6, 16, 12, 2); c.closePath();
    }, gradV(ctx, -4, 16, [[0, "#dc2626"], [0.45, "#44403c"], [1, "#141210"]]), INK, 2.5);
    inkShape(ctx, (c) => {
      c.moveTo(-42, -2); c.lineTo(-44, -11); c.lineTo(-36, -2);
      c.moveTo(-30, -2); c.lineTo(-29, -9); c.lineTo(-24, -2);
    }, "#fef3c7", INK, 1.4);
  });

  return {
    shadowRx: 64,
    shadowRy: 12,
    auraY: -86,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const flap = Math.sin(t * 5.2);
      const hover = Math.cos(t * 5.2 - 0.5) * 7.5;
      const recoil = Math.min(1, knockback / 16);

      const wx = -strike * 30 + windup * 16 + recoil * 16;
      const wy = -88 + hover - windup * 14 + strike * 12 + death * 64;
      const wRot = -0.06 - strike * 0.24 + windup * 0.2 + recoil * 0.24 + death * 0.85;

      // 1. Хлыстовой скорпионий хвост с раскалённым жалом-гарпуном!
      ctx.save();
      const tx0 = wx + 22, ty0 = wy + 18;
      const tw1 = Math.sin(t * 3.8) * 18 + strike * 16;
      const tw2 = Math.cos(t * 3.8 - 1.1) * 22;
      const tx1 = tx0 + 26, ty1 = ty0 + 26 + tw1 * 0.4;
      const tx2 = tx0 + 54, ty2 = ty0 + 4 + tw2 * 0.6;
      const tx3 = tx0 + 60 + tw1 * 0.2, ty3 = ty0 - 38 + tw2 * 0.3;

      ctx.lineCap = "round";
      ctx.strokeStyle = INK; ctx.lineWidth = 13.5;
      ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.bezierCurveTo(tx1, ty1, tx2, ty2, tx3, ty3); ctx.stroke();
      ctx.strokeStyle = "#44403c"; ctx.lineWidth = 8.0;
      ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.bezierCurveTo(tx1, ty1, tx2, ty2, tx3, ty3); ctx.stroke();
      // Огненное копьё-жало на конце хвоста
      inkShape(ctx, (c) => {
        c.moveTo(tx3 - 6, ty3 + 2); c.lineTo(tx3 + 12, ty3 - 14); c.lineTo(tx3 + 5, ty3 + 9); c.closePath();
      }, "#ef4444", INK, 2.0);
      ctx.restore();

      // 2. Главный корпус парящего Пепельного Виверна
      withBone(ctx, wx, wy, wRot, 1, 1, () => {
        // Дальнее крыло (мощный взмах)
        const wingRRot = -0.15 - flap * 0.42 - windup * 0.48 + strike * 0.55;
        withBone(ctx, 14, -14, wingRRot, 0.96, 1 - Math.abs(flap) * 0.14, () => {
          drawPart(ctx, parts.wingR, hitFlash);
        });

        // Когтистые лапы снизу
        withBone(ctx, -4, 24, 0.1 + Math.sin(t * 3.2) * 0.08 + strike * 0.35, 1, 1, () => {
          drawPart(ctx, parts.talons, hitFlash);
        });

        // Тело
        drawPart(ctx, parts.body, hitFlash);

        // Шея и рогатая голова с огненной челюстью!
        const headRot = -0.05 + Math.sin(t * 3.6) * 0.07 - windup * 0.32 + strike * 0.22 + recoil * 0.32;
        withBone(ctx, -20, -22, headRot, 1, 1, () => {
          const jawOpen = 0.14 + Math.max(0, flap) * 0.08 + windup * 0.36 + strike * 0.58 + recoil * 0.38;
          withBone(ctx, -6, 10, -jawOpen, 1, 1, () => {
            drawPart(ctx, parts.jaw, hitFlash);
          });
          drawPart(ctx, parts.headUpper, hitFlash);

          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            drawGlowEye(ctx, -12, -8.5, 3.4 + strike * 1.0, "#ff3b1f", "#fef08a", ea);
            // Языки огня из пасти при выдохе / атаке!
            if (strike > 0.15 || windup > 0.25) {
              drawGlowEye(ctx, -46, 8, 5.2 + strike * 5.0, "#f97316", "#fef9c3", 0.9 * ea);
            }
          }
        });

        // Ближнее главное крыло (создаёт огромный живой размах!)
        const wingLRot = 0.14 + flap * 0.48 + windup * 0.52 - strike * 0.62;
        withBone(ctx, -8, -14, wingLRot, 1.02, 1 - Math.abs(flap) * 0.14, () => {
          drawPart(ctx, parts.wingL, hitFlash);
        });
      });

      // Огненный выдох / когтистый росчерк в пике атаки
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.15;
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 7.5 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(wx - 48, wy - 4, 54, Math.PI * 0.60, Math.PI * 1.42);
        ctx.stroke();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 3.2 * strike;
        ctx.beginPath();
        ctx.arc(wx - 54, wy - 4, 46, Math.PI * 0.66, Math.PI * 1.36);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
