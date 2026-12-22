import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Разлом-портал за Ширмой Мастера (крутится позади запястья!)
  parts.portalRing = bakePart(182, 182, 91, 91, (ctx) => {
    // Вихревой рваный портал измерений
    inkShape(ctx, (c) => { c.arc(0, 0, 72, 0, Math.PI * 2); },
      gradR(ctx, 0, 0, 12, 0, 0, 74, [
        [0, "#05020d"], [0.55, "#2e1065"], [0.85, "#86198f"], [1, "rgba(232,121,249,0)"]
      ]), null);

    // Внешний рунный обод с 12 зубцами-метками циферблата судьбы
    ctx.strokeStyle = "#e879f9"; ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(103, 232, 249, 0.72)"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const isCard = i % 3 === 0;
      const r1 = isCard ? 86 : 78;
      inkShape(ctx, (c) => {
        c.moveTo(Math.cos(a - 0.08) * 62, Math.sin(a - 0.08) * 62);
        c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        c.lineTo(Math.cos(a + 0.08) * 62, Math.sin(a + 0.08) * 62);
        c.closePath();
      }, isCard ? "#f0abfc" : "#67e8f9", INK, 1.6);
    }
  });

  // Богато расшитая бархатно-золотая манжета рукава Мастера Подземелий!
  parts.cuff = bakePart(114, 72, 57, 20, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-36, -6); c.quadraticCurveTo(0, -14, 36, -6);
      c.lineTo(48, 38); c.quadraticCurveTo(0, 48, -48, 38); c.closePath();
    }, gradL(ctx, -48, 16, 48, 16, [[0, "#581c87"], [0.45, "#2e1065"], [1, "#0b0416"]]), INK, 3.1);

    // Золотой резной манжетный обруч с 3 руническими пуговицами
    inkShape(ctx, (c) => {
      c.moveTo(-39, 4); c.quadraticCurveTo(0, -4, 39, 4);
      c.lineTo(42, 18); c.quadraticCurveTo(0, 10, -42, 18); c.closePath();
    }, gradV(ctx, -4, 18, [[0, "#fef08a"], [0.5, "#d97706"], [1, "#78350f"]]), INK, 2.3);

    [-22, 0, 22].forEach((bx) => {
      inkShape(ctx, (c) => { c.arc(bx, 9, 4.2, 0, Math.PI * 2); }, "#e879f9", INK, 1.4);
    });
    drawInkHatch(ctx, [[-34, 22, -38, 36], [-12, 22, -14, 38], [12, 22, 14, 38], [34, 22, 38, 36]], "rgba(6,2,12,0.75)", 1.4);
  });

  // Монументальная ладонь Руки Мастера в обсидианово-фиолетовой перчатке с золотыми пластинами и ГЛАЗОМ В ЦЕНТРЕ!
  parts.palm = bakePart(122, 114, 61, 68, (ctx) => {
    // Анатомическая форма мощной ладони
    inkShape(ctx, (c) => {
      c.moveTo(-32, 30);
      c.bezierCurveTo(-48, 8, -50, -24, -38, -42);
      c.quadraticCurveTo(0, -54, 38, -42);
      c.bezierCurveTo(50, -22, 46, 10, 32, 30);
      c.quadraticCurveTo(0, 40, -32, 30);
      c.closePath();
    }, gradL(ctx, -48, -46, 48, 36, [
      [0, "#6b21a8"], [0.35, "#3b0764"], [0.75, "#1a0633"], [1, "#080212"]
    ]), INK, 3.3);

    // Золотой каркас-оправа вокруг Всевидящего Ока в центре ладони!
    inkShape(ctx, (c) => {
      c.moveTo(-32, -8); c.quadraticCurveTo(0, -34, 32, -8);
      c.quadraticCurveTo(0, 18, -32, -8); c.closePath();
    }, gradV(ctx, -32, 18, [[0, "#fef08a"], [0.5, "#d97706"], [1, "#78350f"]]), INK, 2.5);

    // Белок Ока Мастера в ладони
    inkShape(ctx, (c) => {
      c.moveTo(-25, -8); c.quadraticCurveTo(0, -25, 25, -8);
      c.quadraticCurveTo(0, 10, -25, -8); c.closePath();
    }, gradR(ctx, 0, -8, 3, 0, -8, 25, [[0, "#ffffff"], [0.65, "#f5d0fe"], [1, "#86198f"]]), INK, 1.8);

    // Гравюрные линии ладони и обсидиановые костяшки
    drawInkHatch(ctx, [
      [-36, 6, -18, 16], [18, 16, 36, 6], [-26, 20, -6, 26], [6, 26, 26, 20]
    ], "rgba(6, 2, 12, 0.72)", 1.4);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-34, 24); c.bezierCurveTo(-46, 4, -46, -22, -36, -40);
    }, "rgba(240, 171, 252, 0.65)", 1.8);
  });

  // Универсальный бронированный суставчатый палец с золотым перстнем и обсидиановым когтем!
  function makeFinger(len, width, ringColor) {
    return bakePart(width + 26, len + 26, (width + 26) / 2, len + 12, (ctx) => {
      const hw = width * 0.5;
      // Первая и вторая фаланги в латной перчатке
      inkShape(ctx, (c) => {
        c.moveTo(-hw, 6);
        c.bezierCurveTo(-hw * 1.1, -len * 0.35, -hw * 0.95, -len * 0.72, -hw * 0.6, -len * 0.86);
        c.lineTo(0, -len); // острый коготь-наконечник!
        c.lineTo(hw * 0.6, -len * 0.86);
        c.bezierCurveTo(hw * 0.95, -len * 0.72, hw * 1.1, -len * 0.35, hw, 6);
        c.quadraticCurveTo(0, 11, -hw, 6);
        c.closePath();
      }, gradL(ctx, -hw, -len, hw, 6, [[0, "#9333ea"], [0.45, "#3b0764"], [1, "#120420"]]), INK, 2.6);

      // Золотой сустав-фаланга + драгоценный перстень Мастера!
      inkShape(ctx, (c) => { c.roundRect(-hw * 0.96, -len * 0.42, width * 0.96, 8, 2); },
        gradV(ctx, -len * 0.42, -len * 0.42 + 8, [[0, "#fef08a"], [1, "#b45309"]]), INK, 1.7);
      if (ringColor) {
        inkShape(ctx, (c) => { c.arc(0, -len * 0.42 + 4, 3.8, 0, Math.PI * 2); }, ringColor, INK, 1.2);
      }

      // Острый золотисто-стальной коготь на кончике
      inkShape(ctx, (c) => {
        c.moveTo(-hw * 0.55, -len * 0.82); c.lineTo(0, -len - 4); c.lineTo(hw * 0.55, -len * 0.82);
        c.quadraticCurveTo(0, -len * 0.74, -hw * 0.55, -len * 0.82); c.closePath();
      }, "#fef08a", INK, 1.6);

      drawRimStroke(ctx, (c) => { c.moveTo(-hw * 0.8, 0); c.lineTo(-hw * 0.65, -len * 0.78); }, "rgba(240, 171, 252, 0.58)", 1.4);
    });
  }

  parts.thumb  = makeFinger(56, 22, "#38bdf8");
  parts.index  = makeFinger(72, 18, "#e879f9");
  parts.middle = makeFinger(80, 19, "#f43f5e");
  parts.ring   = makeFinger(72, 18, "#fbbf24");
  parts.pinky  = makeFinger(58, 16, "#22d3ee");

  // Живая проекция вращающегося 4D-Тессеракта, парящего в пальцах Мастера!
  function drawTesseract(ctx, cx, cy, size, t, phase2) {
    ctx.save();
    ctx.translate(cx, cy);
    const verts = [];
    for (let i = 0; i < 8; i++) {
      verts.push([(i & 1 ? 1 : -1), (i & 2 ? 1 : -1), (i & 4 ? 1 : -1)]);
    }
    const spd = phase2 ? 2.1 : 1.05;
    const ay = t * spd, ax = t * spd * 0.68;
    const cyA = Math.cos(ay), syA = Math.sin(ay);
    const cxA = Math.cos(ax), sxA = Math.sin(ax);
    const proj = (v, sc) => {
      let x = v[0] * cyA - v[2] * syA;
      let z = v[0] * syA + v[2] * cyA;
      let y = v[1] * cxA - z * sxA;
      z = v[1] * sxA + z * cxA;
      const p = 1 / (3.3 - z * 0.6);
      return [x * p * sc, y * p * sc];
    };
    const edges = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
    const outer = verts.map(v => proj(v, size * 1.42));
    const inner = verts.map(v => proj(v, size * 0.72));

    ctx.strokeStyle = phase2 ? "#fb7185" : "#67e8f9";
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    for (const [a, b] of edges) { ctx.moveTo(outer[a][0], outer[a][1]); ctx.lineTo(outer[b][0], outer[b][1]); }
    ctx.stroke();

    ctx.strokeStyle = phase2 ? "#fde047" : "#f0abfc";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const [a, b] of edges) { ctx.moveTo(inner[a][0], inner[a][1]); ctx.lineTo(inner[b][0], inner[b][1]); }
    for (let i = 0; i < 8; i++) { ctx.moveTo(outer[i][0], outer[i][1]); ctx.lineTo(inner[i][0], inner[i][1]); }
    ctx.stroke();
    ctx.restore();
  }

  return {
    shadowRx: 78,
    shadowRy: 15,
    auraY: -86,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death, bossPhase2 } = state;
      const { windup, strike } = attackCurve(lunge);

      const p2 = !!bossPhase2;
      const hover = Math.sin(t * (p2 ? 3.2 : 2.1)) * 6.5;
      const sway = Math.sin(t * 1.7);
      const recoil = Math.min(1, knockback / 16);

      const hx = -strike * 26 + windup * 12 + recoil * 15;
      const hy = -68 + hover - windup * 10 + strike * 12 + death * 48;
      const hRot = sway * 0.05 - strike * 0.22 + windup * 0.16 + recoil * 0.24 + death * 0.65;

      // 1. Вращающийся разлом измерений позади Руки Мастера!
      withBone(ctx, hx * 0.45, hy - 14, t * (p2 ? -0.95 : -0.35), p2 ? 1.12 : 1.0, p2 ? 1.12 : 1.0, () => {
        drawPart(ctx, parts.portalRing, hitFlash * 0.45);
      });

      // 2. Главная кость — Рука Мастера
      withBone(ctx, hx, hy, hRot, 1, 1, () => {
        // В Фазе 2: светящиеся нити кукловода спускаются вниз от кончиков пальцев!
        if (p2 && death < 0.7) {
          ctx.save();
          ctx.globalAlpha = (0.34 + Math.sin(t * 6) * 0.12) * (1 - death);
          ctx.strokeStyle = "#f472b6"; ctx.lineWidth = 1.4;
          [-56, -24, 0, 26, 52].forEach((sx, idx) => {
            ctx.beginPath();
            ctx.moveTo(sx, -84 + Math.sin(t * 4 + idx) * 6);
            ctx.lineTo(sx * 1.25, 72);
            ctx.stroke();
          });
          ctx.restore();
        }

        // 5 НЕЗАВИСИМО ПОДВИЖНЫХ ПАЛЬЦЕВ (шевелятся как у кукловода и сжимаются в когтистый захват на ударе!)
        const curl = strike * 0.42 - windup * 0.28 + recoil * 0.2;
        const f1 = Math.sin(t * 2.8) * 0.10;
        const f2 = Math.sin(t * 2.8 - 0.6) * 0.10;
        const f3 = Math.sin(t * 2.8 - 1.2) * 0.10;
        const f4 = Math.sin(t * 2.8 - 1.8) * 0.10;

        // Большой палец (слева сбоку)
        withBone(ctx, -38, 0, -0.78 + f1 + curl * 0.7, 1, 1, () => drawPart(ctx, parts.thumb, hitFlash));
        // Указательный
        withBone(ctx, -28, -42, -0.26 + f2 + curl * 0.45, 1, 1, () => drawPart(ctx, parts.index, hitFlash));
        // Средний (самый высокий)
        withBone(ctx, -2, -48, -0.02 + f3 + curl * 0.2, 1, 1, () => drawPart(ctx, parts.middle, hitFlash));
        // Безымянный
        withBone(ctx, 22, -44, 0.22 + f4 - curl * 0.35, 1, 1, () => drawPart(ctx, parts.ring, hitFlash));
        // Мизинец
        withBone(ctx, 38, -32, 0.48 + f1 - curl * 0.55, 1, 1, () => drawPart(ctx, parts.pinky, hitFlash));

        // Бархатная манжета Мастера снизу
        withBone(ctx, 0, 26, sway * 0.04, 1, 1, () => drawPart(ctx, parts.cuff, hitFlash));

        // Ладонь с Всевидящим Оком Мастера!
        drawPart(ctx, parts.palm, hitFlash);

        // Живой зрачок в центре ладони (в Фазе 2 вспыхивает багрово-розовой яростью!)
        if (death < 0.7) {
          const ea = Math.max(0, 1 - death * 1.4);
          const lx = Math.sin(t * 1.9) * 6 - strike * 5;
          const ly = -8 + Math.cos(t * 2.4) * 2;
          const irisOuter = p2 ? "#f43f5e" : "#d946ef";
          const irisInner = p2 ? "#fef08a" : "#67e8f9";

          inkShape(ctx, (c) => { c.arc(lx, ly, p2 ? 13.5 : 11.5, 0, Math.PI * 2); },
            gradR(ctx, lx, ly, 2, lx, ly, 14, [[0, irisInner], [0.5, irisOuter], [1, "#3b0764"]]), INK, 1.9);
          inkShape(ctx, (c) => {
            c.ellipse(lx, ly, Math.max(1.8, (p2 ? 3.2 : 4.6) - strike * 2.0), 10.2, 0, 0, Math.PI * 2);
          }, "#06010a", null);
          drawGlowEye(ctx, lx - 2.5, ly - 2.5, 3.6 + (p2 ? 1.4 : 0) + strike * 1.4, irisOuter, "#ffffff", ea);

          // Парящий 4D-Тессеракт над кончиками пальцев!
          const tx = -4, ty = -104 + Math.sin(t * 3.0) * 4 - windup * 10;
          drawGlowEye(ctx, tx, ty, (p2 ? 9.5 : 6.8) + Math.sin(t * 5.2) * 1.5, p2 ? "#f43f5e" : "#22d3ee", "#ffffff", 0.72 * ea);
          drawTesseract(ctx, tx, ty, p2 ? 22 : 18, t, p2);
        }
      });

      // Финальный росчерк реальности при атаке Руки Мастера!
      if (strike > 0.16) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.16) * 1.18;
        ctx.lineCap = "round";
        for (let k = -1; k <= 1; k++) {
          ctx.strokeStyle = p2 ? (k === 0 ? "#fef08a" : "#f43f5e") : (k === 0 ? "#67e8f9" : "#e879f9");
          ctx.lineWidth = (6.5 - Math.abs(k) * 1.4) * strike;
          ctx.beginPath();
          ctx.arc(hx - 44 + k * 11, hy - 14 + k * 8, 72, Math.PI * 0.54, Math.PI * 1.48);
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
