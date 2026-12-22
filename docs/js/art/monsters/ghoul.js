import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Жилистые согнутые ноги в рваных погребальных бинтах
  parts.legs = bakePart(96, 68, 48, 16, (ctx) => {
    // Задняя нога
    inkShape(ctx, (c) => {
      c.moveTo(8, -8); c.bezierCurveTo(30, -4, 34, 18, 22, 38);
      c.lineTo(36, 46); c.lineTo(14, 48); c.bezierCurveTo(10, 32, 16, 16, 4, 8); c.closePath();
    }, gradV(ctx, -8, 48, [[0, "#466875"], [0.6, "#243942"], [1, "#111b20"]]), INK, 2.6);

    // Передняя опорная нога в полуприседе
    inkShape(ctx, (c) => {
      c.moveTo(-22, -6); c.bezierCurveTo(-40, 4, -36, 26, -18, 42);
      c.lineTo(-34, 48); c.lineTo(-8, 48); c.bezierCurveTo(-14, 30, -20, 18, -6, 6); c.closePath();
    }, gradV(ctx, -6, 48, [[0, "#628b99"], [0.6, "#314c57"], [1, "#152229"]]), INK, 2.7);

    // Рваные бинты и чёрные когти на ступнях
    drawInkHatch(ctx, [[-31, 14, -18, 18], [-27, 24, -16, 27], [16, 12, 28, 16], [15, 22, 25, 25]], "#bfb399", 2.1);
    [[-34, 47, -42, 51], [-26, 48, -32, 53], [14, 47, 8, 52]].forEach(([x0, y0, x1, y1]) => {
      inkShape(ctx, (c) => { c.moveTo(x0, y0 - 1.5); c.lineTo(x1, y1); c.lineTo(x0 + 3, y0 + 2); c.closePath(); }, "#1e1b24", INK, 1.3);
    });
  });

  // Сгорбленный иссохший торс с выступающим хребтом, впалыми рёбрами и саваном
  parts.torso = bakePart(114, 102, 56, 56, (ctx) => {
    // Горб и впалая грудь
    inkShape(ctx, (c) => {
      c.moveTo(-32, 16);
      c.bezierCurveTo(-42, -10, -28, -38, -2, -42);
      c.lineTo(6, -48); c.lineTo(14, -40); c.lineTo(24, -44); c.lineTo(28, -32); // позвонки горба!
      c.bezierCurveTo(46, -22, 46, 6, 36, 26);
      c.bezierCurveTo(22, 42, -8, 42, -26, 30);
      c.closePath();
    }, gradL(ctx, -38, -44, 42, 38, [
      [0, "#7ea7b5"], [0.42, "#4a6c7a"], [0.78, "#253a44"], [1, "#101a20"]
    ]), INK, 3.0);

    // Глубокий провал тени впалого живота и под грудью
    inkShape(ctx, (c) => {
      c.moveTo(-26, 10); c.quadraticCurveTo(4, -2, 32, 14);
      c.bezierCurveTo(22, 38, -10, 40, -26, 26); c.closePath();
    }, DEEP_SHADOW, null);

    // Рваный саван на поясе
    inkShape(ctx, (c) => {
      c.moveTo(-24, 24); c.quadraticCurveTo(6, 18, 34, 24);
      c.lineTo(30, 42); c.lineTo(14, 34); c.lineTo(0, 44); c.lineTo(-14, 34); c.lineTo(-28, 40);
      c.closePath();
    }, gradV(ctx, 20, 44, [[0, "#756a5a"], [1, "#2a2520"]]), INK, 2.2);

    // Выступающие рёбра и вены штриховкой
    drawInkHatch(ctx, [
      [-24, -14, -6, -8], [-24, -5, -8, 1], [-22, 4, -10, 8],
      [6, -28, 22, -20], [12, -18, 28, -10], [16, -6, 30, 2]
    ], "rgba(8, 5, 11, 0.74)", 1.45);

    drawRimStroke(ctx, (c) => {
      c.moveTo(-30, -18); c.quadraticCurveTo(-14, -40, 20, -38);
    }, "rgba(186, 230, 253, 0.55)", 1.7);
  });

  // Длинная костлявая рука-коготь (хищный силуэт упыря)
  parts.clawArm = bakePart(74, 98, 28, 16, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-8, -10);
      c.bezierCurveTo(10, -10, 14, 14, 6, 34);
      c.bezierCurveTo(14, 48, 8, 62, -6, 68);
      c.bezierCurveTo(-18, 68, -22, 56, -12, 44);
      c.bezierCurveTo(-10, 26, -16, 4, -8, -10);
      c.closePath();
    }, gradV(ctx, -10, 68, [[0, "#6e96a3"], [0.55, "#3a5661"], [0.85, "#4c1d24"], [1, "#7f1d1d"]]), INK, 2.6);

    // 4 длиннющих бритвенных когтя с багровыми кончиками
    [[-16, 62, -32, 74], [-10, 66, -22, 82], [-2, 67, -8, 84], [5, 64, 8, 79]].forEach(([x0, y0, x1, y1]) => {
      inkShape(ctx, (c) => {
        c.moveTo(x0 - 1, y0 - 2); c.quadraticCurveTo((x0 + x1) * 0.5 - 3, (y0 + y1) * 0.5, x1, y1);
        c.lineTo(x0 + 3, y0 + 2); c.closePath();
      }, gradV(ctx, y0, y1, [[0, "#dfd2b4"], [1, "#991b1b"]]), INK, 1.5);
    });

    drawInkHatch(ctx, [[-8, 6, 4, 10], [-9, 16, 4, 20], [-8, 34, 4, 38]], "rgba(8,5,11,0.7)", 1.25);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-9, -4); c.quadraticCurveTo(-12, 20, -10, 44);
    }, "rgba(186, 230, 253, 0.48)", 1.4);
  });

  // Голова упыря: впалые скулы, клочья спутанных волос, чёрные провалы глазниц
  parts.headUpper = bakePart(82, 72, 46, 40, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(22, -16);
      c.bezierCurveTo(10, -34, -18, -32, -28, -14);
      c.bezierCurveTo(-36, -2, -34, 12, -22, 16);
      c.lineTo(14, 14);
      c.bezierCurveTo(28, 10, 32, -4, 22, -16);
      c.closePath();
    }, gradL(ctx, -34, -30, 26, 16, [[0, "#8eb8c7"], [0.5, "#4c6f7d"], [1, "#1c2d36"]]), INK, 2.8);

    // Острый заострённый трупный лоскут уха
    inkShape(ctx, (c) => {
      c.moveTo(14, -12); c.lineTo(32, -22); c.lineTo(24, -4); c.closePath();
    }, "#42616e", INK, 2.0);

    // Провал глазниц + впалый нос-щель
    inkShape(ctx, (c) => {
      c.moveTo(-28, -6); c.quadraticCurveTo(-16, -16, -4, -6); c.quadraticCurveTo(-14, 6, -28, 0); c.closePath();
      c.moveTo(-26, 8); c.lineTo(-22, 12); c.lineTo(-19, 8); c.closePath();
    }, "#05030a", null);

    // Верхние острые зубы
    inkShape(ctx, (c) => {
      c.moveTo(-24, 15); c.lineTo(-23, 24); c.lineTo(-18, 15);
      c.moveTo(-14, 15); c.lineTo(-12, 22); c.lineTo(-8, 15);
      c.moveTo(-4, 14); c.lineTo(-1, 21); c.lineTo(3, 14);
    }, "#ede0be", INK, 1.3);

    // Космы редких тёмных волос на черепе
    ctx.strokeStyle = INK; ctx.lineWidth = 2.1;
    [[-12, -28, -22, -38], [-2, -30, 4, -41], [10, -26, 22, -35], [16, -20, 30, -26]].forEach(([a, b, c2, d2]) => {
      ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c2) * 0.5, b - 4, c2, d2); ctx.stroke();
    });

    drawInkHatch(ctx, [[-4, -24, 10, -18], [4, -12, 18, -6], [2, 2, 14, 6]], "rgba(8,5,11,0.68)", 1.2);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-26, -14); c.quadraticCurveTo(-12, -32, 12, -26);
    }, "rgba(224, 242, 254, 0.52)", 1.5);
  });

  // Широко откидывающаяся кровавая челюсть упыря!
  parts.jaw = bakePart(54, 38, 36, 12, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(6, -4); c.lineTo(-28, 0);
      c.quadraticCurveTo(-24, 16, -8, 18); c.quadraticCurveTo(8, 16, 10, 2); c.closePath();
    }, gradV(ctx, -4, 18, [[0, "#5c1020"], [0.45, "#4c6f7d"], [1, "#1a2a33"]]), INK, 2.3);
    inkShape(ctx, (c) => {
      c.moveTo(-24, 0); c.lineTo(-24, -9); c.lineTo(-18, 0);
      c.moveTo(-14, 0); c.lineTo(-12, -8); c.lineTo(-8, 0);
      c.moveTo(-4, 0); c.lineTo(-1, -7); c.lineTo(3, 0);
    }, "#efe3c2", INK, 1.3);
  });

  return {
    shadowRx: 54,
    shadowRy: 12,
    auraY: -56,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const breath = Math.sin(t * 3.8);
      const breath2 = Math.sin(t * 3.8 - 0.8);
      const recoil = Math.min(1, knockback / 16);

      const gx = -strike * 28 + windup * 14 + recoil * 15;
      const gy = -46 + breath * 2.8 + windup * 6 - strike * 6 + death * 34;
      const gRot = -strike * 0.25 + windup * 0.20 + recoil * 0.26 + death * 0.82;

      // 1. Ноги в зверином полуприседе
      withBone(ctx, gx * 0.45, -42 + death * 22, death * 0.35, 1 + windup * 0.08, 1 - windup * 0.14 - breath * 0.03, () => {
        drawPart(ctx, parts.legs, hitFlash);
      });

      // 2. Дальняя длинная когтистая лапа
      withBone(ctx, gx - 22, gy - 12, 0.22 + breath2 * 0.1 - windup * 0.55 + strike * 0.95, 0.92, 0.92, () => {
        drawPart(ctx, parts.clawArm, hitFlash);
      });

      // 3. Сгорбленный торс
      withBone(ctx, gx, gy, gRot, 1 + breath * 0.028, 1 - breath * 0.025, () => {
        drawPart(ctx, parts.torso, hitFlash);

        // 4. Голова с отвисающей кровожадной челюстью
        const headRot = -0.08 + breath2 * 0.07 - windup * 0.32 + strike * 0.16 + recoil * 0.34;
        withBone(ctx, -22, -26, headRot, 1, 1, () => {
          const jawOpen = 0.18 + Math.max(0, breath) * 0.12 + windup * 0.35 + strike * 0.62 + recoil * 0.42;
          withBone(ctx, -4, 12, -jawOpen, 1, 1, () => {
            drawPart(ctx, parts.jaw, hitFlash);
          });
          drawPart(ctx, parts.headUpper, hitFlash);

          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            drawGlowEye(ctx, -16, -5, 3.2 + strike * 0.9, strike > 0.15 ? "#f43f5e" : "#38bdf8", "#ffffff", ea);
          }
        });

        // 5. Ближняя гипердлинная когтистая лапа (широкий размах и полосующий удар!)
        const armRot = -0.14 + breath * 0.08 + windup * 1.15 - strike * 1.45 + recoil * 0.35;
        withBone(ctx, 12, -16, armRot, 1.04, 1.04, () => {
          drawPart(ctx, parts.clawArm, hitFlash);
        });
      });

      // Тройной кроваво-ледяной росчерк когтей при ударе
      if (strike > 0.22) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.22) * 1.18;
        ctx.lineCap = "round";
        for (let k = -1; k <= 1; k++) {
          ctx.strokeStyle = k === 0 ? "#7dd3fc" : "#fb7185";
          ctx.lineWidth = (3.8 - Math.abs(k) * 0.7) * strike;
          ctx.beginPath();
          ctx.arc(gx - 42 + k * 9, gy - 4 + k * 7, 46, Math.PI * 0.65, Math.PI * 1.42);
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
