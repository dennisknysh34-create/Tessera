import {
  INK, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, gradR, inkShape, drawInkHatch, drawRimStroke, drawGlowEye
} from "../artKit.js?v=14";

function drawEyeBand(ctx, x, y, w, h, eyeCol = "#ffd578") {
  inkShape(ctx, (c) => {
    c.roundRect(x - w * 0.5, y - h * 0.5, w, h, 3);
  }, "#07050a", INK, 1.5);
  ctx.fillStyle = eyeCol;
  ctx.beginPath();
  ctx.ellipse(x - w * 0.24, y, 2.5, 1.7, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.24, y, 2.5, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawMug(ctx, x, y, metallic = true) {
  ctx.save();
  ctx.translate(x, y);
  // Ручка справа снаружи
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.arc(8.5, 0, 5.2, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();
  ctx.strokeStyle = metallic ? "#8a94a8" : "#8c5730";
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Тело кружки
  inkShape(ctx, (c) => {
    c.roundRect(-8.5, -10, 17, 20, 3);
  }, gradL(ctx, -8.5, 0, 8.5, 0, metallic
    ? [[0, "#b8c2d4"], [0.55, "#606a7c"], [1, "#282e3b"]]
    : [[0, "#9c6236"], [0.55, "#5e381d"], [1, "#2b170c"]]
  ), INK, 2.1);

  // Шапка пены
  ctx.fillStyle = "#fff5d6";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-4, -10, 4.2, 0, Math.PI * 2);
  ctx.arc(1, -11.5, 4.8, 0, Math.PI * 2);
  ctx.arc(5.5, -9.5, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTesseractMini(ctx, cx, cy, size, t) {
  ctx.save();
  ctx.translate(cx, cy);
  const verts = [];
  for (let i = 0; i < 8; i++) {
    verts.push([(i & 1 ? 1 : -1), (i & 2 ? 1 : -1), (i & 4 ? 1 : -1)]);
  }
  const ay = t * 1.15, ax = t * 0.78;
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
  const outer = verts.map((v) => proj(v, size * 1.45));
  const inner = verts.map((v) => proj(v, size * 0.72));

  ctx.strokeStyle = "#67e8f9";
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (const [a, b] of edges) {
    ctx.moveTo(outer[a][0], outer[a][1]);
    ctx.lineTo(outer[b][0], outer[b][1]);
  }
  ctx.stroke();

  ctx.strokeStyle = "#f0abfc";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  for (const [a, b] of edges) {
    ctx.moveTo(inner[a][0], inner[a][1]);
    ctx.lineTo(inner[b][0], inner[b][1]);
  }
  for (let i = 0; i < 8; i++) {
    ctx.moveTo(outer[i][0], outer[i][1]);
    ctx.lineTo(inner[i][0], inner[i][1]);
  }
  ctx.stroke();
  ctx.restore();
}

export function createTavernHeroes() {
  const parts = {};

  // --- [1] ТРАКТИРЩИК (за барной стойкой) ---
  parts.keeperBody = bakePart(74, 68, 37, 50, (ctx) => {
    // Белая рубаха и кожаный фартук
    inkShape(ctx, (c) => {
      c.moveTo(-26, 12); c.lineTo(-22, -28); c.quadraticCurveTo(0, -36, 22, -28);
      c.lineTo(26, 12); c.closePath();
    }, gradV(ctx, -34, 12, [[0, "#d8ccb2"], [1, "#82745e"]]), INK, 2.5);
    inkShape(ctx, (c) => {
      c.moveTo(-16, -24); c.lineTo(16, -24); c.lineTo(20, 12); c.lineTo(-20, 12); c.closePath();
    }, gradV(ctx, -24, 12, [[0, "#6e4326"], [1, "#331d10"]]), INK, 2.2);
    drawInkHatch(ctx, [[-12, -12, 12, -12], [-14, -2, 14, -2]], "rgba(8,6,12,0.45)", 1.1);
  });
  parts.keeperHead = bakePart(52, 52, 26, 30, (ctx) => {
    inkShape(ctx, (c) => { c.roundRect(-14, -20, 28, 30, 7); },
      gradV(ctx, -20, 10, [[0, "#d9a276"], [1, "#8c5b3c"]]), INK, 2.4);
    // Пышные седеющие волосы и усы
    inkShape(ctx, (c) => {
      c.moveTo(-16, -12); c.quadraticCurveTo(0, -28, 16, -12);
      c.lineTo(14, -18); c.quadraticCurveTo(0, -22, -14, -18); c.closePath();
    }, "#52463f", INK, 2.0);
    drawEyeBand(ctx, 0, -6, 22, 7.5, "#ffe49c");
    // Улыбчивые усы и короткая бородка
    inkShape(ctx, (c) => {
      c.moveTo(-14, 2); c.quadraticCurveTo(0, -2, 14, 2);
      c.quadraticCurveTo(0, 12, -14, 2); c.closePath();
    }, "#5c4d44", INK, 1.9);
  });
  parts.keeperArm = bakePart(42, 46, 14, 14, (ctx) => {
    inkShape(ctx, (c) => { c.roundRect(-6, -4, 15, 22, 4); }, "#c4b698", INK, 2.1);
    // Тряпка и кружка в руке
    drawMug(ctx, 11, 14, false);
    inkShape(ctx, (c) => { c.roundRect(2, 6, 11, 9, 2); }, "#f5ecd8", INK, 1.6);
  });

  // --- [2] СТРАЖ (чистый вертикальный щит слева + рукавица на кромке + кружка справа!) ---
  parts.wardenShield = bakePart(56, 86, 28, 42, (ctx) => {
    // Классический вертикальный каплевидный готический щит
    inkShape(ctx, (c) => {
      c.moveTo(-22, -34); c.quadraticCurveTo(0, -40, 22, -34);
      c.bezierCurveTo(24, -4, 18, 22, 0, 40);
      c.bezierCurveTo(-18, 22, -24, -4, -22, -34); c.closePath();
    }, gradL(ctx, -22, -36, 22, 40, [[0, "#8fa0b5"], [0.45, "#475569"], [1, "#1e293b"]]), INK, 2.8);
    // Чистая внутренняя рамка и сияющий голубой кварцевый кристалл
    inkShape(ctx, (c) => {
      c.moveTo(-15, -27); c.quadraticCurveTo(0, -32, 15, -27);
      c.bezierCurveTo(17, -4, 12, 16, 0, 30);
      c.bezierCurveTo(-12, 16, -17, -4, -15, -27); c.closePath();
    }, "#172554", "#93c5fd", 1.5);
    inkShape(ctx, (c) => {
      c.moveTo(0, -18); c.lineTo(10, -2); c.lineTo(0, 16); c.lineTo(-10, -2); c.closePath();
    }, gradV(ctx, -18, 16, [[0, "#e0f2fe"], [0.5, "#60a5fa"], [1, "#1d4ed8"]]), INK, 1.9);
    // Заклёпки по ободу
    ctx.fillStyle = "#e2e8f0";
    [[-17, -24], [17, -24], [-15, 2], [15, 2]].forEach(([rx, ry]) => {
      ctx.beginPath(); ctx.arc(rx, ry, 1.7, 0, Math.PI * 2); ctx.fill();
    });
    drawRimStroke(ctx, (c) => { c.moveTo(-20, -31); c.bezierCurveTo(-21, -2, -14, 18, -2, 36); }, "rgba(255,204,128,0.62)", 1.6);
  });
  parts.wardenBody = bakePart(96, 78, 48, 56, (ctx) => {
    // Кольчужная грудь с диагональной кожаной перевязью
    inkShape(ctx, (c) => {
      c.moveTo(-30, 16); c.lineTo(-34, -26); c.quadraticCurveTo(0, -38, 34, -26);
      c.lineTo(30, 16); c.closePath();
    }, gradL(ctx, -34, -32, 34, 16, [[0, "#64748b"], [0.55, "#334155"], [1, "#161d29"]]), INK, 2.7);
    // Сетка кольчуги
    drawInkHatch(ctx, [
      [-24, -18, 20, 12], [-26, -6, 12, 16], [-12, -24, 24, 2],
      [24, -18, -20, 12], [26, -6, -12, 16], [12, -24, -24, 2]
    ], "rgba(8,6,12,0.42)", 1.0);
    // Кожаная перевязь
    inkShape(ctx, (c) => {
      c.moveTo(-20, -28); c.lineTo(-8, -30); c.lineTo(26, 16); c.lineTo(14, 16); c.closePath();
    }, "#5e3418", INK, 2.1);
    // Массивные латные наплечники с заклёпками и тёплым бликом от камина слева
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 16, -34); c.lineTo(s * 42, -24); c.lineTo(s * 44, -2);
        c.lineTo(s * 24, 4); c.lineTo(s * 16, -14); c.closePath();
      }, gradV(ctx, -34, 4, [[0, "#94a3b8"], [0.55, "#475569"], [1, "#1e293b"]]), INK, 2.6);
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(s * 28, -22, 2.0, 0, Math.PI * 2);
      ctx.arc(s * 36, -12, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawRimStroke(ctx, (c) => { c.moveTo(-40, -22); c.lineTo(-42, -3); }, "rgba(255,190,98,0.75)", 2.1);
  });
  parts.wardenHead = bakePart(54, 58, 27, 34, (ctx) => {
    inkShape(ctx, (c) => { c.roundRect(-15, -22, 30, 32, 6); },
      gradV(ctx, -22, 10, [[0, "#c89268"], [1, "#7c5035"]]), INK, 2.5);
    // Шрам через бровь и скулу
    ctx.strokeStyle = "#8f2428"; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(-8, -20); ctx.lineTo(-4, 4); ctx.stroke();
    // Короткая седая стрижка-ёжик
    inkShape(ctx, (c) => {
      c.moveTo(-16, -14); c.lineTo(-15, -26); c.quadraticCurveTo(0, -30, 15, -26);
      c.lineTo(16, -14); c.closePath();
    }, "#737d8c", INK, 2.3);
    drawEyeBand(ctx, 0, -8, 24, 8, "#fbbf24");
    // Густая ухоженная седая борода со штриховкой
    inkShape(ctx, (c) => {
      c.moveTo(-15, 0); c.lineTo(15, 0); c.lineTo(12, 14); c.lineTo(0, 19); c.lineTo(-12, 14); c.closePath();
    }, gradV(ctx, 0, 19, [[0, "#94a3b8"], [1, "#475569"]]), INK, 2.3);
    drawInkHatch(ctx, [[-10, 4, -6, 14], [-3, 4, -1, 16], [5, 4, 3, 16], [10, 4, 8, 13]], "rgba(8,6,12,0.55)", 1.1);
  });
  // Левая латная рукавица, чётко лежащая сверху на кромке щита (4 пальца!)
  parts.wardenShieldHand = bakePart(34, 32, 17, 16, (ctx) => {
    inkShape(ctx, (c) => { c.roundRect(-12, -8, 24, 15, 5); },
      gradV(ctx, -8, 7, [[0, "#cbd5e1"], [1, "#475569"]]), INK, 2.2);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    [-6, 0, 6].forEach((fx) => { ctx.beginPath(); ctx.moveTo(fx, -6); ctx.lineTo(fx, 6); ctx.stroke(); });
  });
  // Правая рука с железной кружкой эля (отдельно от щита!)
  parts.wardenMugArm = bakePart(42, 46, 14, 16, (ctx) => {
    inkShape(ctx, (c) => { c.roundRect(-8, -6, 16, 22, 4); }, "#475569", INK, 2.2);
    drawMug(ctx, 10, 12, true);
    // Пальцы поверх ручки кружки
    inkShape(ctx, (c) => { c.roundRect(1, 7, 8, 9, 2); }, "#cbd5e1", INK, 1.6);
  });

  // --- [3] ПУТНИК (потрёпанный плащ, шарф, походные ремни) ---
  parts.wandererBody = bakePart(88, 76, 44, 54, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-30, 16); c.lineTo(-34, -22); c.quadraticCurveTo(0, -34, 34, -22);
      c.lineTo(30, 16); c.closePath();
    }, gradV(ctx, -32, 16, [[0, "#5c4a35"], [1, "#261c14"]]), INK, 2.7);
    // Дорожный плащ с драпировкой-шарфом на плечах
    inkShape(ctx, (c) => {
      c.moveTo(-34, -22); c.quadraticCurveTo(0, -10, 34, -22);
      c.lineTo(28, -4); c.quadraticCurveTo(0, 6, -28, -4); c.closePath();
    }, gradV(ctx, -24, 6, [[0, "#9c7c48"], [1, "#4f3a1e"]]), INK, 2.3);
    // Перевязь с медной пряжкой
    inkShape(ctx, (c) => {
      c.moveTo(-18, -14); c.lineTo(-8, -16); c.lineTo(18, 16); c.lineTo(8, 16); c.closePath();
    }, "#4a2a14", INK, 2.0);
    inkShape(ctx, (c) => { c.roundRect(-5, -2, 11, 11, 2); }, "#e2b258", INK, 1.8);
    drawInkHatch(ctx, [[-26, -2, -16, 12], [16, -2, 26, 12]], "rgba(8,6,12,0.5)", 1.2);
  });
  parts.wandererHead = bakePart(54, 56, 27, 32, (ctx) => {
    inkShape(ctx, (c) => { c.roundRect(-14, -20, 28, 30, 7); },
      gradV(ctx, -20, 10, [[0, "#d49c70"], [1, "#855537"]]), INK, 2.4);
    // Взъерошенные каштановые волосы
    inkShape(ctx, (c) => {
      c.moveTo(-17, -8); c.bezierCurveTo(-18, -28, 0, -32, 16, -24);
      c.lineTo(18, -8); c.lineTo(10, -16); c.lineTo(2, -12); c.lineTo(-6, -18); c.lineTo(-14, -10); c.closePath();
    }, "#3b2416", INK, 2.3);
    drawEyeBand(ctx, 0, -6, 22, 7.5, "#ffe49c");
    // Лёгкая дорожная щетина и царапина
    ctx.strokeStyle = "#8f2428"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-9, 1); ctx.lineTo(-4, 6); ctx.stroke();
    drawInkHatch(ctx, [[-8, 6, 8, 6], [-6, 9, 6, 9]], "rgba(32,18,10,0.45)", 1.0);
  });

  // --- [4] ШУЛЕР (широкополая шляпа с алым пером и картой, камзол, подбрасывает янтарный d6!) ---
  parts.rogueBody = bakePart(86, 76, 43, 54, (ctx) => {
    // Багровый бархатный камзол с золотым шитьём и белым жабо
    inkShape(ctx, (c) => {
      c.moveTo(-28, 16); c.lineTo(-32, -24); c.quadraticCurveTo(0, -34, 32, -24);
      c.lineTo(28, 16); c.closePath();
    }, gradV(ctx, -32, 16, [[0, "#881337"], [0.6, "#4c0519"], [1, "#24040e"]]), INK, 2.7);
    // Белое жабо и пуговицы
    inkShape(ctx, (c) => {
      c.moveTo(-8, -26); c.lineTo(8, -26); c.lineTo(5, 0); c.lineTo(-5, 0); c.closePath();
    }, "#f5ecd8", INK, 1.9);
    ctx.strokeStyle = "#f5c556"; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, -24); ctx.lineTo(-16, 14);
    ctx.moveTo(14, -24); ctx.lineTo(16, 14);
    ctx.stroke();
    ctx.fillStyle = "#fde047";
    [-6, 4, 12].forEach((py) => {
      ctx.beginPath(); ctx.arc(0, py, 2.0, 0, Math.PI * 2); ctx.fill();
    });
  });
  parts.rogueHead = bakePart(92, 74, 46, 44, (ctx) => {
    // Лицо с хитрой ухмылкой
    inkShape(ctx, (c) => { c.roundRect(-13, -18, 26, 28, 7); },
      gradV(ctx, -18, 10, [[0, "#dfb088"], [1, "#946444"]]), INK, 2.4);
    drawEyeBand(ctx, 0, -5, 22, 7.2, "#fde047");
    // Ухмылка
    ctx.strokeStyle = INK; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(-5, 4); ctx.quadraticCurveTo(2, 7, 8, 2); ctx.stroke();

    // ШИРОКОПОЛАЯ ШЛЯПА ШУЛЕРА С АЛЫМ ПЕРОМ И КАРТОЙ ЗА ЛЕНТОЙ!
    inkShape(ctx, (c) => {
      c.moveTo(-18, -16); c.lineTo(-14, -38); c.lineTo(16, -34); c.lineTo(18, -16); c.closePath();
    }, gradV(ctx, -38, -16, [[0, "#4a2545"], [1, "#1c0e1e"]]), INK, 2.5);
    // Золотая лента и алое перо
    inkShape(ctx, (c) => { c.fillRect(-18, -22, 36, 6); c.rect(-18, -22, 36, 6); }, "#d97706", INK, 1.5);
    inkShape(ctx, (c) => {
      c.moveTo(-12, -22); c.quadraticCurveTo(-30, -34, -36, -46);
      c.quadraticCurveTo(-22, -40, -6, -22); c.closePath();
    }, "#e11d48", INK, 1.9);
    // Карта-туз за лентой
    inkShape(ctx, (c) => { c.roundRect(6, -32, 10, 14, 1.5); }, "#fffdf5", INK, 1.5);
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(11, -25, 2.2, 0, Math.PI * 2); ctx.fill();
    // Широкие загнутые поля
    inkShape(ctx, (c) => {
      c.moveTo(-42, -12); c.quadraticCurveTo(0, -24, 42, -12);
      c.quadraticCurveTo(0, -6, -42, -12); c.closePath();
    }, "#2b162e", INK, 2.6);
  });

  // --- [5] КУЗНЕЦ (огромная рыжая косичка-борода, фартук, мускулистые плечи, кружка) ---
  parts.smithBody = bakePart(96, 78, 48, 56, (ctx) => {
    // Обнажённые загорелые плечи и тёмный проклёпанный кузнечный фартук
    inkShape(ctx, (c) => {
      c.moveTo(-34, 16); c.lineTo(-38, -22); c.quadraticCurveTo(0, -34, 38, -22);
      c.lineTo(34, 16); c.closePath();
    }, gradV(ctx, -32, 16, [[0, "#c8865c"], [1, "#7c492d"]]), INK, 2.7);
    // Кожаный фартук с лямками
    inkShape(ctx, (c) => {
      c.moveTo(-22, -22); c.lineTo(22, -22); c.lineTo(26, 16); c.lineTo(-26, 16); c.closePath();
    }, gradV(ctx, -22, 16, [[0, "#5e361c"], [1, "#26140a"]]), INK, 2.4);
    // Металлические наручи по бокам
    inkShape(ctx, (c) => { c.roundRect(-39, -6, 13, 18, 3); }, "#64748b", INK, 2.0);
    inkShape(ctx, (c) => { c.roundRect(26, -6, 13, 18, 3); }, "#64748b", INK, 2.0);
    // Кружка справа на предплечье
    drawMug(ctx, 36, 4, true);
  });
  parts.smithHead = bakePart(60, 68, 30, 34, (ctx) => {
    inkShape(ctx, (c) => { c.roundRect(-15, -22, 30, 30, 6); },
      gradV(ctx, -22, 8, [[0, "#d49368"], [1, "#875336"]]), INK, 2.4);
    // Густые рыжие волосы и нахмуренные брови
    inkShape(ctx, (c) => {
      c.moveTo(-17, -12); c.quadraticCurveTo(0, -30, 17, -12);
      c.lineTo(15, -18); c.quadraticCurveTo(0, -24, -15, -18); c.closePath();
    }, "#9a3412", INK, 2.2);
    drawEyeBand(ctx, 0, -8, 24, 7.8, "#fb923c");
    // МОГУЧАЯ РЫЖАЯ БОРОДА С ЛАТУННЫМИ КОЛЬЦАМИ!
    inkShape(ctx, (c) => {
      c.moveTo(-18, -2); c.lineTo(18, -2);
      c.bezierCurveTo(22, 14, 14, 28, 0, 32);
      c.bezierCurveTo(-14, 28, -22, 14, -18, -2); c.closePath();
    }, gradV(ctx, -2, 32, [[0, "#c2410c"], [0.55, "#9a3412"], [1, "#431407"]]), INK, 2.5);
    drawInkHatch(ctx, [[-12, 4, -8, 22], [-4, 4, -2, 26], [4, 4, 2, 26], [12, 4, 8, 22]], "rgba(8,5,10,0.52)", 1.2);
    // Латунное кольцо в бороде
    inkShape(ctx, (c) => { c.roundRect(-6, 18, 12, 5, 1.5); }, "#f5c556", INK, 1.5);
  });

  // --- [6] АРКАНИСТ (на деревянном табурете у правого торца стола + живой 4D-Тессеракт!) ---
  parts.arcanistStool = bakePart(68, 56, 34, 12, (ctx) => {
    // Ножки табурета
    inkShape(ctx, (c) => { c.moveTo(-20, 4); c.lineTo(-12, 4); c.lineTo(-18, 40); c.lineTo(-26, 40); c.closePath(); }, "#3a2214", INK, 2.2);
    inkShape(ctx, (c) => { c.moveTo(12, 4); c.lineTo(20, 4); c.lineTo(26, 40); c.lineTo(18, 40); c.closePath(); }, "#29160d", INK, 2.2);
    inkShape(ctx, (c) => { c.roundRect(-18, 22, 36, 5, 1); }, "#4a2c19", INK, 1.8);
    // Круглое дубовое сиденье
    inkShape(ctx, (c) => { c.ellipse(0, 3, 27, 9, 0, 0, Math.PI * 2); },
      gradV(ctx, -6, 12, [[0, "#754829"], [1, "#361e10"]]), INK, 2.5);
  });
  parts.arcanistBody = bakePart(88, 96, 44, 54, (ctx) => {
    // Фиолетово-золотая мантия, свисающая до табурета
    inkShape(ctx, (c) => {
      c.moveTo(-24, -28); c.quadraticCurveTo(0, -38, 24, -28);
      c.lineTo(32, 34); c.quadraticCurveTo(0, 42, -32, 34); c.closePath();
    }, gradL(ctx, -32, -34, 32, 38, [[0, "#6d28d9"], [0.5, "#3b0764"], [1, "#170529"]]), INK, 2.8);
    // Золотой рунический паллиум с 4 ромбами
    inkShape(ctx, (c) => {
      c.moveTo(-9, -24); c.lineTo(9, -24); c.lineTo(11, 34); c.lineTo(-11, 34); c.closePath();
    }, "#1e1038", "#f5c556", 1.7);
    ctx.strokeStyle = "#fde047"; ctx.lineWidth = 1.5;
    [-12, 0, 12, 24].forEach((ry) => {
      ctx.beginPath(); ctx.moveTo(0, ry - 4); ctx.lineTo(4.5, ry); ctx.lineTo(0, ry + 4); ctx.lineTo(-4.5, ry); ctx.closePath(); ctx.stroke();
    });
    // Светящиеся бирюзовые кристаллы на плечах
    for (let s of [-1, 1]) {
      inkShape(ctx, (c) => {
        c.moveTo(s * 18, -26); c.lineTo(s * 34, -40); c.lineTo(s * 30, -18); c.closePath();
      }, gradV(ctx, -40, -18, [[0, "#cffafe"], [0.5, "#38bdf8"], [1, "#1e3a8a"]]), INK, 2.0);
    }
  });
  parts.arcanistHead = bakePart(66, 68, 33, 44, (ctx) => {
    // Глубокий остроконечный капюшон с золотой каймой
    inkShape(ctx, (c) => {
      c.moveTo(0, -40); c.bezierCurveTo(-22, -28, -28, -4, -24, 14);
      c.quadraticCurveTo(0, 22, 24, 14); c.bezierCurveTo(28, -4, 22, -28, 0, -40); c.closePath();
    }, gradL(ctx, -26, -38, 26, 18, [[0, "#7c3aed"], [0.5, "#3b0764"], [1, "#120420"]]), INK, 2.8);
    drawRimStroke(ctx, (c) => { c.moveTo(-2, -37); c.bezierCurveTo(-20, -26, -24, -4, -22, 12); }, "rgba(253,224,71,0.72)", 1.7);
    // Кромешная бездна внутри капюшона
    inkShape(ctx, (c) => {
      c.moveTo(0, -24); c.bezierCurveTo(-15, -14, -18, 2, -14, 12);
      c.quadraticCurveTo(0, 17, 14, 12); c.bezierCurveTo(18, 2, 15, -14, 0, -24); c.closePath();
    }, "#040208", INK, 2.0);
  });
  parts.arcanistHand = bakePart(46, 36, 10, 20, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-4, -4); c.lineTo(22, -12); c.lineTo(26, -2); c.lineTo(2, 10); c.closePath();
    }, "#4c1d95", INK, 2.2);
    inkShape(ctx, (c) => { c.ellipse(25, -8, 7, 4.5, -0.35, 0, Math.PI * 2); }, "#e5c8b0", INK, 1.8);
  });

  function drawSelectedHalo(ctx, x, y, t) {
    ctx.save();
    const r = 42 + Math.sin(t * 3.5) * 3;
    const g = ctx.createRadialGradient(x, y, 6, x, y, r);
    g.addColorStop(0, "rgba(253, 224, 71, 0.36)");
    g.addColorStop(0.6, "rgba(245, 158, 11, 0.12)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return {
    // Трактирщик рисуется ЗА барной стойкой
    drawKeeper(ctx, t, x, y, scale = 1) {
      const bob = Math.sin(t * 2.2) * 1.4;
      withBone(ctx, x, y, 0, scale, scale, () => {
        withBone(ctx, 0, bob, 0, 1, 1, () => {
          drawPart(ctx, parts.keeperBody);
          withBone(ctx, 18, -14, Math.sin(t * 4.5) * 0.14, 1, 1, () => drawPart(ctx, parts.keeperArm));
          withBone(ctx, 0, -34, Math.sin(t * 1.8) * 0.04, 1, 1, () => drawPart(ctx, parts.keeperHead));
        });
      });
    },

    // Четвёрка героев за дубовым столом (рисуется между фоном/баром и столешницей!)
    drawTableHeroes(ctx, t, lvl, state = {}) {
      const unlocked = state.unlockedClasses || {};
      const selected = state.selectedClass || "wanderer";

      const showWanderer = lvl >= 1;
      const showSmith    = lvl >= 2 || !!unlocked.smith;
      const showRogue    = lvl >= 3 || !!unlocked.rogue;
      const showWarden   = lvl >= 4 || !!unlocked.warden;

      // 1. СТРАЖ (слева у камина — щит строго вертикально слева, кружка справа!)
      if (showWarden) {
        const x = 160, y = 556, b = Math.sin(t * 2.0) * 1.6;
        if (selected === "warden") drawSelectedHalo(ctx, x, y - 34, t);
        withBone(ctx, x, y, 0, 0.94, 0.94, () => {
          withBone(ctx, 0, b, 0, 1, 1, () => {
            drawPart(ctx, parts.wardenBody);
            withBone(ctx, 0, -38, Math.sin(t * 1.6) * 0.03, 1, 1, () => drawPart(ctx, parts.wardenHead));
            // Правая рука с кружкой эля (справа, не перекрывает щит)
            withBone(ctx, 32, -8, -0.05 + Math.sin(t * 1.4) * 0.06, 1, 1, () => drawPart(ctx, parts.wardenMugArm));
          });
          // Вертикальный щит стоит с опорой слева + латная рукавица на его верхней кромке!
          withBone(ctx, -40, 2, -0.04, 1, 1, () => drawPart(ctx, parts.wardenShield));
          withBone(ctx, -36, -34 + b * 0.5, 0.05, 1, 1, () => drawPart(ctx, parts.wardenShieldHand));
        });
      }

      // 2. ПУТНИК (второй слева)
      if (showWanderer) {
        const x = 248, y = 558, b = Math.sin(t * 2.3 + 0.8) * 1.6;
        if (selected === "wanderer") drawSelectedHalo(ctx, x, y - 34, t);
        withBone(ctx, x, y, 0, 0.94, 0.94, () => {
          withBone(ctx, 0, b, 0, 1, 1, () => {
            drawPart(ctx, parts.wandererBody);
            withBone(ctx, 0, -36, Math.sin(t * 1.9 + 1) * 0.04, 1, 1, () => drawPart(ctx, parts.wandererHead));
          });
        });
      }

      // 3. ШУЛЕР (третий — подбрасывает янтарный кубик d6!)
      if (showRogue) {
        const x = 336, y = 558, b = Math.sin(t * 2.5 + 1.6) * 1.5;
        if (selected === "rogue") drawSelectedHalo(ctx, x, y - 34, t);
        withBone(ctx, x, y, 0, 0.94, 0.94, () => {
          withBone(ctx, 0, b, 0, 1, 1, () => {
            drawPart(ctx, parts.rogueBody);
            withBone(ctx, 0, -34, Math.sin(t * 2.1) * 0.05, 1, 1, () => drawPart(ctx, parts.rogueHead));
          });
          // Подбрасываемый янтарный кубик d6 над рукой Шулера!
          const cyc = (t * 0.85) % 1;
          const tossH = Math.sin(cyc * Math.PI) * 28;
          ctx.save();
          ctx.translate(-22, -6 - tossH);
          ctx.rotate(cyc * Math.PI * 2);
          inkShape(ctx, (c) => { c.roundRect(-5.5, -5.5, 11, 11, 2); }, "#fbbf24", INK, 1.6);
          ctx.fillStyle = INK;
          ctx.beginPath(); ctx.arc(0, 0, 1.5, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
      }

      // 4. КУЗНЕЦ (четвёртый — перед барной стойкой, чисто без обрезки!)
      if (showSmith) {
        const x = 424, y = 558, b = Math.sin(t * 2.1 + 2.3) * 1.6;
        if (selected === "smith") drawSelectedHalo(ctx, x, y - 34, t);
        withBone(ctx, x, y, 0, 0.94, 0.94, () => {
          withBone(ctx, 0, b, 0, 1, 1, () => {
            drawPart(ctx, parts.smithBody);
            withBone(ctx, 0, -36, Math.sin(t * 1.7 + 0.5) * 0.04, 1, 1, () => drawPart(ctx, parts.smithHead));
          });
        });
      }
    },

    // Арканист на деревянном табурете у правого торца стола (рисуется на переднем плане справа!)
    drawArcanist(ctx, t, lvl, state = {}) {
      const unlocked = state.unlockedClasses || {};
      const selected = state.selectedClass || "wanderer";
      const showArcanist = lvl >= 4 || !!unlocked.arcanist;
      if (!showArcanist) return;

      const x = 516, y = 636;
      const b = Math.sin(t * 2.4) * 1.8;
      if (selected === "arcanist") drawSelectedHalo(ctx, x, y - 42, t);

      withBone(ctx, x, y, 0, 0.96, 0.96, () => {
        // Табурет стоит прочно на полу
        withBone(ctx, 0, 30, 0, 1, 1, () => drawPart(ctx, parts.arcanistStool));

        // Фигура Арканиста
        withBone(ctx, 0, b, 0, 1, 1, () => {
          drawPart(ctx, parts.arcanistBody);
          withBone(ctx, 0, -38, Math.sin(t * 1.6) * 0.04, 1, 1, () => {
            drawPart(ctx, parts.arcanistHead);
            drawGlowEye(ctx, -6, -4, 2.6, "#67e8f9", "#ffffff", 0.95);
            drawGlowEye(ctx, 6, -4, 2.6, "#67e8f9", "#ffffff", 0.95);
          });
          // Поднятая рука + парящий 4D-Тессеракт!
          withBone(ctx, 18, -10, Math.sin(t * 2.2) * 0.06, 1, 1, () => {
            drawPart(ctx, parts.arcanistHand);
            const tx = 28, ty = -30 + Math.sin(t * 3.1) * 3.5;
            drawGlowEye(ctx, tx, ty, 6.2 + Math.sin(t * 5.0) * 1.2, "#38bdf8", "#ffffff", 0.72);
            drawTesseractMini(ctx, tx, ty, 13.5, t);
          });
        });
      });
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
