import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Основное тело Бехолдера-Наброска: рваный пергаментно-графитовый шар с зубастым оскалом!
  parts.body = bakePart(122, 122, 61, 61, (ctx) => {
    // Основная сфера с неровным "карандашным" двойным контуром
    inkShape(ctx, (c) => {
      c.moveTo(0, -48);
      c.bezierCurveTo(32, -48, 52, -24, 48, 8);
      c.bezierCurveTo(44, 38, 22, 50, 0, 48);
      c.bezierCurveTo(-24, 50, -46, 36, -48, 6);
      c.bezierCurveTo(-52, -24, -32, -48, 0, -48);
      c.closePath();
    }, gradR(ctx, -12, -16, 8, 0, 0, 54, [
      [0, "#f5ecd8"], [0.42, "#cbbba0"], [0.78, "#6f5d52"], [1, "#221826"]
    ]), INK, 3.1);

    // Характерная двойная "набросочная" графитовая обводка по краю
    ctx.strokeStyle = "rgba(8, 5, 11, 0.52)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(2, -1, 50, -0.4, Math.PI * 1.35); ctx.stroke();

    // Плотная крестообразная карандашная штриховка в тенях сферы
    drawInkHatch(ctx, [
      [18, -36, 36, -24], [24, -26, 42, -12], [26, -12, 44, 2],
      [22, 4, 40, 16], [-42, -22, -26, -14], [-44, -8, -28, 0],
      [-38, 8, -24, 16], [14, 24, 32, 32], [-30, 24, -14, 32]
    ], "rgba(18, 12, 24, 0.62)", 1.35);

    // Выделенная сквозная чаша для центрального Ока Мастера
    inkShape(ctx, (c) => {
      c.moveTo(-34, -10);
      c.quadraticCurveTo(0, -34, 34, -10);
      c.quadraticCurveTo(0, 14, -34, -10);
      c.closePath();
    }, gradV(ctx, -32, 14, [[0, "#12071e"], [0.5, "#3b0764"], [1, "#090412"]]), INK, 2.8);

    // Белок огромного налитого магией глаза
    inkShape(ctx, (c) => {
      c.moveTo(-29, -10);
      c.quadraticCurveTo(0, -28, 29, -10);
      c.quadraticCurveTo(0, 9, -29, -10);
      c.closePath();
    }, gradR(ctx, 0, -10, 4, 0, -10, 28, [[0, "#fffaff"], [0.65, "#f3e8ff"], [1, "#a21caf"]]), INK, 1.8);

    // Верхнее и нижнее морщинистые веки-штрихи
    drawRimStroke(ctx, (c) => {
      c.moveTo(-34, -14); c.quadraticCurveTo(0, -37, 34, -14);
    }, "rgba(232, 121, 249, 0.72)", 1.9);

    // Злобная широкая чернильная пасть с неровными зубами внизу
    inkShape(ctx, (c) => {
      c.moveTo(-30, 20);
      c.quadraticCurveTo(0, 14, 30, 20);
      c.bezierCurveTo(24, 42, -24, 42, -30, 20);
      c.closePath();
    }, "#0c0512", INK, 2.5);

    // Карандашные острые зубы сверху и снизу
    const teeth = [
      [-22, 19, -19, 30, -14, 18], [-10, 17, -7, 29, -2, 17], [3, 17, 7, 29, 11, 18], [15, 19, 19, 29, 23, 20],
      [-16, 36, -12, 26, -8, 37], [6, 37, 11, 26, 15, 36]
    ];
    teeth.forEach(([x0, y0, xt, yt, x1, y1]) => {
      inkShape(ctx, (c) => { c.moveTo(x0, y0); c.lineTo(xt, yt); c.lineTo(x1, y1); c.closePath(); }, "#faf5e8", INK, 1.4);
    });
  });

  // Малый глаз на конце каждого стебелька-щупальца
  parts.stalkEye = bakePart(30, 30, 15, 15, (ctx) => {
    inkShape(ctx, (c) => { c.arc(0, 0, 10.5, 0, Math.PI * 2); },
      gradR(ctx, -2, -2, 1, 0, 0, 11, [[0, "#f5ecd8"], [0.7, "#86198f"], [1, "#1e0a29"]]), INK, 2.2);
    inkShape(ctx, (c) => { c.arc(0, 0, 6.2, 0, Math.PI * 2); }, "#fdf4ff", INK, 1.3);
    inkShape(ctx, (c) => { c.arc(0, 0, 2.8, 0, Math.PI * 2); }, "#d946ef", INK, 0.9);
  });

  // Парящий рядом КАРАНДАШ-КОПЬЁ МАСТЕРА (бьёт острым графитовым жалом при атаке!)
  parts.pencilSpear = bakePart(44, 128, 22, 66, (ctx) => {
    // Шестигранный корпус деревянного карандаша с латунным ободком и ластиком сверху
    inkShape(ctx, (c) => { c.roundRect(-8, -54, 16, 14, 3); }, "#f472b6", INK, 2.1); // ластик
    inkShape(ctx, (c) => { c.roundRect(-9, -42, 18, 12, 1); }, gradL(ctx, -9, -36, 9, -36, [[0, "#fef08a"], [0.5, "#d97706"], [1, "#78350f"]]), INK, 2.0);
    inkShape(ctx, (c) => {
      c.moveTo(-8, -30); c.lineTo(8, -30); c.lineTo(8, 30); c.lineTo(-8, 30); c.closePath();
    }, gradL(ctx, -8, 0, 8, 0, [[0, "#c084fc"], [0.45, "#7e22ce"], [1, "#2e1065"]]), INK, 2.4);

    // Грань карандаша
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-3, -29); ctx.lineTo(-3, 29); ctx.stroke();

    // Остро заточенный деревянный конус + блестящий графитовый грифель!
    inkShape(ctx, (c) => {
      c.moveTo(-8, 30); c.lineTo(8, 30); c.lineTo(0, 58); c.closePath();
    }, gradL(ctx, -8, 30, 8, 56, [[0, "#f5deb3"], [0.6, "#b48650"], [1, "#5c3b1e"]]), INK, 2.3);
    inkShape(ctx, (c) => {
      c.moveTo(-3.2, 46); c.lineTo(3.2, 46); c.lineTo(0, 58); c.closePath();
    }, "#0f172a", INK, 1.5);
  });

  // Координаты 5 стебельков-глаз (как у классического Бехолдера!)
  const STALKS = [
    { bx: -34, by: -32, tx: -66, ty: -64, ph: 0.2 },
    { bx: -16, by: -44, tx: -34, ty: -82, ph: 1.5 },
    { bx: 0,   by: -48, tx: 4,   ty: -88, ph: 2.7 },
    { bx: 18,  by: -44, tx: 42,  ty: -80, ph: 4.0 },
    { bx: 36,  by: -30, tx: 68,  ty: -58, ph: 5.1 }
  ];

  return {
    shadowRx: 54,
    shadowRy: 11,
    auraY: -84,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const hover = Math.sin(t * 2.8) * 6.5;
      const sway = Math.sin(t * 2.1);
      const recoil = Math.min(1, knockback / 16);

      const ex = -strike * 28 + windup * 12 + recoil * 15;
      const ey = -84 + hover - windup * 8 + strike * 6 + death * 56;
      const eRot = sway * 0.06 - strike * 0.16 + windup * 0.14 + recoil * 0.24 + death * 0.8;

      // 1. Главный корпус Бехолдера-Наброска
      withBone(ctx, ex, ey, eRot, 1 + Math.sin(t * 3.4) * 0.025, 1 - Math.sin(t * 3.4) * 0.025, () => {
        // 5 извивающихся чернильных стебельков с малыми глазами!
        for (let i = 0; i < STALKS.length; i++) {
          const st = STALKS[i];
          const w1 = Math.sin(t * 3.4 + st.ph) * 10 + strike * 10;
          const w2 = Math.cos(t * 2.8 + st.ph) * 8;
          const tipX = st.tx + w1;
          const tipY = st.ty + w2 - windup * 8;
          const cx1 = (st.bx + tipX) * 0.5 - w2 * 0.9;
          const cy1 = (st.by + tipY) * 0.5 - 10;

          ctx.lineCap = "round";
          ctx.strokeStyle = INK; ctx.lineWidth = 8.4;
          ctx.beginPath(); ctx.moveTo(st.bx, st.by); ctx.quadraticCurveTo(cx1, cy1, tipX, tipY); ctx.stroke();
          ctx.strokeStyle = "#86198f"; ctx.lineWidth = 4.2;
          ctx.beginPath(); ctx.moveTo(st.bx, st.by); ctx.quadraticCurveTo(cx1, cy1, tipX, tipY); ctx.stroke();

          withBone(ctx, tipX, tipY, Math.sin(t * 3 + st.ph) * 0.25, 0.88, 0.88, () => {
            drawPart(ctx, parts.stalkEye, hitFlash);
          });
        }

        // Основной пергаментно-графитовый шар
        drawPart(ctx, parts.body, hitFlash);

        // Живой рыскающий зрачок главного глаза (резко сужается на ударе!)
        if (death < 0.7) {
          const ea = Math.max(0, 1 - death * 1.4);
          const lookX = Math.sin(t * 1.7) * 7 - strike * 6;
          const lookY = -10 + Math.cos(t * 2.3) * 2.5;

          // Радужка
          inkShape(ctx, (c) => { c.arc(lookX, lookY, 13.5, 0, Math.PI * 2); },
            gradR(ctx, lookX - 2, lookY - 2, 2, lookX, lookY, 14, [[0, "#f5d0fe"], [0.5, "#d946ef"], [1, "#581c87"]]), INK, 2.0);
          // Вертикальный щелевидный зрачок
          inkShape(ctx, (c) => {
            c.ellipse(lookX, lookY, Math.max(2.0, 5.2 - strike * 2.6), 10.5, 0, 0, Math.PI * 2);
          }, "#07020c", null);
          drawGlowEye(ctx, lookX - 3, lookY - 3, 3.2 + strike * 1.4, "#f0abfc", "#ffffff", ea);
        }

        // Парящий рядом заточенный КАРАНДАШ-КОПЬЁ (наводится и колет при атаке!)
        const penX = -56 - strike * 22 + windup * 18;
        const penY = 4 + Math.sin(t * 3.1) * 5 - windup * 12;
        const penRot = 0.65 + Math.sin(t * 2.4) * 0.08 + windup * 0.48 - strike * 0.95;
        withBone(ctx, penX, penY, penRot, 0.94, 0.94, () => {
          drawPart(ctx, parts.pencilSpear, hitFlash);
        });
      });

      // Фиолетово-чернильный росчерк удара
      if (strike > 0.18) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.18) * 1.18;
        ctx.strokeStyle = "#e879f9";
        ctx.lineWidth = 7.2 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(ex - 48, ey + 6, 56, Math.PI * 0.60, Math.PI * 1.42);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.8 * strike;
        ctx.beginPath();
        ctx.arc(ex - 54, ey + 6, 48, Math.PI * 0.66, Math.PI * 1.36);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
