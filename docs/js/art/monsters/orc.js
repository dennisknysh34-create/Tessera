import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Коренастые ноги в кованых сапогах с железными мысами
  parts.legs = bakePart(104, 62, 52, 14, (ctx) => {
    // Левая нога
    inkShape(ctx, (c) => {
      c.moveTo(-34, -8); c.lineTo(-10, -8); c.lineTo(-12, 34);
      c.lineTo(-42, 42); c.lineTo(-38, 24); c.closePath();
    }, gradV(ctx, -8, 42, [[0, "#4f3a28"], [0.55, "#2b1d14"], [1, "#140d09"]]), INK, 2.8);
    // Правая нога
    inkShape(ctx, (c) => {
      c.moveTo(10, -8); c.lineTo(34, -8); c.lineTo(42, 42);
      c.lineTo(12, 38); c.lineTo(12, 18); c.closePath();
    }, gradV(ctx, -8, 42, [[0, "#453222"], [0.55, "#241810"], [1, "#110b08"]]), INK, 2.8);

    // Кованые мысы сапог и наколенники
    inkShape(ctx, (c) => { c.roundRect(-43, 30, 26, 12, 3); }, gradL(ctx, -43, 36, -17, 36, [[0, "#94a3b8"], [1, "#334155"]]), INK, 2.0);
    inkShape(ctx, (c) => { c.roundRect(16, 30, 26, 12, 3); }, gradL(ctx, 16, 36, 42, 36, [[0, "#334155"], [1, "#7c8ea3"]]), INK, 2.0);
    inkShape(ctx, (c) => { c.ellipse(-22, 12, 9, 7, -0.1, 0, Math.PI * 2); }, "#64748b", INK, 2.0);
    inkShape(ctx, (c) => { c.ellipse(22, 12, 9, 7, 0.1, 0, Math.PI * 2); }, "#475569", INK, 2.0);

    drawInkHatch(ctx, [[-34, 18, -16, 22], [16, 18, 34, 22]], "rgba(6,4,10,0.72)", 1.35);
  });

  // Могучий мускулистый торс в прожжённом кузнечном фартуке и с кованым наплечником
  parts.torso = bakePart(132, 114, 66, 62, (ctx) => {
    // Обнажённые плечи и грудь с ожогами от искр
    inkShape(ctx, (c) => {
      c.moveTo(-42, 18);
      c.bezierCurveTo(-54, -12, -44, -48, -14, -52);
      c.quadraticCurveTo(0, -56, 16, -52);
      c.bezierCurveTo(46, -46, 54, -10, 44, 20);
      c.bezierCurveTo(36, 42, 12, 48, -12, 46);
      c.bezierCurveTo(-34, 44, -38, 32, -42, 18);
      c.closePath();
    }, gradL(ctx, -48, -50, 48, 46, [
      [0, "#6f7d3a"], [0.4, "#444f22"], [0.78, "#222912"], [1, "#0f1208"]
    ]), INK, 3.2);

    // Глубокая тень под грудью
    inkShape(ctx, (c) => {
      c.moveTo(-36, 8); c.quadraticCurveTo(2, 0, 40, 10);
      c.bezierCurveTo(32, 42, -16, 46, -36, 26); c.closePath();
    }, DEEP_SHADOW, null);

    // Толстый проклёпанный кожаный фартук рудокопа с карманом для самородков
    inkShape(ctx, (c) => {
      c.moveTo(-26, -24); c.lineTo(24, -24); c.lineTo(34, 42);
      c.lineTo(14, 48); c.lineTo(0, 42); c.lineTo(-14, 48); c.lineTo(-34, 40);
      c.closePath();
    }, gradV(ctx, -24, 48, [[0, "#6e3f23"], [0.55, "#3b2011"], [1, "#1a0d07"]]), INK, 2.6);

    // Лямки и тяжёлая латунная пряжка на поясе
    inkShape(ctx, (c) => {
      c.moveTo(-26, -24); c.lineTo(-36, -44); c.lineTo(-24, -46); c.lineTo(-16, -24); c.closePath();
      c.moveTo(24, -24); c.lineTo(34, -44); c.lineTo(22, -46); c.lineTo(14, -24); c.closePath();
    }, "#4f2c17", INK, 2.0);
    inkShape(ctx, (c) => { c.roundRect(-34, 10, 68, 11, 2); }, "#26150d", INK, 2.2);
    inkShape(ctx, (c) => { c.roundRect(-9, 8, 18, 15, 2); }, gradV(ctx, 8, 23, [[0, "#fbbf24"], [1, "#92400e"]]), INK, 2.0);

    // Шипастый железный наплечник на правом плече + тлеющие заклёпки
    inkShape(ctx, (c) => {
      c.moveTo(-24, -44); c.bezierCurveTo(-50, -48, -62, -24, -52, -2);
      c.quadraticCurveTo(-36, -4, -26, -18); c.closePath();
    }, gradL(ctx, -60, -44, -24, -4, [[0, "#94a3b8"], [0.5, "#475569"], [1, "#1e293b"]]), INK, 2.8);
    inkShape(ctx, (c) => { c.moveTo(-48, -36); c.lineTo(-64, -48); c.lineTo(-42, -26); c.closePath(); }, "#cbd5e1", INK, 1.9);

    drawInkHatch(ctx, [[-20, -10, 18, -8], [-22, 0, 20, 2], [28, -28, 42, -20], [30, -16, 44, -8]], "rgba(6,4,10,0.72)", 1.35);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-54, -8); c.bezierCurveTo(-58, -28, -44, -46, -20, -46);
    }, "rgba(255, 196, 120, 0.58)", 1.8);
  });

  // Левая рука, сжимающая тлеющий самородок огненной руды в латной перчатке!
  parts.oreArm = bakePart(72, 86, 22, 16, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-10, -10); c.bezierCurveTo(14, -10, 24, 14, 18, 42);
      c.lineTo(10, 56); c.lineTo(-10, 54); c.lineTo(-14, 28); c.closePath();
    }, gradV(ctx, -10, 56, [[0, "#5c6930"], [0.55, "#333b1a"], [1, "#27303f"]]), INK, 2.7);
    // Кузнечный наруч
    inkShape(ctx, (c) => { c.roundRect(-13, 30, 26, 18, 3); }, "#475569", INK, 2.2);
    // Раскалённый кусок руды в кулаке!
    inkShape(ctx, (c) => {
      c.moveTo(-8, 48); c.lineTo(6, 44); c.lineTo(20, 56); c.lineTo(10, 68); c.lineTo(-6, 66); c.lineTo(-14, 56); c.closePath();
    }, gradR(ctx, 2, 56, 2, 2, 56, 16, [[0, "#fef08a"], [0.5, "#f97316"], [1, "#7c2d12"]]), INK, 2.2);
    drawInkHatch(ctx, [[-8, 6, 10, 10], [-9, 18, 10, 22]], "rgba(6,4,10,0.7)", 1.3);
  });

  // Правая боевая рука с ГИГАНТСКОЙ ГНОМЬЕЙ КИРКОЙ-МОЛОТОМ с раскалённым клювом!
  parts.pickArm = bakePart(134, 164, 82, 102, (ctx) => {
    // Мускулистое предплечье с железным наручем
    inkShape(ctx, (c) => {
      c.moveTo(12, 6); c.quadraticCurveTo(-12, 18, -32, 8);
      c.lineTo(-34, -12); c.quadraticCurveTo(-10, -8, 12, -16); c.closePath();
    }, gradV(ctx, -16, 18, [[0, "#6d7a38"], [0.55, "#38401b"], [1, "#1e293b"]]), INK, 2.8);

    // Мощная дубовая рукоять с железными кольцами
    inkShape(ctx, (c) => {
      c.moveTo(-28, 42); c.lineTo(-19, 42); c.lineTo(-24, -64); c.lineTo(-33, -64); c.closePath();
    }, gradL(ctx, -33, 0, -19, 0, [[0, "#754c29"], [1, "#26160b"]]), INK, 2.4);

    // ОГРОМНЫЙ НАКОНЕЧНИК КИРКИ-МОЛОТА: спереди — раскалённый клюв, сзади — тяжёлый боёк!
    inkShape(ctx, (c) => {
      c.moveTo(-40, -68);
      c.lineTo(-14, -72);
      c.lineTo(14, -68); c.lineTo(16, -48); c.lineTo(-14, -46); // массивный боёк молота
      c.lineTo(-38, -46);
      // Длинный изогнутый клюв кирки!
      c.bezierCurveTo(-56, -46, -70, -36, -78, -22);
      c.bezierCurveTo(-72, -46, -58, -64, -40, -68);
      c.closePath();
    }, gradL(ctx, -78, -44, 16, -58, [
      [0, "#fef08a"], [0.22, "#f97316"], [0.46, "#64748b"], [0.8, "#334155"], [1, "#0f172a"]
    ]), INK, 2.9);

    // Раскалённая трещина жара у клюва кирки
    ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(-72, -30); ctx.quadraticCurveTo(-58, -48, -42, -55); ctx.stroke();

    // Кованый зажим и сжатый кулак
    inkShape(ctx, (c) => { c.roundRect(-36, -64, 16, 18, 2); }, "#475569", INK, 2.1);
    inkShape(ctx, (c) => { c.ellipse(-26, 2, 11, 10, -0.15, 0, Math.PI * 2); }, "#5f6b30", INK, 2.5);
  });

  // Голова орка: каска рудокопа с горящей масляной лампой, шрам, тяжёлый подбородок и клыки!
  parts.head = bakePart(90, 92, 45, 56, (ctx) => {
    // Заострённые орочьи уши с железным кольцом
    inkShape(ctx, (c) => {
      c.moveTo(-24, -8); c.lineTo(-38, -14); c.lineTo(-28, 4); c.closePath();
      c.moveTo(24, -8); c.lineTo(38, -14); c.lineTo(28, 4); c.closePath();
    }, "#4e5926", INK, 2.2);

    // Грубое квадратное лицо орка
    inkShape(ctx, (c) => {
      c.moveTo(-24, -18);
      c.bezierCurveTo(-24, -36, 24, -36, 24, -18);
      c.lineTo(26, 12); c.quadraticCurveTo(0, 28, -26, 12);
      c.closePath();
    }, gradL(ctx, -26, -32, 26, 24, [[0, "#7c8c40"], [0.5, "#485422"], [1, "#1c220c"]]), INK, 2.9);

    // Теневая полоса глазниц под козырьком каски
    inkShape(ctx, (c) => {
      c.moveTo(-24, -14); c.lineTo(24, -14); c.lineTo(20, -2);
      c.quadraticCurveTo(0, -6, -20, -2); c.closePath();
    }, "#07050a", null);

    // Приплюснутый нос и злобный оскал с двумя огромными нижними бивнями
    inkShape(ctx, (c) => { c.moveTo(-6, -2); c.lineTo(6, -2); c.lineTo(8, 6); c.lineTo(-8, 6); c.closePath(); }, "#3e481d", INK, 1.8);
    inkShape(ctx, (c) => {
      c.moveTo(-18, 12); c.quadraticCurveTo(0, 8, 18, 12);
      c.quadraticCurveTo(0, 22, -18, 17); c.closePath();
    }, "#21070c", INK, 1.9);
    inkShape(ctx, (c) => {
      c.moveTo(-16, 16); c.lineTo(-14, 1); c.lineTo(-8, 15); c.closePath();
      c.moveTo(16, 16); c.lineTo(14, 1); c.lineTo(8, 15); c.closePath();
    }, gradV(ctx, 1, 16, [[0, "#fff8dc"], [1, "#c7ad72"]]), INK, 1.8);

    // КОВАНАЯ ШАХТЁРСКАЯ КАСКА С НАЛОБНЫМ ОГНЕННЫМ ФОНАРЁМ!
    inkShape(ctx, (c) => {
      c.moveTo(-34, -14); c.bezierCurveTo(-30, -44, 30, -44, 34, -14);
      c.quadraticCurveTo(0, -8, -34, -14); c.closePath();
    }, gradL(ctx, -34, -42, 34, -10, [[0, "#94a3b8"], [0.45, "#475569"], [1, "#1e293b"]]), INK, 2.8);
    // Латунный корпус фонаря на лбу каски
    inkShape(ctx, (c) => { c.roundRect(-9, -37, 18, 16, 3); }, "#b45309", INK, 2.0);
    inkShape(ctx, (c) => { c.arc(0, -29, 5.2, 0, Math.PI * 2); }, "#fef08a", INK, 1.4);

    drawRimStroke(ctx, (c) => { c.moveTo(-30, -16); c.bezierCurveTo(-26, -38, -8, -42, 6, -40); }, "rgba(255, 214, 150, 0.65)", 1.6);
  });

  return {
    shadowRx: 58,
    shadowRy: 13,
    auraY: -64,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const breath = Math.sin(t * 2.8);
      const breath2 = Math.sin(t * 2.8 - 0.8);
      const recoil = Math.min(1, knockback / 16);

      const ox = -strike * 26 + windup * 12 + recoil * 14;
      const oy = -56 + breath * 2.6 - windup * 5 + strike * 6 + death * 40;
      const oRot = -strike * 0.22 + windup * 0.16 + recoil * 0.22 + death * 0.8;

      // 1. Ноги в кованых сапогах
      withBone(ctx, ox * 0.42, -40 + death * 22, death * 0.35, 1, 1 - breath * 0.02, () => {
        drawPart(ctx, parts.legs, hitFlash);
      });

      // 2. Главный корпус Орка-рудокопа
      withBone(ctx, ox, oy, oRot, 1 + breath * 0.022, 1 - breath * 0.02, () => {
        // Левая рука с тлеющей рудой
        withBone(ctx, 34, -14, -0.06 + breath2 * 0.07 + strike * 0.28 - windup * 0.22, 1, 1, () => {
          drawPart(ctx, parts.oreArm, hitFlash);
          if (death < 0.7) {
            drawGlowEye(ctx, 3, 56, 3.8 + Math.sin(t * 6.0) * 0.8, "#fb923c", "#fef08a", 0.85 * (1 - death));
          }
        });

        // Торс
        drawPart(ctx, parts.torso, hitFlash);

        // Голова с горящей шахтёрской лампой!
        withBone(ctx, -2, -42, -0.04 + breath2 * 0.05 - windup * 0.18 + strike * 0.14 + recoil * 0.28, 1, 1, () => {
          drawPart(ctx, parts.head, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            // Свет налобной лампы рудокопа!
            drawGlowEye(ctx, 0, -29, 5.2 + Math.sin(t * 9.5) * 0.9, "#fb923c", "#ffffff", ea);
            // Глаза орка под козырьком
            const ec = strike > 0.15 ? "#ef4444" : "#f59e0b";
            drawGlowEye(ctx, -9, -8, 2.7 + strike * 0.7, ec, "#ffffff", ea);
            drawGlowEye(ctx, 9, -8, 2.7 + strike * 0.7, ec, "#ffffff", ea);
          }
        });

        // Правая рука с раскалённой гномьей киркой-молотом
        const pickRot = 0.08 + breath * 0.06 + windup * 1.18 - strike * 1.72 + recoil * 0.3;
        withBone(ctx, -32, -16, pickRot, 1, 1, () => {
          drawPart(ctx, parts.pickArm, hitFlash);
          if (death < 0.6) {
            drawGlowEye(ctx, -74, -26, 3.2 + strike * 2.0, "#f97316", "#fef9c3", 0.9 * (1 - death));
          }
        });
      });

      // Огненная дуга раскалённой кирки при ударе
      if (strike > 0.2) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.2) * 1.15;
        ctx.strokeStyle = "#fb923c";
        ctx.lineWidth = 7.8 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(ox - 44, oy - 16, 62, Math.PI * 0.56, Math.PI * 1.45);
        ctx.stroke();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 3.0 * strike;
        ctx.beginPath();
        ctx.arc(ox - 48, oy - 16, 56, Math.PI * 0.62, Math.PI * 1.38);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
