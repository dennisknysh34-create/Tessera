import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Задняя лапа (бедро + цепкие когти)
  parts.hindLeg = bakePart(66, 72, 26, 18, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-12, -10);
      c.bezierCurveTo(10, -14, 24, 4, 18, 24);
      c.bezierCurveTo(14, 34, 24, 40, 20, 48);
      c.bezierCurveTo(10, 52, -8, 50, -16, 46);
      c.bezierCurveTo(-18, 40, -6, 36, -6, 26);
      c.bezierCurveTo(-18, 16, -22, 0, -12, -10);
      c.closePath();
    }, gradV(ctx, -12, 50, [[0, "#4f3b2c"], [0.55, "#2d2018"], [1, "#18100c"]]), INK, 2.6);

    // Тёмная тень складки колена
    inkShape(ctx, (c) => {
      c.moveTo(-6, 14); c.quadraticCurveTo(6, 18, 12, 32);
      c.quadraticCurveTo(0, 32, -8, 24); c.closePath();
    }, DEEP_SHADOW, null);

    // Розово-пыльная ступня и 3 кривых когтя
    inkShape(ctx, (c) => {
      c.moveTo(-14, 44); c.quadraticCurveTo(2, 40, 18, 46);
      c.lineTo(14, 51); c.lineTo(-15, 49); c.closePath();
    }, "#7c4b46", INK, 2.0);
    [[-14, 47, -23, 50], [-8, 48, -16, 53], [-1, 49, -7, 54]].forEach(([x0, y0, x1, y1]) => {
      inkShape(ctx, (c) => {
        c.moveTo(x0, y0 - 1.5); c.quadraticCurveTo((x0 + x1) * 0.5, y0 - 2.5, x1, y1);
        c.lineTo(x0 + 2, y0 + 2.2); c.closePath();
      }, "#e5d7b8", INK, 1.5);
    });
    drawInkHatch(ctx, [[-8, 0, 4, 8], [-10, 7, 3, 15], [4, 20, 14, 26]], "rgba(8,5,11,0.75)", 1.3);
  });

  // Сгорбленный мускулистый торс с клочьями шерсти, рубцами и гравюрной штриховкой
  parts.torso = bakePart(122, 108, 62, 60, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-38, 14);
      // Холка и рваные пучки шерсти на загривке
      c.bezierCurveTo(-48, -10, -34, -36, -12, -40);
      c.lineTo(-16, -47); c.lineTo(-2, -41);
      c.lineTo(4, -50); c.lineTo(14, -40);
      c.lineTo(24, -46); c.lineTo(26, -34);
      c.bezierCurveTo(44, -26, 52, -4, 44, 18);
      c.bezierCurveTo(36, 36, 12, 42, -14, 38);
      c.bezierCurveTo(-30, 36, -34, 26, -38, 14);
      c.closePath();
    }, gradL(ctx, -38, -46, 46, 40, [
      [0, "#8d6d4f"], [0.35, "#604734"], [0.72, "#35251c"], [1, "#170f0b"]
    ]), INK, 3.1);

    // Глубокая графичная тень под грудью и на крупе (стиль Миньолы)
    inkShape(ctx, (c) => {
      c.moveTo(-30, 18);
      c.bezierCurveTo(-12, 8, 22, 10, 40, 20);
      c.bezierCurveTo(30, 38, -4, 42, -30, 28);
      c.closePath();
    }, DEEP_SHADOW, null);

    // Светлое пыльное брюхо + рёберная штриховка
    inkShape(ctx, (c) => {
      c.moveTo(-26, 20);
      c.quadraticCurveTo(-8, 10, 14, 18);
      c.quadraticCurveTo(-2, 32, -26, 26);
      c.closePath();
    }, "rgba(182, 150, 114, 0.36)", null);

    // Старый боевой шрам на боку
    ctx.strokeStyle = "#9f3a3e"; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(-6, -14); ctx.quadraticCurveTo(6, -6, 16, 4); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
    [[-2, -12, 2, -7], [3, -8, 7, -3], [9, -3, 13, 2]].forEach(([a, b, c2, d2]) => {
      ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c2, d2); ctx.stroke();
    });

    // Плотная гравюрная штриховка шерсти по спине
    drawInkHatch(ctx, [
      [-28, -16, -18, -22, -10, -14],
      [-24, -6, -12, -12, -2, -4],
      [6, -28, 18, -24, 28, -14],
      [14, -18, 26, -14, 36, -4],
      [18, -6, 30, -2, 40, 8],
      [-18, 4, -8, 10, 2, 12],
      [8, 6, 20, 10, 30, 16]
    ], "rgba(8, 5, 11, 0.72)", 1.35);

    // Тёплый контровой блик по холке
    drawRimStroke(ctx, (c) => {
      c.moveTo(-32, -20); c.quadraticCurveTo(-18, -38, 14, -39);
      c.moveTo(26, -34); c.quadraticCurveTo(42, -24, 46, -6);
    }, "rgba(255, 214, 152, 0.42)", 1.7);
  });

  // Передняя когтистая лапа
  parts.frontArm = bakePart(62, 68, 22, 14, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-8, -8);
      c.bezierCurveTo(10, -10, 18, 6, 12, 22);
      c.bezierCurveTo(8, 32, 4, 40, -6, 46);
      c.bezierCurveTo(-16, 48, -18, 36, -10, 26);
      c.bezierCurveTo(-14, 14, -16, -2, -8, -8);
      c.closePath();
    }, gradV(ctx, -8, 46, [[0, "#755740"], [0.55, "#422f22"], [1, "#7c4b46"]]), INK, 2.5);

    // Три острых изогнутых когтя
    [[-12, 44, -22, 49], [-6, 46, -14, 54], [1, 45, -3, 54]].forEach(([x0, y0, x1, y1]) => {
      inkShape(ctx, (c) => {
        c.moveTo(x0, y0 - 1.5); c.quadraticCurveTo((x0 + x1) * 0.5 - 2, y0 + 1, x1, y1);
        c.lineTo(x0 + 3, y0 + 2); c.closePath();
      }, "#efe2c4", INK, 1.5);
    });
    drawInkHatch(ctx, [[-6, 4, 6, 8], [-7, 12, 5, 16], [-6, 22, 4, 25]], "rgba(8,5,11,0.7)", 1.2);
  });

  // Дальнее ухо (целое, тёмное)
  parts.earBack = bakePart(42, 44, 20, 32, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-4, 2);
      c.bezierCurveTo(-14, -12, -10, -28, 4, -28);
      c.bezierCurveTo(16, -26, 16, -8, 6, 4);
      c.closePath();
    }, gradV(ctx, -28, 4, [[0, "#62433a"], [1, "#2a1916"]]), INK, 2.4);
    inkShape(ctx, (c) => {
      c.moveTo(-2, -2); c.bezierCurveTo(-8, -12, -5, -22, 4, -21);
      c.bezierCurveTo(10, -19, 10, -8, 3, 0); c.closePath();
    }, "#3b1c20", null);
  });

  // Ближнее надорванное ухо с латунным кольцом!
  parts.earFront = bakePart(52, 52, 22, 36, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-4, 4);
      c.bezierCurveTo(-14, -12, -10, -30, 6, -32);
      // Выгрызенный надрыв на кромке уха
      c.lineTo(14, -24); c.lineTo(8, -20); c.lineTo(18, -15);
      c.bezierCurveTo(18, -4, 12, 4, 4, 6);
      c.closePath();
    }, gradV(ctx, -32, 6, [[0, "#8f6556"], [0.65, "#593b32"], [1, "#2d1b17"]]), INK, 2.5);
    inkShape(ctx, (c) => {
      c.moveTo(-1, 0); c.bezierCurveTo(-7, -10, -4, -23, 6, -24);
      c.bezierCurveTo(11, -18, 12, -7, 4, 2); c.closePath();
    }, "#5e2930", null);
    drawInkHatch(ctx, [[0, -18, 7, -15], [-1, -11, 7, -8]], "rgba(8,5,11,0.65)", 1.1);
    // Латунное кольцо в ухе
    ctx.strokeStyle = "#08050b"; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.arc(15, -18, 5.2, -0.5, Math.PI * 1.45); ctx.stroke();
    ctx.strokeStyle = "#f2be5c"; ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.arc(15, -18, 5.2, -0.5, Math.PI * 1.45); ctx.stroke();
  });

  // Верхняя часть черепа + вытянутая крысиная морда + резцы + усы
  parts.headUpper = bakePart(110, 80, 62, 44, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(26, -16);
      c.bezierCurveTo(12, -32, -14, -28, -32, -12);
      c.bezierCurveTo(-44, -6, -54, -1, -54, 6);
      c.bezierCurveTo(-52, 13, -38, 15, -24, 12);
      c.quadraticCurveTo(-8, 10, 12, 14);
      c.bezierCurveTo(26, 16, 36, 4, 26, -16);
      c.closePath();
    }, gradL(ctx, -54, -24, 30, 16, [
      [0, "#9d7a5b"], [0.42, "#6c503a"], [0.82, "#3a281d"], [1, "#1e140e"]
    ]), INK, 2.9);

    // Глубокая глазница-провал (фирменная тень Darkest Dungeon)
    inkShape(ctx, (c) => {
      c.moveTo(-24, -10);
      c.quadraticCurveTo(-12, -20, 2, -12);
      c.quadraticCurveTo(-4, 2, -20, -1);
      c.closePath();
    }, "#07040a", null);

    // Тяжёлая нахмуренная надбровная складка
    inkShape(ctx, (c) => {
      c.moveTo(-26, -10); c.quadraticCurveTo(-12, -22, 4, -14);
      c.lineTo(1, -10); c.quadraticCurveTo(-12, -16, -24, -7); c.closePath();
    }, "#4e3828", INK, 1.8);

    // Острый розовый нос с влажным бликом
    inkShape(ctx, (c) => {
      c.ellipse(-52, 4, 6.2, 4.8, -0.22, 0, Math.PI * 2);
    }, gradV(ctx, -1, 9, [[0, "#d47982"], [1, "#6b2833"]]), INK, 2.1);
    ctx.fillStyle = "rgba(255,235,235,0.62)";
    ctx.beginPath(); ctx.ellipse(-53.5, 2.3, 2.0, 1.1, -0.3, 0, Math.PI * 2); ctx.fill();

    // Пара кривых жёлтых верхних резцов
    inkShape(ctx, (c) => {
      c.moveTo(-43, 12); c.lineTo(-46, 25); c.lineTo(-39, 13); c.closePath();
      c.moveTo(-36, 12); c.lineTo(-37, 23); c.lineTo(-31, 12); c.closePath();
    }, "#f2df9f", INK, 1.7);

    // Шрам через морду + жёсткие усы
    ctx.strokeStyle = "#9f3a3e"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-22, -4); ctx.lineTo(-16, 7); ctx.stroke();

    drawInkHatch(ctx, [
      [-10, -24, 4, -22], [0, -21, 14, -17], [8, -14, 22, -8],
      [-34, -4, -24, -7], [4, 2, 18, 5]
    ], "rgba(8,5,11,0.7)", 1.25);

    drawRimStroke(ctx, (c) => {
      c.moveTo(-46, -1); c.quadraticCurveTo(-24, -24, 14, -24);
    }, "rgba(255, 218, 156, 0.45)", 1.5);

    // Тонкие усы
    ctx.strokeStyle = "rgba(235, 220, 195, 0.72)"; ctx.lineWidth = 1.1;
    [[-46, 7, -64, 3], [-45, 9, -63, 11], [-43, 11, -59, 17]].forEach(([a, b, c2, d2]) => {
      ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c2) * 0.5, b - 1, c2, d2); ctx.stroke();
    });
  });

  // Подвижная нижняя челюсть (раскрывается при дыхании и атаке!)
  parts.jaw = bakePart(64, 40, 44, 16, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(6, -6);
      c.lineTo(-36, -2);
      c.quadraticCurveTo(-34, 12, -16, 14);
      c.quadraticCurveTo(4, 14, 10, 2);
      c.closePath();
    }, gradV(ctx, -6, 14, [[0, "#4a1720"], [0.45, "#4f3728"], [1, "#1e130d"]]), INK, 2.4);

    // Язык и нижние острые зубки
    inkShape(ctx, (c) => {
      c.moveTo(-24, -1); c.quadraticCurveTo(-10, -6, 2, 0);
      c.quadraticCurveTo(-10, 6, -24, -1); c.closePath();
    }, "#9a2d3d", null);
    inkShape(ctx, (c) => {
      c.moveTo(-33, -2); c.lineTo(-35, -10); c.lineTo(-28, -2); c.closePath();
      c.moveTo(-24, -2); c.lineTo(-24, -8); c.lineTo(-19, -2); c.closePath();
    }, "#efe0ad", INK, 1.4);
  });

  return {
    shadowRx: 54,
    shadowRy: 12,
    auraY: -54,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const breath = Math.sin(t * 3.1);
      const breath2 = Math.sin(t * 3.1 - 0.8);
      const twitch = Math.sin(t * 7.4) * Math.max(0, Math.sin(t * 1.9));
      const recoil = Math.min(1, knockback / 16);

      const bodyX = -strike * 22 + windup * 11 + recoil * 14;
      const bodyY = -44 + breath * 2.4 - windup * 5 + strike * 4 + death * 34;
      const bodyRot = -strike * 0.22 + windup * 0.16 + recoil * 0.24 + death * 0.65;

      // 1. Хлыстовой 4-сегментный хвост (плавная чешуйчатая кривая Безье, 0 shadowBlur)
      ctx.save();
      const tailBaseX = bodyX + 38;
      const tailBaseY = bodyY + 14;
      const w1 = Math.sin(t * 3.8) * 14 + strike * 16;
      const w2 = Math.cos(t * 3.8 - 1.1) * 18;
      const tx1 = tailBaseX + 22, ty1 = tailBaseY + 12 + w1 * 0.4;
      const tx2 = tailBaseX + 46, ty2 = tailBaseY - 8 + w2 * 0.7;
      const tx3 = tailBaseX + 58 + w1 * 0.25, ty3 = tailBaseY - 34 + w2 * 0.4;

      ctx.lineCap = "round";
      ctx.strokeStyle = INK; ctx.lineWidth = 11.5;
      ctx.beginPath(); ctx.moveTo(tailBaseX, tailBaseY); ctx.bezierCurveTo(tx1, ty1, tx2, ty2, tx3, ty3); ctx.stroke();
      ctx.strokeStyle = "#8a5656"; ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.moveTo(tailBaseX, tailBaseY); ctx.bezierCurveTo(tx1, ty1, tx2, ty2, tx3, ty3); ctx.stroke();
      ctx.strokeStyle = "rgba(255,212,186,0.34)"; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(tailBaseX + 2, tailBaseY - 2); ctx.bezierCurveTo(tx1, ty1 - 2, tx2, ty2 - 2, tx3, ty3 - 2); ctx.stroke();
      // Кольцевые насечки на крысином хвосте
      ctx.strokeStyle = "rgba(8,5,11,0.55)"; ctx.lineWidth = 1.2;
      for (let i = 1; i <= 5; i++) {
        const u = i / 6;
        const omt = 1 - u;
        const bx = omt*omt*omt*tailBaseX + 3*omt*omt*u*tx1 + 3*omt*u*u*tx2 + u*u*u*tx3;
        const by = omt*omt*omt*tailBaseY + 3*omt*omt*u*ty1 + 3*omt*u*u*ty2 + u*u*u*ty3;
        ctx.beginPath(); ctx.moveTo(bx - 2.5, by - 2); ctx.lineTo(bx + 2.5, by + 2); ctx.stroke();
      }
      ctx.restore();

      // 2. Дальняя передняя лапа (чуть темнее в глубине)
      withBone(ctx, bodyX - 24, bodyY + 10, -0.18 + breath2 * 0.06 + strike * 0.55 - windup * 0.35, 0.9, 0.9, () => {
        drawPart(ctx, parts.frontArm, hitFlash);
      });

      // 3. Задняя лапа (опора на камни)
      withBone(ctx, bodyX + 20, bodyY + 6, 0.06 - breath * 0.03 - strike * 0.25 + windup * 0.14, 1, 1, () => {
        drawPart(ctx, parts.hindLeg, hitFlash);
      });

      // 4. Торс (главная кость иерархии)
      withBone(ctx, bodyX, bodyY, bodyRot, 1 + breath * 0.025, 1 - breath * 0.022, () => {
        drawPart(ctx, parts.torso, hitFlash);

        // 5. Ближняя боевая передняя лапа (замах и когтистый удар!)
        withBone(ctx, -16, 12, -0.1 + breath2 * 0.08 - windup * 0.85 + strike * 0.95 + recoil * 0.3, 1.02, 1.02, () => {
          drawPart(ctx, parts.frontArm, hitFlash);
        });

        // 6. Голова (наследник торса — реагирует с фазовым сдвигом)
        const headRot = -0.05 + breath2 * 0.06 - windup * 0.28 + strike * 0.14 + recoil * 0.32;
        withBone(ctx, -28, -22, headRot, 1, 1, () => {
          // Дальнее ухо
          withBone(ctx, -8, -18, -0.22 + twitch * 0.18, 0.92, 0.92, () => {
            drawPart(ctx, parts.earBack, hitFlash);
          });

          // Подвижная нижняя челюсть (широкий оскал при атаке и боли!)
          const jawOpen = 0.08 + Math.max(0, breath) * 0.07 + strike * 0.52 + windup * 0.22 + recoil * 0.38;
          withBone(ctx, -6, 11, -jawOpen, 1, 1, () => {
            drawPart(ctx, parts.jaw, hitFlash);
          });

          // Верхняя часть черепа
          drawPart(ctx, parts.headUpper, hitFlash);

          // Злой янтарно-алый светящийся глаз в чёрной глазнице
          if (death < 0.7) {
            const eyeAlpha = Math.max(0, 1 - death * 1.4);
            drawGlowEye(ctx, -11, -8.5, 3.2 + strike * 0.9, strike > 0.15 ? "#ff3824" : "#ff9d2e", "#fff9d6", eyeAlpha);
          }

          // Ближнее надорванное ухо с латунным кольцом
          withBone(ctx, 14, -18, 0.14 - twitch * 0.24 - recoil * 0.15, 1, 1, () => {
            drawPart(ctx, parts.earFront, hitFlash);
          });
        });
      });

      // 7. Когтистый росчерк в пике атаки
      if (strike > 0.25) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.25) * 1.15;
        ctx.strokeStyle = "#fff1c6";
        ctx.lineCap = "round";
        for (let k = -1; k <= 1; k++) {
          ctx.lineWidth = (3.4 - Math.abs(k) * 0.8) * strike;
          ctx.beginPath();
          ctx.arc(bodyX - 46 + k * 8, bodyY - 2 + k * 6, 36, Math.PI * 0.72, Math.PI * 1.38);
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
