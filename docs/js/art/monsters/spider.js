import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Задняя/средняя суставчатая хитиновая лапа (левая)
  parts.legL = bakePart(92, 82, 82, 42, (ctx) => {
    // Верхний сегмент (бедро вверх-назад) + голень с шипами вниз
    inkShape(ctx, (c) => {
      c.moveTo(4, 2);
      c.quadraticCurveTo(-20, -34, -42, -32);
      c.lineTo(-76, 30);
      c.lineTo(-68, 32);
      c.lineTo(-40, -18);
      c.quadraticCurveTo(-20, -18, 0, 10);
      c.closePath();
    }, gradV(ctx, -34, 34, [[0, "#6366f1"], [0.45, "#312e81"], [1, "#0f0d24"]]), INK, 2.7);
    // Сустав-наколенник и хитиновые щетинки
    inkShape(ctx, (c) => { c.arc(-41, -25, 5.2, 0, Math.PI * 2); }, "#818cf8", INK, 1.9);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-54, -4); ctx.lineTo(-62, -10);
    ctx.moveTo(-62, 10); ctx.lineTo(-70, 6);
    ctx.stroke();
    drawRimStroke(ctx, (c) => {
      c.moveTo(-4, -2); c.quadraticCurveTo(-22, -32, -40, -30); c.lineTo(-72, 26);
    }, "rgba(199, 210, 254, 0.48)", 1.4);
  });

  // Правая суставчатая лапа
  parts.legR = bakePart(92, 82, 10, 42, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-4, 2);
      c.quadraticCurveTo(20, -34, 42, -32);
      c.lineTo(76, 30);
      c.lineTo(68, 32);
      c.lineTo(40, -18);
      c.quadraticCurveTo(20, -18, 0, 10);
      c.closePath();
    }, gradV(ctx, -34, 34, [[0, "#4f46e5"], [0.45, "#252166"], [1, "#0b091c"]]), INK, 2.7);
    inkShape(ctx, (c) => { c.arc(41, -25, 5.2, 0, Math.PI * 2); }, "#6366f1", INK, 1.9);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(54, -4); ctx.lineTo(62, -10);
    ctx.moveTo(62, 10); ctx.lineTo(70, 6);
    ctx.stroke();
  });

  // Раздутое брюшко с хитиновым черепным узором и паутинными бородавками
  parts.abdomen = bakePart(104, 96, 52, 54, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(0, -44);
      c.bezierCurveTo(34, -46, 48, -16, 40, 14);
      c.bezierCurveTo(32, 34, 14, 38, 0, 36);
      c.bezierCurveTo(-14, 38, -32, 34, -40, 14);
      c.bezierCurveTo(-48, -16, -34, -46, 0, -44);
      c.closePath();
    }, gradR(ctx, -10, -18, 6, 0, 0, 50, [
      [0, "#6366f1"], [0.42, "#312e81"], [0.8, "#18143b"], [1, "#080614"]
    ]), INK, 3.1);

    // Глубокая тень по правому боку
    inkShape(ctx, (c) => {
      c.moveTo(14, -40); c.bezierCurveTo(44, -26, 46, 10, 26, 32);
      c.quadraticCurveTo(10, 12, 14, -40); c.closePath();
    }, "rgba(6, 4, 14, 0.58)", null);

    // Зловещий бледно-фиолетовый рунический узор (песочные часы / череп)
    inkShape(ctx, (c) => {
      c.moveTo(0, -32); c.lineTo(14, -18); c.lineTo(5, -6);
      c.lineTo(15, 8); c.lineTo(0, 22); c.lineTo(-15, 8);
      c.lineTo(-5, -6); c.lineTo(-14, -18); c.closePath();
    }, gradV(ctx, -32, 22, [[0, "#e9d5ff"], [0.55, "#a78bfa"], [1, "#5b21b6"]]), INK, 2.0);
    // Внутренние прорези-глазки на узоре
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-5, -16, 2.4, 0, Math.PI * 2); ctx.arc(5, -16, 2.4, 0, Math.PI * 2); ctx.fill();

    drawInkHatch(ctx, [
      [-34, -14, -20, -8], [-36, -2, -22, 4], [-30, 12, -18, 16],
      [20, -14, 34, -8], [22, -2, 36, 4], [18, 12, 30, 16]
    ], "rgba(6,4,12,0.72)", 1.35);

    drawRimStroke(ctx, (c) => {
      c.moveTo(-36, -6); c.bezierCurveTo(-40, -28, -22, -42, 0, -42);
    }, "rgba(199, 210, 254, 0.56)", 1.8);
  });

  // Головогрудь (хитиновый панцирь с острыми шипами и чёрной лобной пластиной)
  parts.head = bakePart(82, 66, 41, 34, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-26, -12);
      c.bezierCurveTo(-22, -28, 22, -28, 26, -12);
      c.bezierCurveTo(36, 2, 28, 22, 12, 26);
      c.lineTo(-12, 26);
      c.bezierCurveTo(-28, 22, -36, 2, -26, -12);
      c.closePath();
    }, gradV(ctx, -26, 26, [[0, "#4f46e5"], [0.5, "#1e1b4b"], [1, "#09071a"]]), INK, 2.9);

    // Чёрный провал лица вокруг 6 глаз
    inkShape(ctx, (c) => {
      c.ellipse(0, 6, 22, 14, 0, 0, Math.PI * 2);
    }, "#05030b", null);

    // Острые хитиновые гребни на голове
    drawInkHatch(ctx, [[-18, -16, -8, -8], [18, -16, 8, -8], [-26, 0, -18, 4], [26, 0, 18, 4]], "rgba(129,140,248,0.45)", 1.5);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-22, -16); c.quadraticCurveTo(0, -26, 22, -16);
    }, "rgba(224, 231, 255, 0.52)", 1.5);
  });

  // Ядовитые хелицеры-жвалы (левая и правая, раскрываются на укусе!)
  parts.fangL = bakePart(36, 44, 22, 10, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(4, -4); c.bezierCurveTo(-14, 0, -18, 18, -2, 30);
      c.bezierCurveTo(-6, 18, 2, 12, 8, 4); c.closePath();
    }, gradV(ctx, -4, 30, [[0, "#312e81"], [0.55, "#1e1b4b"], [1, "#c084fc"]]), INK, 2.2);
    // Капля яда на кончике
    inkShape(ctx, (c) => { c.arc(-2, 30, 3.0, 0, Math.PI * 2); }, "#a3e635", INK, 1.2);
  });

  parts.fangR = bakePart(36, 44, 14, 10, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-4, -4); c.bezierCurveTo(14, 0, 18, 18, 2, 30);
      c.bezierCurveTo(6, 18, -2, 12, -8, 4); c.closePath();
    }, gradV(ctx, -4, 30, [[0, "#312e81"], [0.55, "#1e1b4b"], [1, "#c084fc"]]), INK, 2.2);
    inkShape(ctx, (c) => { c.arc(2, 30, 3.0, 0, Math.PI * 2); }, "#a3e635", INK, 1.2);
  });

  return {
    shadowRx: 66,
    shadowRy: 13,
    auraY: -54,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const skitter = Math.sin(t * 4.8);
      const bob = Math.sin(t * 3.1);
      const recoil = Math.min(1, knockback / 16);

      const sx = -strike * 22 + windup * 10 + recoil * 14;
      const sy = -36 + bob * 3.2 - windup * 14 + strike * 10 + death * 28;
      const sRot = -strike * 0.14 + windup * 0.12 + recoil * 0.18 + death * 0.95;

      // 0. Тонкая серебристая паутинка сверху из свода склепа
      if (death < 0.5) {
        ctx.save();
        ctx.globalAlpha = 0.28 * (1 - death * 2);
        ctx.strokeStyle = "#c7d2fe"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(sx, -170); ctx.lineTo(sx, sy - 58); ctx.stroke();
        ctx.restore();
      }

      // 1. Задняя пара лап
      withBone(ctx, sx - 16, sy - 14, -0.18 + skitter * 0.14, 0.95, 0.95, () => drawPart(ctx, parts.legL, hitFlash));
      withBone(ctx, sx + 16, sy - 14, 0.18 - skitter * 0.14, 0.95, 0.95, () => drawPart(ctx, parts.legR, hitFlash));

      // 2. Раздутое брюшко сверху-сзади (тяжёлая инерция)
      withBone(ctx, sx, sy - 32, sRot * 0.6 + Math.sin(t * 2.4) * 0.05, 1 + bob * 0.035, 1 - bob * 0.03, () => {
        drawPart(ctx, parts.abdomen, hitFlash);
      });

      // 3. Средняя пара лап (основная опора)
      withBone(ctx, sx - 20, sy - 2, -0.04 - skitter * 0.12 + windup * 0.12, 1.04, 1.04, () => drawPart(ctx, parts.legL, hitFlash));
      withBone(ctx, sx + 20, sy - 2, 0.04 + skitter * 0.12 - windup * 0.12, 1.04, 1.04, () => drawPart(ctx, parts.legR, hitFlash));

      // 4. Передняя боевая пара лап (вздымаются вверх на замахе и бьют вниз!)
      const frontLRot = 0.12 + skitter * 0.12 + windup * 0.78 - strike * 0.65;
      const frontRRot = -0.12 - skitter * 0.12 - windup * 0.78 + strike * 0.65;
      withBone(ctx, sx - 18, sy + 8, frontLRot, 0.92, 0.92, () => drawPart(ctx, parts.legL, hitFlash));
      withBone(ctx, sx + 18, sy + 8, frontRRot, 0.92, 0.92, () => drawPart(ctx, parts.legR, hitFlash));

      // 5. Головогрудь + 6 глаз + раскрывающиеся ядовитые жвалы
      withBone(ctx, sx, sy + 2, sRot, 1, 1, () => {
        const fangSpread = 0.06 + Math.max(0, bob) * 0.08 + windup * 0.42 + strike * 0.55 + recoil * 0.3;
        withBone(ctx, -12, 18, fangSpread, 1, 1, () => drawPart(ctx, parts.fangL, hitFlash));
        withBone(ctx, 12, 18, -fangSpread, 1, 1, () => drawPart(ctx, parts.fangR, hitFlash));

        drawPart(ctx, parts.head, hitFlash);

        if (death < 0.7) {
          const ea = Math.max(0, 1 - death * 1.4);
          const ec = strike > 0.15 ? "#a3e635" : "#e879f9";
          // 2 главных глаза + 4 малых глаза по дуге
          drawGlowEye(ctx, -7, 7, 3.2 + strike * 0.8, ec, "#ffffff", ea);
          drawGlowEye(ctx, 7, 7, 3.2 + strike * 0.8, ec, "#ffffff", ea);
          drawGlowEye(ctx, -15, 2, 2.0, "#a78bfa", "#ffffff", ea * 0.9);
          drawGlowEye(ctx, 15, 2, 2.0, "#a78bfa", "#ffffff", ea * 0.9);
          drawGlowEye(ctx, -10, -2, 1.6, "#a78bfa", "#ffffff", ea * 0.8);
          drawGlowEye(ctx, 10, -2, 1.6, "#a78bfa", "#ffffff", ea * 0.8);
        }
      });

      // Ядовитый росчерк клыков и лап при ударе
      if (strike > 0.22) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.22) * 1.15;
        ctx.strokeStyle = "#bef264";
        ctx.lineWidth = 4.8 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(sx - 34, sy + 12, 38, Math.PI * 0.6, Math.PI * 1.3);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
