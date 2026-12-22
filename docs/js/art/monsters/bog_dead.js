import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Водоросли и гнилые лохмотья-тину, свисающие со спины
  parts.weedsBack = bakePart(96, 110, 48, 20, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-26, -8);
      c.bezierCurveTo(-40, 22, -46, 56, -34, 84);
      c.lineTo(-22, 68); c.lineTo(-14, 88); c.lineTo(0, 72);
      c.lineTo(14, 86); c.lineTo(24, 68); c.lineTo(38, 82);
      c.bezierCurveTo(44, 50, 38, 18, 24, -8);
      c.closePath();
    }, gradV(ctx, -8, 88, [[0, "#1f4a28"], [0.55, "#0e2916"], [1, "#05120a"]]), INK, 2.7);
    drawInkHatch(ctx, [
      [-28, 12, -30, 62], [-12, 18, -14, 68], [10, 16, 14, 66], [26, 14, 30, 58]
    ], "rgba(6, 4, 10, 0.72)", 1.35);
  });

  // Разбухшие ноги в вязкой грязи и прогнивших обмотках
  parts.legs = bakePart(92, 68, 46, 14, (ctx) => {
    // Левая нога (чуть согнута, обмотана тиной)
    inkShape(ctx, (c) => {
      c.moveTo(-22, -6); c.lineTo(-6, -6); c.lineTo(-10, 42);
      c.quadraticCurveTo(-24, 48, -34, 44); c.lineTo(-26, 26); c.closePath();
    }, gradV(ctx, -6, 48, [[0, "#506b2b"], [0.5, "#2b3b19"], [1, "#121a0c"]]), INK, 2.6);

    // Правая нога (виднеется обнажённая берцовая кость!)
    inkShape(ctx, (c) => {
      c.moveTo(8, -6); c.lineTo(24, -6); c.lineTo(28, 44);
      c.lineTo(10, 46); c.lineTo(12, 22); c.closePath();
    }, gradV(ctx, -6, 46, [[0, "#476026"], [0.55, "#233014"], [1, "#0f170a"]]), INK, 2.6);

    // Обнажённая белая кость на правой голени
    inkShape(ctx, (c) => {
      c.moveTo(16, 16); c.lineTo(22, 16); c.lineTo(23, 36); c.lineTo(17, 36); c.closePath();
    }, "#d4cab0", INK, 1.7);

    // Прилипшая трясина у щиколоток
    drawInkHatch(ctx, [[-24, 14, -10, 18], [-26, 26, -11, 30], [10, 10, 24, 14]], "#14532d", 2.2);
  });

  // Вздутый оливковый торс с обнажёнными рёбрами, колонией ядовитых грибов на плече и ржавым ошейником
  parts.torso = bakePart(114, 102, 57, 56, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-34, -28);
      c.bezierCurveTo(-18, -42, 16, -42, 34, -26);
      c.bezierCurveTo(42, -4, 38, 22, 24, 34);
      c.quadraticCurveTo(0, 40, -24, 34);
      c.bezierCurveTo(-38, 20, -40, -6, -34, -28);
      c.closePath();
    }, gradL(ctx, -38, -38, 38, 36, [
      [0, "#6d8c37"], [0.42, "#3f571d"], [0.8, "#1e2c0f"], [1, "#0d1407"]
    ]), INK, 3.0);

    // Глубокий провал в животе и рёберная яма
    inkShape(ctx, (c) => {
      c.moveTo(-22, -14); c.quadraticCurveTo(0, -22, 20, -10);
      c.bezierCurveTo(24, 12, 12, 26, -4, 26);
      c.bezierCurveTo(-20, 24, -26, 4, -22, -14);
      c.closePath();
    }, "#070c06", INK, 2.2);

    // Обнажённые пожелтевшие рёбра + светящаяся болотная гниль внутри
    const glow = gradR(ctx, -2, 2, 2, -2, 2, 20, [[0, "rgba(163, 230, 53, 0.55)"], [1, "rgba(0,0,0,0)"]]);
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(-2, 2, 20, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = "#dfd4b4"; ctx.lineWidth = 2.6;
    [[-18, -8, -3, -5], [-19, 1, -4, 4], [-16, 10, -5, 13], [17, -6, 3, -3], [16, 3, 4, 6]].forEach(([x0, y0, x1, y1]) => {
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) * 0.5, y0 - 3, x1, y1); ctx.stroke();
    });

    // Мох и колония светящихся грибных шляпок на левом плече!
    inkShape(ctx, (c) => {
      c.moveTo(-38, -24); c.bezierCurveTo(-44, -40, -22, -46, -12, -32);
      c.quadraticCurveTo(-26, -26, -38, -24); c.closePath();
    }, gradV(ctx, -46, -24, [[0, "#bef264"], [0.6, "#65a30d"], [1, "#1e3a12"]]), INK, 2.3);
    inkShape(ctx, (c) => {
      c.moveTo(-24, -34); c.bezierCurveTo(-22, -50, -4, -50, 0, -36);
      c.quadraticCurveTo(-12, -32, -24, -34); c.closePath();
    }, gradV(ctx, -50, -32, [[0, "#d9f99d"], [0.65, "#84cc16"], [1, "#264012"]]), INK, 2.2);
    // Ножки грибов
    ctx.fillStyle = "#e6dec6"; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    ctx.fillRect(-30, -28, 5, 8); ctx.strokeRect(-30, -28, 5, 8);
    ctx.fillRect(-15, -36, 4.5, 9); ctx.strokeRect(-15, -36, 4.5, 9);

    // Свисающие лохмотья водорослей с правого плеча
    inkShape(ctx, (c) => {
      c.moveTo(18, -32); c.quadraticCurveTo(38, -24, 42, 4);
      c.lineTo(32, -4); c.lineTo(28, 12); c.lineTo(20, -10); c.closePath();
    }, "#166534", INK, 2.0);

    drawInkHatch(ctx, [[16, 12, 32, 18], [14, 22, 28, 27], [-32, 8, -20, 14]], "rgba(8,5,11,0.72)", 1.35);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-34, -22); c.bezierCurveTo(-38, -2, -34, 18, -22, 32);
    }, "rgba(190, 242, 100, 0.45)", 1.6);
  });

  // Задняя свисающая рука в водорослях
  parts.backArm = bakePart(54, 78, 22, 14, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-8, -8); c.bezierCurveTo(10, -8, 16, 14, 12, 36);
      c.lineTo(14, 54); c.lineTo(4, 46); c.lineTo(-2, 58); c.lineTo(-10, 44);
      c.bezierCurveTo(-14, 22, -16, 0, -8, -8); c.closePath();
    }, gradV(ctx, -8, 58, [[0, "#4d6b28"], [0.6, "#273815"], [1, "#121c0c"]]), INK, 2.5);
    drawInkHatch(ctx, [[-8, 8, 6, 12], [-8, 20, 7, 24]], "rgba(8,5,11,0.7)", 1.2);
  });

  // Массивная передняя рука-клешня с обрывком ржавой цепи утопленника!
  parts.clawArm = bakePart(76, 94, 34, 16, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-10, -10);
      c.bezierCurveTo(12, -10, 22, 12, 14, 36);
      c.bezierCurveTo(20, 50, 12, 64, -4, 66);
      c.bezierCurveTo(-18, 66, -24, 52, -14, 38);
      c.bezierCurveTo(-16, 18, -18, 0, -10, -10);
      c.closePath();
    }, gradV(ctx, -10, 66, [[0, "#688735"], [0.55, "#364a1a"], [1, "#17210c"]]), INK, 2.7);

    // Ржавый железный кандал на запястье + звено цепи
    inkShape(ctx, (c) => { c.roundRect(-14, 36, 28, 9, 2); }, gradL(ctx, -14, 40, 14, 40, [[0, "#94a3b8"], [0.5, "#6b4226"], [1, "#271b16"]]), INK, 2.1);
    ctx.strokeStyle = "#523729"; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.ellipse(-18, 48, 6, 9, 0.35, 0, Math.PI * 2); ctx.stroke();

    // Когтистые пальцы в тине
    [[-14, 62, -26, 74], [-6, 65, -13, 78], [4, 64, 4, 77], [12, 60, 16, 72]].forEach(([x0, y0, x1, y1]) => {
      inkShape(ctx, (c) => { c.moveTo(x0 - 2, y0 - 2); c.lineTo(x1, y1); c.lineTo(x0 + 3, y0 + 1); c.closePath(); }, "#c7bc98", INK, 1.5);
    });
    drawInkHatch(ctx, [[-10, 4, 8, 9], [-11, 16, 9, 21]], "rgba(8,5,11,0.72)", 1.3);
    drawRimStroke(ctx, (c) => { c.moveTo(-11, -4); c.quadraticCurveTo(-16, 16, -12, 34); }, "rgba(190, 242, 100, 0.45)", 1.5);
  });

  // Разбухшая голова утопленника с перекошенным черепом и клочьями болотной тины
  parts.headUpper = bakePart(74, 72, 37, 42, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-22, -4);
      c.bezierCurveTo(-26, -28, -10, -38, 6, -34);
      c.bezierCurveTo(22, -30, 28, -12, 22, 10);
      c.lineTo(12, 16); c.lineTo(-14, 16); c.lineTo(-22, 8);
      c.closePath();
    }, gradL(ctx, -26, -34, 24, 16, [[0, "#7ea340"], [0.5, "#425c1e"], [1, "#19260c"]]), INK, 2.8);

    // Провалы глазниц и носа
    inkShape(ctx, (c) => {
      c.ellipse(-9, -6, 7.5, 6.2, -0.15, 0, Math.PI * 2);
      c.ellipse(9, -5, 6.8, 5.8, 0.15, 0, Math.PI * 2);
      c.moveTo(0, 1); c.lineTo(3, 8); c.lineTo(-4, 8); c.closePath();
    }, "#050805", null);

    // Шапка тины и водорослей, свисающая со лба
    inkShape(ctx, (c) => {
      c.moveTo(-24, -18); c.quadraticCurveTo(0, -40, 24, -18);
      c.lineTo(28, 2); c.lineTo(18, -12); c.lineTo(6, -22); c.lineTo(-8, -16); c.lineTo(-22, -4); c.closePath();
    }, "#14532d", INK, 2.1);

    // Редкие гнилые зубы сверху
    inkShape(ctx, (c) => {
      c.moveTo(-12, 15); c.lineTo(-10, 22); c.lineTo(-6, 15);
      c.moveTo(2, 15); c.lineTo(5, 22); c.lineTo(9, 15);
    }, "#d8cc9c", INK, 1.3);

    drawRimStroke(ctx, (c) => { c.moveTo(-20, -20); c.quadraticCurveTo(-4, -36, 14, -26); }, "rgba(190, 242, 100, 0.5)", 1.5);
  });

  // Отвисающая челюсть
  parts.jaw = bakePart(46, 30, 23, 8, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-14, -2); c.lineTo(14, -2); c.lineTo(11, 14);
      c.quadraticCurveTo(0, 19, -11, 14); c.closePath();
    }, gradV(ctx, -2, 18, [[0, "#1c2e12"], [0.55, "#425c1e"], [1, "#18240c"]]), INK, 2.3);
    inkShape(ctx, (c) => {
      c.moveTo(-9, -2); c.lineTo(-7, -8); c.lineTo(-3, -2);
      c.moveTo(4, -2); c.lineTo(6, -8); c.lineTo(10, -2);
    }, "#d8cc9c", INK, 1.2);
  });

  return {
    shadowRx: 52,
    shadowRy: 12,
    auraY: -62,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const sham = Math.sin(t * 2.5);
      const sham2 = Math.sin(t * 2.5 - 0.9);
      const recoil = Math.min(1, knockback / 16);

      const bx = -strike * 26 + windup * 12 + recoil * 14 + sham * 3;
      const by = -52 + Math.abs(sham) * 2.6 - windup * 5 + death * 40;
      const bRot = sham * 0.06 - strike * 0.24 + windup * 0.18 + recoil * 0.25 + death * 0.85;

      // 1. Ноги в трясине
      withBone(ctx, bx * 0.45, -46 + death * 22, death * 0.35, 1, 1 - Math.abs(sham) * 0.02, () => {
        drawPart(ctx, parts.legs, hitFlash);
      });

      // 2. Корпус утопленника
      withBone(ctx, bx, by, bRot, 1 + sham * 0.02, 1 - sham * 0.02, () => {
        withBone(ctx, 2, -24, sham2 * 0.08 + strike * 0.18, 1, 1, () => {
          drawPart(ctx, parts.weedsBack, hitFlash);
        });

        // Задняя свисающая рука
        withBone(ctx, 26, -18, -0.14 + sham2 * 0.12 - windup * 0.25 + strike * 0.45, 1, 1, () => {
          drawPart(ctx, parts.backArm, hitFlash);
        });

        // Торс с рёбрами и грибами
        drawPart(ctx, parts.torso, hitFlash);

        // Склонённая набок голова с отвисающей челюстью
        const headRot = -0.16 + sham2 * 0.09 - windup * 0.24 + strike * 0.2 + recoil * 0.32;
        withBone(ctx, -4, -44, headRot, 1, 1, () => {
          const jawY = 12 + Math.max(0, sham) * 4 + strike * 8 + recoil * 6;
          withBone(ctx, 0, jawY, 0.08 + strike * 0.14, 1, 1, () => {
            drawPart(ctx, parts.jaw, hitFlash);
          });
          drawPart(ctx, parts.headUpper, hitFlash);

          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            const ec = strike > 0.15 ? "#bef264" : "#84cc16";
            drawGlowEye(ctx, -9, -6, 3.2 + strike * 0.8, ec, "#ffffff", ea);
            drawGlowEye(ctx, 9, -5, 2.9 + strike * 0.8, ec, "#ffffff", ea);
          }
        });

        // Главная боевая рука-клешня с кандалом
        const armRot = 0.14 + sham * 0.1 + windup * 1.15 - strike * 1.55 + recoil * 0.35;
        withBone(ctx, -28, -18, armRot, 1, 1, () => {
          drawPart(ctx, parts.clawArm, hitFlash);
        });

        // Поднимающиеся ядовитые споры от плечевых грибов (4 лёгких точки)
        if (death < 0.6) {
          for (let i = 0; i < 4; i++) {
            const cyc = (t * 0.55 + i * 0.25) % 1;
            const sx = -24 + Math.sin(t * 2.5 + i * 2) * 8 + i * 4;
            const sy = -42 - cyc * 34;
            ctx.save();
            ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.75 * (1 - death);
            ctx.fillStyle = "#bef264";
            ctx.beginPath(); ctx.arc(sx, sy, 2.1, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        }
      });

      // Ядовито-зелёный росчерк удара
      if (strike > 0.22) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.22) * 1.15;
        ctx.strokeStyle = "#a3e635";
        ctx.lineWidth = 6.2 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(bx - 42, by - 8, 48, Math.PI * 0.62, Math.PI * 1.38);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
