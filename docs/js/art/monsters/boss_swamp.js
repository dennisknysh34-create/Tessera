import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Переплетённые корни-опоры колосса, уходящие в трясину
  parts.roots = bakePart(132, 66, 66, 16, (ctx) => {
    // Левый массивный корень-нога
    inkShape(ctx, (c) => {
      c.moveTo(-42, -8); c.lineTo(-10, -8);
      c.bezierCurveTo(-12, 16, -24, 34, -56, 44);
      c.lineTo(-42, 46); c.lineTo(-20, 38); c.lineTo(-8, 46);
      c.bezierCurveTo(-4, 28, -4, 14, -4, -8); c.closePath();
    }, gradV(ctx, -8, 46, [[0, "#3f2e1e"], [0.55, "#1f1810"], [1, "#0b0a08"]]), INK, 2.9);

    // Правый корень-нога
    inkShape(ctx, (c) => {
      c.moveTo(10, -8); c.lineTo(42, -8);
      c.bezierCurveTo(44, 16, 48, 34, 58, 44);
      c.lineTo(34, 44); c.lineTo(22, 36); c.lineTo(10, 46);
      c.bezierCurveTo(8, 26, 8, 12, 10, -8); c.closePath();
    }, gradV(ctx, -8, 46, [[0, "#38281a"], [0.55, "#1a140d"], [1, "#090806"]]), INK, 2.9);

    // Зелёный мох на корнях
    drawInkHatch(ctx, [[-34, 8, -22, 24], [-24, 14, -14, 30], [20, 8, 36, 26], [26, 18, 44, 32]], "#15803d", 2.4);
  });

  // Монументальный торс из древней коры, мшистых валунов и открытого сияющего СЕРДЦА ТРЯСИНЫ!
  parts.torso = bakePart(154, 134, 77, 74, (ctx) => {
    // Корпус-древо
    inkShape(ctx, (c) => {
      c.moveTo(-50, 22);
      c.bezierCurveTo(-64, -14, -54, -56, -22, -64);
      c.quadraticCurveTo(0, -72, 22, -64);
      c.bezierCurveTo(54, -56, 64, -14, 50, 22);
      c.bezierCurveTo(38, 48, 12, 54, -12, 54);
      c.bezierCurveTo(-38, 52, -46, 36, -50, 22);
      c.closePath();
    }, gradL(ctx, -56, -64, 56, 54, [
      [0, "#1d6e4a"], [0.32, "#11452d"], [0.68, "#2b2116"], [1, "#0c0a08"]
    ]), INK, 3.4);

    // Вросшие замшелые каменные наплечники-утесы!
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 24, -58);
        c.lineTo(s * 54, -66); c.lineTo(s * 68, -36);
        c.lineTo(s * 54, -10); c.lineTo(s * 28, -22); c.closePath();
      }, gradV(ctx, -66, -10, [[0, "#4d7c0f"], [0.42, "#334155"], [1, "#0f172a"]]), INK, 2.9);
      // Ядовитые грибы, растущие на каменных плечах
      inkShape(ctx, (c) => {
        c.moveTo(s * 34, -60); c.quadraticCurveTo(s * 48, -76, s * 60, -58); c.closePath();
      }, "#84cc16", INK, 2.0);
    }

    // ОТКРЫТАЯ РЕГЕНЕРИРУЮЩАЯ ПОЛОСТЬ В ГРУДИ (СЕРДЦЕ ТРЯСИНЫ — переплетённые корни вокруг изумрудного ядра)
    inkShape(ctx, (c) => {
      c.moveTo(-24, -16); c.quadraticCurveTo(0, -30, 24, -16);
      c.bezierCurveTo(30, 6, 16, 28, 0, 32);
      c.bezierCurveTo(-16, 28, -30, 6, -24, -16); c.closePath();
    }, "#04120b", INK, 2.8);

    const core = gradR(ctx, 0, 2, 3, 0, 2, 28, [
      [0, "#d9f99d"], [0.35, "#34d399"], [0.75, "rgba(16, 185, 129, 0.45)"], [1, "rgba(0,0,0,0)"]
    ]);
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(0, 2, 28, 0, Math.PI * 2); ctx.fill();

    // Корни-рёбра, оплетающие светящееся ядро
    ctx.strokeStyle = "#3f2e1e"; ctx.lineWidth = 3.6;
    [[-22, -8, 22, 6], [-20, 10, 20, -4], [-12, 22, 14, 18]].forEach(([x0, y0, x1, y1]) => {
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(0, (y0 + y1) * 0.5 - 6, x1, y1); ctx.stroke();
    });

    // Глубокие трещины коры и гравюрная штриховка
    drawInkHatch(ctx, [
      [-44, -20, -32, 16], [-34, -36, -26, 22], [32, -34, 26, 22], [44, -18, 34, 16],
      [-26, 34, -8, 44], [26, 34, 8, 44]
    ], "rgba(6, 4, 10, 0.78)", 1.6);

    drawRimStroke(ctx, (c) => {
      c.moveTo(-52, -24); c.bezierCurveTo(-56, -46, -34, -64, 0, -68);
    }, "rgba(110, 231, 183, 0.56)", 1.9);
  });

  // Древняя корона-голова из рогов-сучьев и коры с тремя светящимися глазами
  parts.headCrown = bakePart(114, 96, 57, 68, (ctx) => {
    // Величественные ветвистые рога-корона Лешего
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 14, -22);
        c.bezierCurveTo(s * 34, -34, s * 46, -54, s * 42, -66);
        c.lineTo(s * 34, -56); c.lineTo(s * 26, -68); c.lineTo(s * 22, -46);
        c.lineTo(s * 10, -32); c.closePath();
      }, gradV(ctx, -68, -22, [[0, "#65a30d"], [0.45, "#422e1d"], [1, "#18110b"]]), INK, 2.4);
    }

    // Лик из грубой древесной коры и мха
    inkShape(ctx, (c) => {
      c.moveTo(-24, -18);
      c.bezierCurveTo(-22, -40, 22, -40, 24, -18);
      c.lineTo(28, 6); c.lineTo(12, 22); c.lineTo(0, 16); c.lineTo(-12, 22); c.lineTo(-28, 6);
      c.closePath();
    }, gradL(ctx, -28, -38, 28, 22, [[0, "#24704c"], [0.45, "#362618"], [1, "#120d08"]]), INK, 3.0);

    // Чёрный провал глаз и вертикальной корявой пасти
    inkShape(ctx, (c) => {
      c.moveTo(-18, -14); c.quadraticCurveTo(0, -24, 18, -14);
      c.lineTo(12, 2); c.lineTo(-12, 2); c.closePath();
      c.moveTo(-10, 8); c.lineTo(10, 8); c.lineTo(6, 18); c.lineTo(-6, 18); c.closePath();
    }, "#040805", null);

    // Свисающая борода из лиан и мха
    drawInkHatch(ctx, [[-14, 14, -16, 26], [-4, 16, -5, 28], [5, 16, 6, 28], [14, 14, 16, 26]], "#15803d", 2.1);
    drawRimStroke(ctx, (c) => { c.moveTo(-22, -20); c.quadraticCurveTo(0, -38, 22, -20); }, "rgba(167, 243, 208, 0.55)", 1.6);
  });

  // Левая тяжёлая когтистая корневая рука
  parts.leftArm = bakePart(72, 110, 24, 18, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-12, -10);
      c.bezierCurveTo(14, -12, 28, 18, 22, 52);
      c.bezierCurveTo(24, 72, 10, 84, -8, 78);
      c.bezierCurveTo(-20, 72, -22, 52, -14, 34);
      c.closePath();
    }, gradV(ctx, -12, 84, [[0, "#3b2c1d"], [0.5, "#155e37"], [1, "#081c11"]]), INK, 3.0);
    // Острые корни-когти
    [[-16, 74, -24, 88], [-4, 78, -6, 92], [10, 76, 14, 90]].forEach(([x0, y0, x1, y1]) => {
      inkShape(ctx, (c) => { c.moveTo(x0 - 3, y0 - 2); c.lineTo(x1, y1); c.lineTo(x0 + 4, y0); c.closePath(); }, "#84cc16", INK, 1.7);
    });
    drawInkHatch(ctx, [[-10, 12, 12, 18], [-10, 28, 14, 34], [-10, 46, 12, 52]], "rgba(6,4,10,0.75)", 1.5);
  });

  // Правая титаническая рука-молот (обвитый корнями замшелый валун-мегалит!)
  parts.boulderArm = bakePart(114, 134, 68, 28, (ctx) => {
    // Предплечье из переплетённых корней
    inkShape(ctx, (c) => {
      c.moveTo(10, -14); c.bezierCurveTo(-18, -10, -34, 16, -32, 48);
      c.lineTo(-10, 52); c.bezierCurveTo(-4, 28, 6, 14, 16, 6); c.closePath();
    }, gradV(ctx, -14, 52, [[0, "#4a3522"], [0.6, "#1f1810"], [1, "#0d0b08"]]), INK, 3.0);

    // ОГРОМНЫЙ ЗАМШЕЛЫЙ РУНИЧЕСКИЙ ВАЛУН НА КУЛАКЕ!
    inkShape(ctx, (c) => {
      c.moveTo(-48, 44); c.lineTo(-14, 38); c.lineTo(4, 64);
      c.lineTo(-10, 96); c.lineTo(-42, 102); c.lineTo(-64, 76);
      c.closePath();
    }, gradL(ctx, -64, 40, 4, 102, [[0, "#64748b"], [0.45, "#334155"], [0.85, "#1e293b"], [1, "#090f1a"]]), INK, 3.2);

    // Изумрудная руна трясины, вросшая в камень, и перехлёст корней!
    ctx.strokeStyle = "#34d399"; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-30, 54); ctx.lineTo(-20, 70); ctx.lineTo(-30, 86); ctx.lineTo(-40, 70); ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = "#4a3522"; ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-48, 52); ctx.quadraticCurveTo(-24, 66, 0, 62);
    ctx.moveTo(-56, 78); ctx.quadraticCurveTo(-28, 86, -8, 88);
    ctx.stroke();

    // Мох сверху камня
    inkShape(ctx, (c) => {
      c.moveTo(-46, 44); c.quadraticCurveTo(-30, 32, -14, 40); c.quadraticCurveTo(-30, 48, -46, 44); c.closePath();
    }, "#84cc16", INK, 1.8);
    drawRimStroke(ctx, (c) => { c.moveTo(-46, 46); c.lineTo(-62, 76); c.lineTo(-42, 99); }, "rgba(110, 231, 183, 0.52)", 1.8);
  });

  return {
    shadowRx: 74,
    shadowRy: 15,
    auraY: -76,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const breath = Math.sin(t * 2.0);
      const breath2 = Math.sin(t * 2.0 - 0.8);
      const recoil = Math.min(1, knockback / 16);

      const sx = -strike * 28 + windup * 12 + recoil * 14;
      const sy = -68 + breath * 3.0 - windup * 7 + strike * 8 + death * 48;
      const sRot = -strike * 0.2 + windup * 0.14 + recoil * 0.18 + death * 0.72;

      // 1. Два живых хлыстовых щупальца-лианы, вырывающихся из спины колосса!
      ctx.save();
      for (let side of [-1, 1]) {
        const x0 = sx + side * 34;
        const y0 = sy - 16;
        const w1 = Math.sin(t * 2.8 + side) * 18 + strike * 16 * side;
        const w2 = Math.cos(t * 2.8 - 0.9 + side) * 22;
        const x1 = x0 + side * 30, y1 = y0 - 24 + w1 * 0.5;
        const x2 = x0 + side * 56, y2 = y0 - 52 + w2 * 0.6;
        const x3 = x0 + side * 46 + w1 * 0.3, y3 = y0 - 82 + w2 * 0.3;

        ctx.lineCap = "round";
        ctx.strokeStyle = INK; ctx.lineWidth = 15;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3); ctx.stroke();
        ctx.strokeStyle = "#15803d"; ctx.lineWidth = 9.2;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3); ctx.stroke();
        ctx.strokeStyle = "rgba(167, 243, 208, 0.42)"; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(x0, y0 - 2); ctx.bezierCurveTo(x1, y1 - 2, x2, y2 - 2, x3, y3 - 2); ctx.stroke();
      }
      ctx.restore();

      // 2. Мощные корни-ноги на плитах
      withBone(ctx, sx * 0.38, -42 + death * 24, death * 0.3, 1, 1 - breath * 0.015, () => {
        drawPart(ctx, parts.roots, hitFlash);
      });

      // 3. Главный корпус Владыки Болот
      withBone(ctx, sx, sy, sRot, 1 + breath * 0.022, 1 - breath * 0.02, () => {
        // Левая корневая рука
        withBone(ctx, 42, -18, -0.1 + breath2 * 0.08 + strike * 0.38 - windup * 0.25, 1, 1, () => {
          drawPart(ctx, parts.leftArm, hitFlash);
        });

        // Торс с сияющим Сердцем Трясины
        drawPart(ctx, parts.torso, hitFlash);

        // Живое пульсирующее ядро регенерации внутри грудной полости!
        if (death < 0.7) {
          const ea = Math.max(0, 1 - death * 1.4);
          const coreR = 6.8 + Math.sin(t * 4.2) * 1.6 + strike * 2.5;
          drawGlowEye(ctx, 0, 2, coreR, "#10b981", "#ecfccb", ea);
        }

        // Корона-голова Лешего с ТРЕМЯ горящими глазами!
        withBone(ctx, 0, -56, -0.03 + breath2 * 0.05 - windup * 0.18 + strike * 0.14 + recoil * 0.24, 1, 1, () => {
          drawPart(ctx, parts.headCrown, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            const rEye = 3.2 + strike * 0.9;
            drawGlowEye(ctx, -9, -8, rEye, "#bef264", "#ffffff", ea);
            drawGlowEye(ctx, 9, -8, rEye, "#bef264", "#ffffff", ea);
            drawGlowEye(ctx, 0, -16, rEye * 0.9, "#34d399", "#ffffff", ea);
          }
        });

        // Правая рука с руническим валуном-молотом (сокрушительный замах!)
        const armRot = 0.06 + breath * 0.05 + windup * 1.25 - strike * 1.78 + recoil * 0.28;
        withBone(ctx, -44, -22, armRot, 1, 1, () => {
          drawPart(ctx, parts.boulderArm, hitFlash);
        });

        // Регенерирующие изумрудные споры, стекающиеся к сердцу (5 лёгких частиц)
        if (death < 0.6) {
          for (let i = 0; i < 5; i++) {
            const cyc = (t * 0.45 + i * 0.2) % 1;
            const ang = i * 1.25 + t * 0.7;
            const dist = (1 - cyc) * 46;
            ctx.save();
            ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.78 * (1 - death);
            ctx.fillStyle = i % 2 ? "#bef264" : "#34d399";
            ctx.beginPath(); ctx.arc(Math.cos(ang) * dist, 2 + Math.sin(ang) * dist * 0.65, 2.3, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        }
      });

      // Изумрудно-лаймовая ударная волна валуна при атаке
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.15;
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 9.2 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(sx - 44, sy - 16, 68, Math.PI * 0.54, Math.PI * 1.48);
        ctx.stroke();
        ctx.strokeStyle = "#d9f99d";
        ctx.lineWidth = 3.8 * strike;
        ctx.beginPath();
        ctx.arc(sx - 48, sy - 16, 62, Math.PI * 0.60, Math.PI * 1.42);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
