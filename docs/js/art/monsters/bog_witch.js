import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Ветвистые оленьи рога-коряги за плечами, увешанные амулетами и костяшками!
  parts.antlers = bakePart(154, 108, 77, 86, (ctx) => {
    for (let s of [-1, 1]) {
      // Главный изогнутый ствол рога-коряги
      inkShape(ctx, (c) => {
        c.moveTo(s * 12, 0);
        c.bezierCurveTo(s * 28, -28, s * 52, -46, s * 66, -74);
        c.lineTo(s * 56, -76);
        c.bezierCurveTo(s * 44, -52, s * 24, -36, s * 6, -6);
        c.closePath();
      }, gradV(ctx, -76, 0, [[0, "#75593c"], [0.55, "#422e1d"], [1, "#1c130c"]]), INK, 2.5);

      // Ветви-ответвления на рогах
      inkShape(ctx, (c) => {
        c.moveTo(s * 30, -32); c.lineTo(s * 24, -64); c.lineTo(s * 34, -56); c.lineTo(s * 36, -34); c.closePath();
        c.moveTo(s * 46, -48); c.lineTo(s * 72, -52); c.lineTo(s * 64, -42); c.lineTo(s * 46, -42); c.closePath();
      }, "#4f3723", INK, 2.2);

      // Повисшие на рогах зелёные склянки и костяные обереги
      ctx.strokeStyle = "#8c7456"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(s * 54, -46); ctx.lineTo(s * 54, -24); ctx.stroke();
      inkShape(ctx, (c) => { c.ellipse(s * 54, -18, 5.5, 7, 0, 0, Math.PI * 2); },
        gradV(ctx, -25, -11, [[0, "#bef264"], [1, "#3f6212"]]), INK, 1.7);
    }
  });

  // Изорванная болотная мантия из шкур и мха
  parts.cloakBack = bakePart(118, 134, 59, 22, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-28, -8);
      c.bezierCurveTo(-48, 28, -56, 72, -48, 102);
      c.lineTo(-28, 86); c.lineTo(-10, 108); c.lineTo(10, 90); c.lineTo(30, 106); c.lineTo(48, 84);
      c.bezierCurveTo(52, 50, 44, 16, 28, -8);
      c.closePath();
    }, gradV(ctx, -8, 108, [[0, "#2b421f"], [0.55, "#142410"], [1, "#070f06"]]), INK, 2.9);
    drawInkHatch(ctx, [
      [-32, 16, -36, 76], [-12, 22, -16, 82], [12, 22, 16, 82], [32, 16, 36, 74]
    ], "rgba(6, 4, 10, 0.76)", 1.4);
  });

  // Тело ведьмы: балахон из болотника, ожерелье из птичьих черепов и кушак с травами
  parts.body = bakePart(96, 130, 48, 42, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-24, -24);
      c.quadraticCurveTo(0, -34, 24, -24);
      c.bezierCurveTo(30, 14, 40, 56, 32, 82);
      c.lineTo(14, 72); c.lineTo(0, 86); c.lineTo(-14, 72); c.lineTo(-32, 82);
      c.bezierCurveTo(-40, 56, -30, 14, -24, -24);
      c.closePath();
    }, gradL(ctx, -36, -28, 36, 84, [
      [0, "#466328"], [0.42, "#243814"], [0.8, "#111c0a"], [1, "#060b04"]
    ]), INK, 3.0);

    // Глубокая тень складок
    inkShape(ctx, (c) => {
      c.moveTo(4, -20); c.bezierCurveTo(22, 12, 30, 48, 30, 78);
      c.lineTo(6, 70); c.quadraticCurveTo(10, 26, 4, -20); c.closePath();
    }, DEEP_SHADOW, null);

    // Мшистая пелерина на плечах
    inkShape(ctx, (c) => {
      c.moveTo(-34, -18); c.quadraticCurveTo(0, -34, 34, -18);
      c.lineTo(28, 2); c.lineTo(14, -6); c.lineTo(0, 6); c.lineTo(-14, -6); c.lineTo(-28, 2);
      c.closePath();
    }, gradV(ctx, -32, 6, [[0, "#65a30d"], [0.6, "#365314"], [1, "#18290a"]]), INK, 2.3);

    // Ожерелье из маленьких костяных черепков
    for (let sx of [-14, 0, 14]) {
      inkShape(ctx, (c) => { c.ellipse(sx, -10 + (sx === 0 ? 4 : 0), 5.5, 6, 0, 0, Math.PI * 2); }, "#e5dac0", INK, 1.6);
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(sx - 2, -10 + (sx === 0 ? 4 : 0), 1.3, 0, Math.PI * 2); ctx.arc(sx + 2, -10 + (sx === 0 ? 4 : 0), 1.3, 0, Math.PI * 2); ctx.fill();
    }

    // Веревочный пояс с привязанными пучками трав и мешочком яда
    inkShape(ctx, (c) => { c.roundRect(-22, 12, 44, 7, 2); }, "#6b4c2e", INK, 1.9);
    inkShape(ctx, (c) => { c.ellipse(16, 26, 8, 10, 0.15, 0, Math.PI * 2); }, "#573d24", INK, 1.9);

    drawRimStroke(ctx, (c) => {
      c.moveTo(-24, -18); c.bezierCurveTo(-32, 16, -36, 52, -31, 78);
    }, "rgba(190, 242, 100, 0.45)", 1.7);
  });

  // Левая рука с корявым посохом и раскачивающимся котелком-кадилом!
  parts.staffArm = bakePart(90, 152, 26, 86, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-12, -8); c.quadraticCurveTo(10, -10, 22, 0);
      c.lineTo(18, 16); c.quadraticCurveTo(0, 14, -14, 6); c.closePath();
    }, "#263b14", INK, 2.5);

    // Скрученный посох-корень с загибом наверху
    inkShape(ctx, (c) => {
      c.moveTo(18, 62); c.quadraticCurveTo(12, 16, 22, -26);
      c.bezierCurveTo(28, -54, 46, -66, 56, -50);
      c.lineTo(48, -46); c.bezierCurveTo(42, -56, 32, -46, 28, -24);
      c.quadraticCurveTo(20, 18, 25, 62); c.closePath();
    }, gradL(ctx, 14, 0, 56, 0, [[0, "#755233"], [0.55, "#422b18"], [1, "#1c110a"]]), INK, 2.5);

    // Пальцы ведьмы
    inkShape(ctx, (c) => { c.ellipse(20, 4, 7.5, 6, 0.1, 0, Math.PI * 2); }, "#a8a07a", INK, 2.0);
  });

  // Подвесной железный котелок-кадило на цепи (качается отдельно по физике маятника!)
  parts.censer = bakePart(42, 54, 21, 8, (ctx) => {
    // Цепочка
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 18); ctx.stroke();
    // Котелок с кипящим зелёным зельем
    inkShape(ctx, (c) => {
      c.moveTo(-13, 20); c.lineTo(13, 20);
      c.bezierCurveTo(16, 34, 10, 42, 0, 42);
      c.bezierCurveTo(-10, 42, -16, 34, -13, 20); c.closePath();
    }, gradV(ctx, 20, 42, [[0, "#475569"], [0.55, "#1e293b"], [1, "#090f1a"]]), INK, 2.2);
    // Кипящий край ядовитого зелья
    inkShape(ctx, (c) => { c.ellipse(0, 20, 12, 4.2, 0, 0, Math.PI * 2); }, "#a3e635", INK, 1.5);
  });

  // Правая костлявая рука-ветка, бросающая проклятие
  parts.castArm = bakePart(82, 72, 62, 34, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(10, -10); c.quadraticCurveTo(-12, -16, -28, -8);
      c.lineTo(-26, 12); c.lineTo(-14, 24); c.lineTo(-4, 14); c.lineTo(10, 18); c.closePath();
    }, gradV(ctx, -16, 24, [[0, "#3a5420"], [1, "#121e0a"]]), INK, 2.6);
    // Длинные узловатые ведьмовские пальцы
    inkShape(ctx, (c) => {
      c.moveTo(-26, -6); c.lineTo(-48, -14); c.lineTo(-42, -4);
      c.lineTo(-56, -1); c.lineTo(-43, 5);
      c.lineTo(-51, 13); c.lineTo(-35, 8); c.lineTo(-25, 8); c.closePath();
    }, "#9e9876", INK, 2.0);
  });

  // Ритуальный капюшон и костяная маска-череп оленя/вороны!
  parts.headMask = bakePart(74, 86, 37, 56, (ctx) => {
    // Острый болотный капюшон
    inkShape(ctx, (c) => {
      c.moveTo(0, -52);
      c.bezierCurveTo(-18, -42, -30, -18, -26, 8);
      c.quadraticCurveTo(0, 22, 26, 8);
      c.bezierCurveTo(30, -18, 18, -42, 0, -52); c.closePath();
    }, gradL(ctx, -28, -50, 28, 18, [[0, "#4d6b26"], [0.5, "#233611"], [1, "#0a1206"]]), INK, 2.9);

    // Провал под капюшоном
    inkShape(ctx, (c) => { c.ellipse(0, -8, 18, 22, 0, 0, Math.PI * 2); }, "#050805", null);

    // Вытянутая резная костяная маска-череп с руной на лбу!
    inkShape(ctx, (c) => {
      c.moveTo(0, -30);
      c.bezierCurveTo(-16, -24, -18, -4, -12, 10);
      c.lineTo(0, 24);
      c.lineTo(12, 10);
      c.bezierCurveTo(18, -4, 16, -24, 0, -30); c.closePath();
    }, gradL(ctx, -16, -28, 16, 22, [[0, "#f2ead5"], [0.55, "#c4b698"], [1, "#665c48"]]), INK, 2.4);

    // Чёрные глазницы маски + нарисованная зелёная руна трясины на лбу
    inkShape(ctx, (c) => {
      c.ellipse(-6.5, -6, 4.8, 4.2, -0.2, 0, Math.PI * 2);
      c.ellipse(6.5, -6, 4.8, 4.2, 0.2, 0, Math.PI * 2);
    }, "#040804", null);
    ctx.strokeStyle = "#65a30d"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -23); ctx.lineTo(0, -12); ctx.moveTo(-4, -19); ctx.lineTo(4, -19); ctx.stroke();

    drawRimStroke(ctx, (c) => {
      c.moveTo(-2, -49); c.bezierCurveTo(-16, -38, -26, -18, -24, 6);
    }, "rgba(190, 242, 100, 0.55)", 1.6);
  });

  return {
    shadowRx: 54,
    shadowRy: 12,
    auraY: -78,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const hover = Math.sin(t * 2.3) * 4.5;
      const sway = Math.sin(t * 1.8);
      const recoil = Math.min(1, knockback / 16);

      const wx = -strike * 20 + windup * 10 + recoil * 14;
      const wy = -74 + hover - windup * 6 + death * 42;
      const wRot = sway * 0.045 - strike * 0.14 + windup * 0.12 + recoil * 0.22 + death * 0.65;

      // 0. Клубящаяся лужа ядовитого тумана под ведьмой
      if (death < 0.7) {
        ctx.save();
        ctx.globalAlpha = (0.42 + Math.sin(t * 3.1) * 0.14) * (1 - death);
        ctx.strokeStyle = "#84cc16"; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.ellipse(wx * 0.4, 0, 48, 10, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // 1. Корпус Ведьмы Трясины
      withBone(ctx, wx, wy, wRot, 1, 1, () => {
        // Огромные ветвистые рога-коряги за спиной
        withBone(ctx, 0, -24, sway * 0.04, 1, 1, () => {
          drawPart(ctx, parts.antlers, hitFlash);
        });

        // Шлейф плаща
        withBone(ctx, 0, -24, sway * 0.08 + strike * 0.18, 1, 1, () => {
          drawPart(ctx, parts.cloakBack, hitFlash);
        });

        // Тело и балахон
        drawPart(ctx, parts.body, hitFlash);

        // Левая рука с посохом-корнем и маятниковым котелком-кадилом!
        const staffRot = 0.04 + Math.sin(t * 2.1) * 0.05 - windup * 0.2 + strike * 0.26;
        withBone(ctx, 22, -16, staffRot, 1, 1, () => {
          drawPart(ctx, parts.staffArm, hitFlash);
          // Котелок качается на сгибе посоха в противофазе (физический маятник!)
          const swing = Math.sin(t * 3.1 - 0.7) * 0.24 - strike * 0.45 + recoil * 0.35;
          withBone(ctx, 51, -48, swing, 1, 1, () => {
            drawPart(ctx, parts.censer, hitFlash);
            if (death < 0.7) {
              drawGlowEye(ctx, 0, 18, 4.0 + Math.sin(t * 5.5) * 0.9, "#a3e635", "#f7fee7", 0.9 * (1 - death));
            }
          });
        });

        // Голова с костяной маской и горящими кислотными глазами
        withBone(ctx, 0, -28, sway * 0.05 - windup * 0.14 + strike * 0.12 + recoil * 0.24, 1, 1, () => {
          drawPart(ctx, parts.headMask, hitFlash);
          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            const ec = strike > 0.15 ? "#bef264" : "#84cc16";
            drawGlowEye(ctx, -6.5, -6, 2.7 + strike * 0.8, ec, "#ffffff", ea);
            drawGlowEye(ctx, 6.5, -6, 2.7 + strike * 0.8, ec, "#ffffff", ea);
          }
        });

        // Правая колдующая рука
        const castRot = -0.08 + Math.cos(t * 2.5) * 0.08 + windup * 0.98 - strike * 1.12 + recoil * 0.3;
        withBone(ctx, -20, -14, castRot, 1, 1, () => {
          drawPart(ctx, parts.castArm, hitFlash);
          if ((windup > 0.1 || strike > 0.1) && death < 0.6) {
            drawGlowEye(ctx, -48, 0, 5.5 + (windup + strike) * 4.5, "#a3e635", "#fef08a", 0.95);
          }
        });
      });

      // Ядовитый росчерк проклятия ведьмы
      if (strike > 0.2) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.2) * 1.15;
        ctx.strokeStyle = "#a3e635";
        ctx.lineWidth = 6.5 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(wx - 44, wy - 4, 52, Math.PI * 0.62, Math.PI * 1.38);
        ctx.stroke();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2.6 * strike;
        ctx.beginPath();
        ctx.arc(wx - 50, wy - 4, 42, Math.PI * 0.70, Math.PI * 1.30);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
