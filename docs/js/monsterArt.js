// =========================================================================
// ВЫСОКОДЕТАЛИЗИРОВАННЫЕ ВЕКТОРНЫЕ ИЛЛЮСТРАЦИИ МОНСТРОВ (DARKEST DUNGEON STYLE)
// Каждый из 19 врагов предрендерится ОДИН РАЗ в 3 анимированных слоя + силуэт вспышки:
// back (крылья/плащ/хвост), body (тело с градиентами и тушью), front (оружие/глаза), hitMask
// =========================================================================

const SPRITE_SIZE = 240;
const CX = 120;
const CY = 132;
const spriteCache = new Map();

function makeLayer() {
  const c = document.createElement("canvas");
  c.width = SPRITE_SIZE;
  c.height = SPRITE_SIZE;
  const ctx = c.getContext("2d");
  ctx.translate(CX, CY);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  return { canvas: c, ctx };
}

function drawGlow(ctx, x, y, col, r = 4, coreWhite = true) {
  const g = ctx.createRadialGradient(x, y, 0.5, x, y, r * 3.8);
  g.addColorStop(0, col);
  g.addColorStop(0.32, col);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 3.8, 0, Math.PI * 2); ctx.fill();
  if (coreWhite) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHatch(ctx, x1, y1, x2, y2, count = 5, dx = -7, dy = 10, alpha = 0.65) {
  ctx.save();
  ctx.strokeStyle = `rgba(6, 4, 9, ${alpha})`;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < count; i++) {
    const f = i / Math.max(1, count - 1);
    const sx = x1 + (x2 - x1) * f;
    const sy = y1 + (y2 - y1) * f;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + dx, sy + dy); ctx.stroke();
  }
  ctx.restore();
}

function fillPath(ctx, drawFn, fill, stroke = "#09070d", lw = 2.6) {
  ctx.beginPath();
  drawFn();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function gradV(ctx, y0, y1, c0, c1, c2 = null) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, c0);
  if (c2) { g.addColorStop(0.55, c1); g.addColorStop(1, c2); }
  else g.addColorStop(1, c1);
  return g;
}

// =========================================================================
// ИНДИВИДУАЛЬНЫЕ ВЕКТОРНЫЕ ИЛЛЮСТРАЦИИ ДЛЯ ВСЕХ 19 МОНСТРОВ
// =========================================================================
function paintMonster(key, accent, back, body, front) {
  const ink = "#07050a";

  // 1. ПОГРЕБНАЯ КРЫСА
  if (key === "rat") {
    // Задний слой: чешуйчатый хвост и задняя лапа
    fillPath(back, () => {
      back.moveTo(22, 24);
      back.bezierCurveTo(64, 18, 72, -16, 48, -32);
      back.bezierCurveTo(60, -14, 52, 8, 20, 14);
      back.closePath();
    }, gradV(back, -30, 24, "#9e635c", "#4d2724"), ink, 2.4);

    // Тело: сгорбленная взъерошенная спина с объёмной светотенью
    fillPath(body, () => {
      body.moveTo(-42, 32);
      body.lineTo(-40, 2); body.lineTo(-32, -16); body.lineTo(-20, -24);
      body.lineTo(-10, -18); body.lineTo(0, -30); body.lineTo(14, -22);
      body.lineTo(28, -28); body.lineTo(38, -6); body.lineTo(42, 20);
      body.lineTo(34, 34); body.closePath();
    }, gradV(body, -30, 34, "#6b5040", "#3a281f", "#140d0a"), ink, 3.0);

    // Контровой тёплый блик по шерсти на холке
    body.strokeStyle = "rgba(230, 188, 130, 0.45)"; body.lineWidth = 2;
    body.beginPath(); body.moveTo(-26, -18); body.lineTo(0, -28); body.lineTo(24, -24); body.stroke();

    // Рваные уши (левое с вырезом-шрамом)
    fillPath(body, () => { body.ellipse(-26, -24, 12, 14, -0.35, 0, Math.PI * 2); }, "#4d362a", ink, 2.4);
    fillPath(body, () => { body.ellipse(-25, -24, 6, 8, -0.35, 0, Math.PI * 2); }, "#8c4a46", null);
    fillPath(body, () => { body.ellipse(24, -24, 12, 14, 0.35, 0, Math.PI * 2); }, "#4d362a", ink, 2.4);
    fillPath(body, () => { body.ellipse(23, -24, 6, 8, 0.35, 0, Math.PI * 2); }, "#8c4a46", null);

    // Вытянутая хищная морда и штриховка меха
    fillPath(body, () => {
      body.moveTo(-22, -12); body.quadraticCurveTo(0, -20, 22, -12);
      body.lineTo(16, 16); body.lineTo(0, 24); body.lineTo(-16, 16); body.closePath();
    }, gradV(body, -16, 24, "#7a5c49", "#3d2a20"), ink, 2.4);
    drawHatch(body, -16, -2, 16, 2, 5, -5, 11);

    // Когтистые передние лапы
    [-22, 22].forEach((lx) => {
      fillPath(front, () => { front.ellipse(lx, 30, 10, 6, lx < 0 ? -0.2 : 0.2, 0, Math.PI * 2); }, "#8c5650", ink, 2);
      front.strokeStyle = "#f2e7d0"; front.lineWidth = 2;
      for (let c = -1; c <= 1; c++) {
        front.beginPath(); front.moveTo(lx + c * 4, 33); front.lineTo(lx + c * 5, 40); front.stroke();
      }
    });
    // Клыки, нос, усы и алые глаза
    fillPath(front, () => { front.moveTo(-6, 16); front.lineTo(-3, 27); front.lineTo(0, 17); front.lineTo(3, 27); front.lineTo(6, 16); }, "#f7efd8", ink, 1.6);
    fillPath(front, () => { front.ellipse(0, 12, 5, 3.5, 0, 0, Math.PI * 2); }, "#d98282", ink, 1.5);
    front.strokeStyle = "rgba(235, 222, 200, 0.55)"; front.lineWidth = 1.2;
    [-1, 1].forEach((s) => {
      front.beginPath();
      front.moveTo(s * 10, 10); front.lineTo(s * 34, 4);
      front.moveTo(s * 11, 14); front.lineTo(s * 36, 16);
      front.stroke();
    });
    drawGlow(front, -10, -4, "#ff2a2a", 3.4);
    drawGlow(front, 10, -4, "#ff2a2a", 3.4);
    return;
  }

  // 2. КОРОЛЬ КРЫС (БОСС)
  if (key === "boss_rat") {
    // Тёмно-багровая разорванная мантия и хвост на заднем слое
    fillPath(back, () => {
      back.moveTo(-36, -18); back.lineTo(36, -18); back.lineTo(54, 40);
      back.lineTo(32, 32); back.lineTo(16, 44); back.lineTo(0, 34);
      back.lineTo(-16, 44); back.lineTo(-32, 32); back.lineTo(-54, 40); back.closePath();
    }, gradV(back, -18, 44, "#7f1d1d", "#2c080a"), ink, 3.0);
    // Меховой горностаевый воротник
    fillPath(back, () => {
      back.ellipse(0, -14, 38, 14, 0, 0, Math.PI * 2);
    }, gradV(back, -26, 0, "#ede4d3", "#948470"), ink, 2.4);

    // Мощное тело крысиного монарха
    fillPath(body, () => {
      body.moveTo(-36, 36); body.lineTo(-34, -14); body.quadraticCurveTo(0, -38, 34, -14);
      body.lineTo(36, 36); body.closePath();
    }, gradV(body, -32, 36, "#5c3624", "#28150d", "#0e0806"), ink, 3.0);
    // Уши
    fillPath(body, () => { body.ellipse(-30, -28, 12, 14, -0.4, 0, Math.PI * 2); }, "#422418", ink, 2.4);
    fillPath(body, () => { body.ellipse(30, -28, 12, 14, 0.4, 0, Math.PI * 2); }, "#422418", ink, 2.4);
    // Нагрудная золотая цепь и кираса
    fillPath(body, () => {
      body.moveTo(-24, 2); body.lineTo(24, 2); body.lineTo(18, 30); body.lineTo(-18, 30); body.closePath();
    }, gradV(body, 2, 30, "#47372c", "#1b1412"), "#d4a040", 2.2);
    drawHatch(body, -16, 8, 16, 12, 5);

    // Кривая зубчатая золотая корона с рубином
    fillPath(front, () => {
      front.moveTo(-22, -26); front.lineTo(-26, -50); front.lineTo(-10, -36);
      front.lineTo(0, -56); front.lineTo(10, -36); front.lineTo(26, -50); front.lineTo(22, -26);
      front.closePath();
    }, gradV(front, -56, -26, "#fef08a", "#d97706", "#78350f"), ink, 2.4);
    drawGlow(front, 0, -36, "#ff2a4a", 3.5);

    // Ржавый королевский скипетр-алебарда справа
    fillPath(front, () => {
      front.moveTo(40, 38); front.lineTo(44, -46); front.lineTo(49, -46); front.lineTo(45, 38); front.closePath();
    }, "#5c4028", ink, 2);
    fillPath(front, () => {
      front.moveTo(46, -42); front.quadraticCurveTo(68, -32, 60, -12); front.lineTo(46, -20); front.closePath();
    }, gradV(front, -42, -12, "#e2e8f0", "#64748b"), ink, 2.2);

    // Клыки и пылающие глаза
    fillPath(front, () => { front.moveTo(-9, 2); front.lineTo(-5, 14); front.lineTo(0, 4); front.lineTo(5, 14); front.lineTo(9, 2); }, "#fef3c7", ink, 1.8);
    drawGlow(front, -12, -12, "#ff2626", 4.2);
    drawGlow(front, 12, -12, "#ff2626", 4.2);
    return;
  }

  // 3. ВИННЫЙ СЛИЗЕНЬ (полупрозрачный изумрудно-винный студень с черепом и мечом внутри!)
  if (key === "slime") {
    // Лужа слизи на полу (задний слой)
    fillPath(back, () => {
      back.ellipse(0, 34, 54, 13, 0, 0, Math.PI * 2);
    }, "rgba(22, 101, 52, 0.72)", "#072111", 2.4);

    // Основной полупрозрачный студенистый купол (многослойный градиент!)
    const sg = body.createRadialGradient(-14, -14, 6, 0, 6, 56);
    sg.addColorStop(0, "rgba(134, 239, 172, 0.85)");
    sg.addColorStop(0.42, "rgba(22, 163, 74, 0.88)");
    sg.addColorStop(0.78, "rgba(15, 76, 48, 0.94)");
    sg.addColorStop(1, "rgba(6, 32, 22, 0.98)");
    fillPath(body, () => {
      body.moveTo(-46, 32);
      body.bezierCurveTo(-52, 4, -38, -38, -4, -40);
      body.bezierCurveTo(32, -42, 52, -4, 46, 32);
      body.bezierCurveTo(22, 40, -22, 40, -46, 32);
      body.closePath();
    }, sg, "#061f11", 3.2);

    // Внутренний тёмно-винный завихрённый осадок (отсылка к «Винному» слизню!)
    fillPath(body, () => {
      body.ellipse(6, 18, 28, 12, -0.1, 0, Math.PI * 2);
    }, "rgba(127, 29, 29, 0.42)", null);

    // Вплавленный человеческий череп внутри слизня!
    fillPath(body, () => {
      body.ellipse(10, -4, 14, 13, 0.25, 0, Math.PI * 2);
    }, "rgba(226, 232, 240, 0.58)", "rgba(15, 45, 28, 0.65)", 1.6);
    body.fillStyle = "rgba(6, 32, 18, 0.85)";
    body.beginPath(); body.arc(5, -4, 3.2, 0, Math.PI * 2); body.arc(14, -2, 3.0, 0, Math.PI * 2); body.fill();
    body.fillRect(6, 4, 8, 5);

    // Застрявший ржавый кинжал, торчащий из бока слизня
    fillPath(body, () => {
      body.moveTo(-36, -16); body.lineTo(-10, 4); body.lineTo(-14, 9); body.lineTo(-39, -11); body.closePath();
    }, "rgba(203, 213, 225, 0.72)", ink, 1.8);
    fillPath(body, () => {
      body.moveTo(-42, -8); body.lineTo(-32, -20); body.lineTo(-29, -18); body.lineTo(-39, -6); body.closePath();
    }, "#92400e", ink, 1.6);

    // Глянцевые мокрые блики + пузырьки газа + стекающие капли на переднем слое
    front.strokeStyle = "rgba(220, 252, 231, 0.78)"; front.lineWidth = 4.2;
    front.beginPath(); front.arc(-6, -6, 30, Math.PI * 1.12, Math.PI * 1.48); front.stroke();
    front.strokeStyle = "rgba(187, 247, 208, 0.55)"; front.lineWidth = 2.2;
    front.beginPath(); front.arc(18, 6, 6, 0, Math.PI * 2); front.stroke();
    front.beginPath(); front.arc(-22, 16, 4.5, 0, Math.PI * 2); front.stroke();
    front.beginPath(); front.arc(2, -22, 3.5, 0, Math.PI * 2); front.stroke();

    // Зловещие светящиеся ядра-глазки
    drawGlow(front, -14, -8, "#bef264", 3.6);
    drawGlow(front, 6, -14, "#bef264", 2.8);
    return;
  }

  // 4. ГОБЛИН-НАЛЁТЧИК
  if (key === "goblin") {
    // Мешок с награбленным за спиной + рваный плащ
    fillPath(back, () => {
      back.ellipse(-22, 4, 20, 24, -0.25, 0, Math.PI * 2);
    }, gradV(back, -20, 28, "#785a3a", "#382616"), ink, 2.6);
    fillPath(back, () => {
      back.moveTo(-24, -4); back.lineTo(24, -4); back.lineTo(36, 38);
      back.lineTo(12, 30); back.lineTo(0, 40); back.lineTo(-14, 30); back.lineTo(-34, 38); back.closePath();
    }, gradV(back, -4, 40, "#3b2c26", "#160f0d"), ink, 2.6);

    // Острые длинные уши с серьгой
    fillPath(body, () => {
      body.moveTo(-16, -14); body.lineTo(-52, -24); body.lineTo(-42, -12); body.lineTo(-48, -8); body.lineTo(-18, -2); body.closePath();
    }, gradV(body, -24, 0, "#65a30d", "#365314"), ink, 2.4);
    fillPath(body, () => {
      body.moveTo(16, -14); body.lineTo(52, -24); body.lineTo(18, -2); body.closePath();
    }, gradV(body, -24, 0, "#65a30d", "#365314"), ink, 2.4);
    body.strokeStyle = "#facc15"; body.lineWidth = 2.2;
    body.beginPath(); body.arc(-38, -10, 4, 0, Math.PI * 2); body.stroke();

    // Кожаный жилет + наплечник с шипами
    fillPath(body, () => {
      body.moveTo(-22, 4); body.lineTo(22, 4); body.lineTo(18, 34); body.lineTo(-18, 34); body.closePath();
    }, gradV(body, 4, 34, "#573a24", "#24160c"), ink, 2.6);
    fillPath(body, () => {
      body.ellipse(-20, 6, 13, 9, -0.3, 0, Math.PI * 2);
    }, "#475569", ink, 2.2);

    // Злобная голова с капюшоном-шарфом и крючковатым носом
    fillPath(body, () => {
      body.moveTo(0, -34); body.lineTo(20, -22); body.lineTo(18, 4); body.lineTo(0, 14); body.lineTo(-18, 4); body.lineTo(-20, -22); body.closePath();
    }, gradV(body, -34, 14, "#65a30d", "#365314", "#1a2e05"), ink, 2.8);
    drawHatch(body, -12, -20, 12, -16, 4);
    fillPath(body, () => { body.moveTo(-3, -12); body.lineTo(6, -12); body.lineTo(1, 2); body.closePath(); }, "#84cc16", ink, 1.6);

    // Оскал и зазубренный тесак на переднем слое
    fillPath(front, () => {
      front.moveTo(-11, 5); front.quadraticCurveTo(0, 11, 11, 5); front.lineTo(8, 1); front.lineTo(-8, 1); front.closePath();
    }, "#1c0a0a", ink, 1.5);
    front.fillStyle = "#fef9c3";
    front.fillRect(-7, 3, 3, 4); front.fillRect(4, 3, 3, 4);
    drawGlow(front, -9, -14, "#fde047", 3.3);
    drawGlow(front, 9, -14, "#fde047", 3.3);

    // Кривой зазубренный тесак
    fillPath(front, () => {
      front.moveTo(28, 14); front.lineTo(38, -28); front.lineTo(48, -16); front.lineTo(43, -10);
      front.lineTo(47, -2); front.lineTo(36, 16); front.closePath();
    }, gradV(front, -28, 16, "#f1f5f9", "#64748b"), ink, 2.4);
    fillPath(front, () => { front.rect(25, 14, 14, 5); }, "#b45309", ink, 1.8);
    return;
  }

  // 5. БОЧКА-МИМИК (ЭЛИТА)
  if (key === "mimic") {
    // Рассыпанные золотые монеты сзади и распахнутая верхняя крышка
    fillPath(back, () => {
      back.moveTo(-40, -10); back.lineTo(-32, -46); back.lineTo(32, -46); back.lineTo(40, -10); back.closePath();
    }, gradV(back, -46, -10, "#92400e", "#451a03"), ink, 3.0);
    // Железные обручи на крышке
    back.strokeStyle = "#64748b"; back.lineWidth = 5;
    back.beginPath(); back.moveTo(-36, -24); back.lineTo(36, -24); back.stroke();

    // Глубокая чёрно-багровая пасть
    fillPath(body, () => {
      body.rect(-38, -14, 76, 30);
    }, gradV(body, -14, 16, "#0a0204", "#4c0519"), ink, 2.6);

    // Нижняя окованная железом половина бочки-сундука
    fillPath(body, () => {
      body.moveTo(-40, 6); body.lineTo(40, 6); body.lineTo(34, 38); body.lineTo(-34, 38); body.closePath();
    }, gradV(body, 6, 38, "#78350f", "#3b1706"), ink, 3.0);
    // Доски и железные полосы с заклёпками
    body.strokeStyle = "#1c0b04"; body.lineWidth = 1.6;
    [-18, 0, 18].forEach((x) => { body.beginPath(); body.moveTo(x, 6); body.lineTo(x * 0.88, 38); body.stroke(); });
    fillPath(body, () => { body.rect(-39, 16, 78, 7); }, "#475569", ink, 1.8);
    fillPath(body, () => { body.rect(-10, 12, 20, 15); }, "#d97706", ink, 2.0); // золотой замок!

    // Верхние и нижние ряды искривлённых клыков
    for (let x = -30; x <= 26; x += 11) {
      fillPath(front, () => { front.moveTo(x, -12); front.lineTo(x + 4, 2); front.lineTo(x + 8, -12); front.closePath(); }, "#fef3c7", ink, 1.5);
      fillPath(front, () => { front.moveTo(x + 2, 10); front.lineTo(x + 6, -3); front.lineTo(x + 10, 10); front.closePath(); }, "#fde68a", ink, 1.5);
    }
    // Извивающийся длинный багровый язык
    fillPath(front, () => {
      front.moveTo(-4, 4);
      front.bezierCurveTo(10, 26, 34, 26, 46, 8);
      front.bezierCurveTo(32, 18, 16, 16, 8, 2);
      front.closePath();
    }, gradV(front, 2, 26, "#fb7185", "#9f1239"), ink, 2.2);

    // Гроздь светящихся глаз под крышкой!
    drawGlow(front, -16, -24, "#ff2e2e", 3.6);
    drawGlow(front, 0, -28, "#fde047", 4.0);
    drawGlow(front, 16, -24, "#ff2e2e", 3.6);
    return;
  }

  // 6. СКЕЛЕТ-СТРАЖ
  if (key === "skeleton") {
    fillPath(back, () => {
      back.moveTo(-26, -12); back.lineTo(26, -12); back.lineTo(38, 38);
      back.lineTo(14, 30); back.lineTo(0, 38); back.lineTo(-14, 30); back.lineTo(-38, 38); back.closePath();
    }, gradV(back, -12, 38, "#1e293b", "#090d14"), ink, 2.6);

    // Анатомическая грудная клетка + ржавая кираса
    fillPath(body, () => {
      body.moveTo(-22, -8); body.lineTo(22, -8); body.lineTo(15, 28); body.lineTo(-15, 28); body.closePath();
    }, "#0f141c", ink, 2.6);
    // Рёбра
    body.strokeStyle = "#e2e8f0"; body.lineWidth = 3.2;
    [-2, 6, 14].forEach((ry, i) => {
      const rw = 16 - i * 2;
      body.beginPath(); body.moveTo(-rw, ry); body.quadraticCurveTo(0, ry - 4, rw, ry); body.stroke();
    });
    // Ржавые наплечники
    fillPath(body, () => { body.ellipse(-24, -4, 14, 10, -0.3, 0, Math.PI * 2); }, gradV(body, -14, 6, "#64748b", "#1e293b"), ink, 2.4);
    fillPath(body, () => { body.ellipse(24, -4, 14, 10, 0.3, 0, Math.PI * 2); }, gradV(body, -14, 6, "#64748b", "#1e293b"), ink, 2.4);

    // Череп с трещиной и челюстью
    fillPath(body, () => {
      body.arc(0, -28, 17, Math.PI * 0.88, Math.PI * 2.12);
      body.lineTo(12, -12); body.lineTo(9, -6); body.lineTo(-9, -6); body.lineTo(-12, -12); body.closePath();
    }, gradV(body, -45, -6, "#f1f5f9", "#94a3b8"), ink, 2.6);
    // Глазницы и зубы
    body.fillStyle = ink;
    body.beginPath(); body.ellipse(-6.5, -24, 4.5, 4, 0, 0, Math.PI * 2); body.ellipse(6.5, -24, 4.5, 4, 0, 0, Math.PI * 2); body.fill();
    body.beginPath(); body.moveTo(0, -20); body.lineTo(-2.5, -14); body.lineTo(2.5, -14); body.closePath(); body.fill();
    drawGlow(front, -6.5, -24, "#38bdf8", 2.8);
    drawGlow(front, 6.5, -24, "#38bdf8", 2.8);

    // Посечённый меч и щит
    fillPath(front, () => {
      front.moveTo(32, -48); front.lineTo(38, -40); front.lineTo(36, 12); front.lineTo(28, 12); front.lineTo(26, -40); front.closePath();
    }, gradV(front, -48, 12, "#f8fafc", "#64748b"), ink, 2.2);
    fillPath(front, () => { front.rect(22, 10, 20, 5); }, "#94a3b8", ink, 1.8);

    fillPath(front, () => {
      front.moveTo(-42, -8); front.lineTo(-16, -8); front.lineTo(-16, 18); front.lineTo(-29, 34); front.lineTo(-42, 18); front.closePath();
    }, gradV(front, -8, 34, "#475569", "#1e293b"), "#cbd5e1", 2.4);
    front.strokeStyle = "#09070d"; front.lineWidth = 2;
    front.beginPath(); front.moveTo(-29, -6); front.lineTo(-29, 30); front.moveTo(-40, 8); front.lineTo(-18, 8); front.stroke();
    return;
  }

  // 7. СКЛЕПОВЫЙ ПАУК
  if (key === "spider") {
    // 8 сочленённых хитиновых лап на заднем слое
    for (let s of [-1, 1]) {
      const legs = [
        [[-12, -4], [-42, -32], [-60, -4]],
        [[-14, 2],  [-48, -16], [-64, 14]],
        [[-14, 8],  [-44, 0],   [-56, 30]],
        [[-12, 14], [-34, 16],  [-42, 40]]
      ];
      legs.forEach(([a, b, c]) => {
        back.strokeStyle = ink; back.lineWidth = 7;
        back.beginPath(); back.moveTo(s * a[0], a[1]); back.lineTo(s * b[0], b[1]); back.lineTo(s * c[0], c[1]); back.stroke();
        back.strokeStyle = "#4338ca"; back.lineWidth = 3;
        back.beginPath(); back.moveTo(s * a[0], a[1]); back.lineTo(s * b[0], b[1]); back.lineTo(s * c[0], c[1]); back.stroke();
        back.strokeStyle = "#a5b4fc"; back.lineWidth = 1;
        back.beginPath(); back.moveTo(s * a[0], a[1] - 1); back.lineTo(s * b[0], b[1] - 1); back.stroke();
      });
    }

    // Огромное брюшко с багровой песочной руной
    fillPath(body, () => { body.ellipse(0, -18, 26, 24, 0, 0, Math.PI * 2); },
      gradV(body, -42, 6, "#312e81", "#110e2b", "#060412"), ink, 3.0);
    fillPath(body, () => {
      body.moveTo(-8, -28); body.lineTo(8, -28); body.lineTo(0, -18); body.lineTo(8, -8); body.lineTo(-8, -8); body.lineTo(0, -18); body.closePath();
    }, "#e11d48", ink, 1.4);

    // Головогрудь
    fillPath(body, () => { body.ellipse(0, 12, 20, 16, 0, 0, Math.PI * 2); },
      gradV(body, -4, 28, "#3730a3", "#0f0d24"), ink, 2.8);

    // Ядовитые хелицеры и 6 рубиновых глаз
    fillPath(front, () => {
      front.moveTo(-12, 20); front.quadraticCurveTo(-16, 36, -5, 38); front.lineTo(-4, 24); front.closePath();
      front.moveTo(12, 20); front.quadraticCurveTo(16, 36, 5, 38); front.lineTo(4, 24); front.closePath();
    }, "#1e1b4b", "#818cf8", 2.0);
    drawGlow(front, -7, 13, "#ff2a55", 3.0);
    drawGlow(front, 7, 13, "#ff2a55", 3.0);
    drawGlow(front, -13, 10, "#ff2a55", 2.0);
    drawGlow(front, 13, 10, "#ff2a55", 2.0);
    drawGlow(front, -3, 17, "#ff2a55", 1.8);
    drawGlow(front, 3, 17, "#ff2a55", 1.8);
    return;
  }

  // 8. УПЫРЬ КАТАКОМБ
  if (key === "ghoul") {
    // Развевающиеся саванные бинты
    fillPath(back, () => {
      back.moveTo(-24, -18); back.quadraticCurveTo(-52, 0, -44, 34); back.lineTo(-26, 20); back.closePath();
      back.moveTo(24, -18); back.quadraticCurveTo(52, 4, 42, 36); back.lineTo(26, 20); back.closePath();
    }, "#334155", ink, 2.2);

    // Сгорбленный костлявый силуэт
    fillPath(body, () => {
      body.moveTo(-28, 36); body.lineTo(-32, -8); body.quadraticCurveTo(-10, -38, 18, -32);
      body.lineTo(34, -4); body.lineTo(28, 36); body.closePath();
    }, gradV(body, -36, 36, "#476072", "#1e2e3b", "#090f16"), ink, 3.0);
    drawHatch(body, -20, -6, 20, -2, 6);

    // Вытянутая челюсть и впалые щёки
    fillPath(body, () => {
      body.ellipse(0, -18, 16, 18, 0.1, 0, Math.PI * 2);
    }, gradV(body, -36, 0, "#7c99ab", "#2c404e"), ink, 2.6);
    fillPath(front, () => {
      front.moveTo(-10, -8); front.lineTo(10, -8); front.lineTo(7, 2); front.lineTo(-7, 2); front.closePath();
    }, "#1a060a", ink, 1.6);
    // Огромные когтистые кисти спереди
    [-34, 34].forEach((hx) => {
      const s = hx < 0 ? -1 : 1;
      fillPath(front, () => { front.ellipse(hx, 16, 12, 9, s * 0.4, 0, Math.PI * 2); }, "#547285", ink, 2.2);
      front.strokeStyle = "#e2e8f0"; front.lineWidth = 2.6;
      for (let c = -1; c <= 1; c++) {
        front.beginPath(); front.moveTo(hx + c * 4, 22); front.lineTo(hx + c * 6 - s * 4, 38); front.stroke();
      }
    });
    drawGlow(front, -6, -21, "#38bdf8", 3.4);
    drawGlow(front, 6, -21, "#38bdf8", 3.4);
    return;
  }

  // 9. ТЁМНЫЙ НЕКРОМАНТ (ЭЛИТА)
  if (key === "necro") {
    // Пышный рваный плащ и парящие фиолетовые сигилы
    fillPath(back, () => {
      back.moveTo(-26, -22); back.lineTo(26, -22); back.lineTo(44, 42);
      back.lineTo(18, 32); back.lineTo(0, 44); back.lineTo(-18, 32); back.lineTo(-44, 42); back.closePath();
    }, gradV(back, -22, 44, "#3b0764", "#150526", "#05020a"), "#a855f7", 2.4);

    // Высокий капюшон с золотой окантовкой + костяное ожерелье
    fillPath(body, () => {
      body.moveTo(0, -52); body.quadraticCurveTo(28, -32, 22, 28);
      body.lineTo(-22, 28); body.quadraticCurveTo(-28, -32, 0, -52); body.closePath();
    }, gradV(body, -52, 28, "#4c1d95", "#1e1038", "#090414"), "#c084fc", 2.6);
    fillPath(body, () => { body.ellipse(0, -24, 13, 16, 0, 0, Math.PI * 2); }, "#030106", "#a855f7", 1.8);
    // Золотой столярный орарь (полоса на мантии)
    fillPath(body, () => { body.moveTo(-6, -4); body.lineTo(6, -4); body.lineTo(9, 32); body.lineTo(-9, 32); body.closePath(); },
      gradV(body, -4, 32, "#eab308", "#713f12"), ink, 1.8);

    // Посох с черепом справа и парящая сфера душ слева
    fillPath(front, () => { front.rect(34, -46, 5, 86); }, "#422006", ink, 2);
    fillPath(front, () => { front.arc(36.5, -48, 10, 0, Math.PI * 2); }, "#e2e8f0", ink, 2);
    drawGlow(front, 36.5, -48, "#c084fc", 4.0);
    drawGlow(front, -36, -6, "#a855f7", 5.2);
    drawGlow(front, -5, -24, "#e879f9", 3.2);
    drawGlow(front, 5, -24, "#e879f9", 3.2);
    return;
  }

  // 10. КОСТЯНОЙ РЫЦАРЬ (БОСС АКТА II)
  if (key === "boss_knight") {
    // Величественный рваный сине-чёрный плащ
    fillPath(back, () => {
      back.moveTo(-34, -22); back.lineTo(34, -22); back.lineTo(56, 44);
      back.lineTo(24, 34); back.lineTo(0, 46); back.lineTo(-24, 34); back.lineTo(-56, 44); back.closePath();
    }, gradV(back, -22, 46, "#1e3a8a", "#0b1636", "#03060f"), ink, 3.0);

    // Монументальный готический доспех + рогатые наплечники
    fillPath(body, () => {
      body.moveTo(-28, -14); body.lineTo(28, -14); body.lineTo(20, 34); body.lineTo(-20, 34); body.closePath();
    }, gradV(body, -14, 34, "#475569", "#1e293b", "#0b111c"), "#38bdf8", 2.6);
    drawHatch(body, -18, -6, 18, 2, 5);

    [-32, 32].forEach((px) => {
      const s = px < 0 ? -1 : 1;
      fillPath(body, () => {
        body.moveTo(px - s * 16, -24); body.lineTo(px + s * 12, -16);
        body.lineTo(px + s * 14, 6); body.lineTo(px - s * 14, 2); body.closePath();
      }, gradV(body, -24, 6, "#64748b", "#1e293b"), ink, 2.6);
    });

    // Рогатый топфхельм с синим ледяным пламенем
    fillPath(body, () => {
      body.moveTo(0, -48); body.lineTo(17, -34); body.lineTo(14, -12); body.lineTo(-14, -12); body.lineTo(-17, -34); body.closePath();
    }, gradV(body, -48, -12, "#94a3b8", "#334155", "#0f172a"), ink, 2.8);
    // Изогнутые рога шлема
    fillPath(body, () => { body.moveTo(-14, -36); body.quadraticCurveTo(-40, -46, -34, -64); body.quadraticCurveTo(-24, -46, -10, -42); body.closePath(); }, "#cbd5e1", ink, 2.2);
    fillPath(body, () => { body.moveTo(14, -36); body.quadraticCurveTo(40, -46, 34, -64); body.quadraticCurveTo(24, -46, 10, -42); body.closePath(); }, "#cbd5e1", ink, 2.2);

    // Огромный рунный двуручник + башенный щит на переднем слое
    fillPath(front, () => {
      front.moveTo(40, -64); front.lineTo(47, -50); front.lineTo(45, 20); front.lineTo(35, 20); front.lineTo(33, -50); front.closePath();
    }, gradV(front, -64, 20, "#f8fafc", "#64748b"), "#38bdf8", 2.2);
    fillPath(front, () => { front.rect(26, 16, 28, 6); }, "#38bdf8", ink, 2);

    fillPath(front, () => {
      front.moveTo(-48, -14); front.lineTo(-16, -14); front.lineTo(-16, 22); front.lineTo(-32, 42); front.lineTo(-48, 22); front.closePath();
    }, gradV(front, -14, 42, "#334155", "#0f172a"), "#38bdf8", 2.8);
    drawGlow(front, -32, 10, "#38bdf8", 4.2);
    drawGlow(front, -6, -26, "#38bdf8", 3.6);
    drawGlow(front, 6, -26, "#38bdf8", 3.6);
    return;
  }

  // 11. ОРК-РУДОКОП
  if (key === "orc") {
    // Массивные плечи и тяжёлая кирка за спиной
    fillPath(back, () => {
      back.moveTo(-48, -32); back.lineTo(54, 22); back.lineTo(48, 30); back.lineTo(-54, -24); back.closePath();
    }, "#57361d", ink, 2.4);
    fillPath(back, () => {
      back.moveTo(-46, -42); back.quadraticCurveTo(-22, -32, -32, -6); back.lineTo(-48, -22); back.closePath();
    }, gradV(back, -42, -6, "#cbd5e1", "#475569"), ink, 2.4);

    // Могучий торс орка в кожаных ремнях
    fillPath(body, () => {
      body.moveTo(-38, 36); body.lineTo(-42, -12); body.lineTo(-22, -24); body.lineTo(22, -24);
      body.lineTo(42, -12); body.lineTo(38, 36); body.closePath();
    }, gradV(body, -24, 36, "#4d7c0f", "#274009", "#121f04"), ink, 3.0);
    // Кожаная перевязь крест-накрест
    body.strokeStyle = "#451a03"; body.lineWidth = 8;
    body.beginPath(); body.moveTo(-28, -18); body.lineTo(28, 32); body.moveTo(28, -18); body.lineTo(-28, 32); body.stroke();
    drawHatch(body, -20, 0, 20, 4, 5);

    // Голова в шахтёрском железном шлеме с клыками
    fillPath(body, () => { body.roundRect(-20, -44, 40, 32, 9); }, gradV(body, -44, -12, "#65a30d", "#365314"), ink, 2.8);
    fillPath(body, () => {
      body.arc(0, -34, 22, Math.PI, 0); body.lineTo(24, -30); body.lineTo(-24, -30); body.closePath();
    }, gradV(body, -56, -30, "#94a3b8", "#334155"), ink, 2.4);

    // Клыки и пылающая шахтёрская лампа на шлеме
    fillPath(front, () => { front.moveTo(-12, -12); front.lineTo(-8, -24); front.lineTo(-4, -12); front.closePath(); }, "#fef3c7", ink, 1.8);
    fillPath(front, () => { front.moveTo(12, -12); front.lineTo(8, -24); front.lineTo(4, -12); front.closePath(); }, "#fef3c7", ink, 1.8);
    drawGlow(front, 0, -44, "#fb923c", 4.0);
    drawGlow(front, -8, -28, "#ff3b24", 3.2);
    drawGlow(front, 8, -28, "#ff3b24", 3.2);
    return;
  }

  // 12. ЖИВЫЕ ЛАТЫ
  if (key === "armor") {
    // Пылающий дух-аура внутри полых доспехов
    drawGlow(back, 0, 0, "#f59e0b", 12, false);

    // Парящая готическая кираса с золотой гравировкой
    fillPath(body, () => {
      body.moveTo(-26, -12); body.lineTo(26, -12); body.lineTo(18, 28); body.lineTo(0, 38); body.lineTo(-18, 28); body.closePath();
    }, gradV(body, -12, 38, "#64748b", "#26303d", "#0f151d"), "#f59e0b", 2.6);
    // Отдельно парящие наплечники
    fillPath(body, () => { body.ellipse(-34, -10, 15, 11, -0.35, 0, Math.PI * 2); }, gradV(body, -20, 0, "#94a3b8", "#334155"), "#f59e0b", 2.2);
    fillPath(body, () => { body.ellipse(34, -10, 15, 11, 0.35, 0, Math.PI * 2); }, gradV(body, -20, 0, "#94a3b8", "#334155"), "#f59e0b", 2.2);
    // Парящий шлем-салад с плюмажем
    fillPath(body, () => {
      body.moveTo(0, -54); body.lineTo(18, -36); body.lineTo(14, -20); body.lineTo(-14, -20); body.lineTo(-18, -36); body.closePath();
    }, gradV(body, -54, -20, "#cbd5e1", "#334155"), "#f59e0b", 2.4);

    // Пылающая алебарда и щель визора
    fillPath(front, () => { front.rect(38, -56, 5, 96); }, "#475569", ink, 2);
    fillPath(front, () => {
      front.moveTo(43, -52); front.quadraticCurveTo(66, -34, 52, -12); front.lineTo(43, -24); front.closePath();
    }, gradV(front, -52, -12, "#fde047", "#ea580c"), ink, 2.2);
    drawGlow(front, 0, -32, "#ff8c1a", 4.5);
    drawGlow(front, 0, 6, "#fbbf24", 4.0);
    return;
  }

  // 13. РУННЫЙ ГОЛЕМ
  if (key === "golem") {
    // Огромные каменные глыбы-плечи
    fillPath(back, () => {
      back.moveTo(-54, -8); back.lineTo(-34, -36); back.lineTo(-12, -18); back.lineTo(-22, 16); back.lineTo(-48, 18); back.closePath();
      back.moveTo(54, -8); back.lineTo(34, -36); back.lineTo(12, -18); back.lineTo(22, 16); back.lineTo(48, 18); back.closePath();
    }, gradV(back, -36, 18, "#443c3a", "#1c1716"), ink, 3.0);

    // Монолитный базальтовый торс с огненными трещинами
    fillPath(body, () => {
      body.moveTo(-32, -22); body.lineTo(32, -22); body.lineTo(24, 38); body.lineTo(-24, 38); body.closePath();
    }, gradV(body, -22, 38, "#524642", "#241d1b", "#0f0b0a"), ink, 3.2);
    // Раскалённые трещины по камню
    body.strokeStyle = "#ff5a18"; body.lineWidth = 2.6;
    body.beginPath();
    body.moveTo(-24, -14); body.lineTo(-8, 4); body.lineTo(0, 6); body.lineTo(12, -10); body.lineTo(24, -4);
    body.moveTo(0, 6); body.lineTo(-6, 28); body.moveTo(0, 6); body.lineTo(10, 30);
    body.stroke();
    // Рубленая каменная голова
    fillPath(body, () => {
      body.moveTo(-16, -44); body.lineTo(16, -44); body.lineTo(20, -20); body.lineTo(-20, -20); body.closePath();
    }, gradV(body, -44, -20, "#5c4f4b", "#241d1b"), ink, 2.8);

    // Тяжёлые каменные кулаки + пылающее ядро и глаза
    fillPath(front, () => { front.roundRect(-52, 12, 22, 24, 5); }, "#38302e", ink, 2.6);
    fillPath(front, () => { front.roundRect(30, 12, 22, 24, 5); }, "#38302e", ink, 2.6);
    drawGlow(front, 0, 6, "#ff5500", 7.2);
    drawGlow(front, -7, -32, "#fde047", 3.4);
    drawGlow(front, 7, -32, "#fde047", 3.4);
    return;
  }

  // 14. ПЕПЕЛЬНЫЙ ВИВЕРН (ЭЛИТА)
  if (key === "wyvern") {
    // Размашистые перепончатые крылья на заднем слое
    fillPath(back, () => {
      back.moveTo(-8, -6); back.lineTo(-78, -46); back.lineTo(-66, 6); back.lineTo(-46, -2);
      back.lineTo(-34, 16); back.lineTo(-14, 6); back.closePath();
      back.moveTo(8, -6); back.lineTo(78, -46); back.lineTo(66, 6); back.lineTo(46, -2);
      back.lineTo(34, 16); back.lineTo(14, 6); back.closePath();
    }, gradV(back, -46, 16, "#7f1d1d", "#290709"), "#ef4444", 2.4);
    // Костяные рёбра крыльев
    back.strokeStyle = "#f87171"; back.lineWidth = 2;
    [-1, 1].forEach((s) => {
      back.beginPath();
      back.moveTo(s * 8, -4); back.lineTo(s * 76, -44);
      back.moveTo(s * 42, -22); back.lineTo(s * 64, 4);
      back.moveTo(s * 28, -14); back.lineTo(s * 34, 14);
      back.stroke();
    });

    // Поджарое чешуйчатое тело и длинная шея
    fillPath(body, () => {
      body.moveTo(0, -20); body.lineTo(20, 6); body.lineTo(14, 34); body.lineTo(-14, 34); body.lineTo(-20, 6); body.closePath();
    }, gradV(body, -20, 34, "#6b1818", "#26080a"), ink, 2.8);
    // Хищная голова с шипами
    fillPath(body, () => {
      body.moveTo(0, -44); body.lineTo(20, -24); body.lineTo(11, -4); body.lineTo(-11, -4); body.lineTo(-20, -24); body.closePath();
    }, gradV(body, -44, -4, "#991b1b", "#38090c"), ink, 2.6);
    fillPath(body, () => {
      body.moveTo(-10, -34); body.lineTo(-28, -56); body.lineTo(-4, -40); body.closePath();
      body.moveTo(10, -34); body.lineTo(28, -56); body.lineTo(4, -40); body.closePath();
    }, "#cbd5e1", ink, 2.0);

    drawGlow(front, -7, -22, "#fde047", 3.4);
    drawGlow(front, 7, -22, "#fde047", 3.4);
    drawGlow(front, 0, 8, "#ff5a18", 4.5);
    return;
  }

  // 15. АЛЫЙ ДРАКОН (БОСС АКТА III)
  if (key === "boss_dragon") {
    // Исполинские алые крылья от края до края
    fillPath(back, () => {
      back.moveTo(-12, -10); back.lineTo(-92, -60); back.lineTo(-76, 12); back.lineTo(-52, 0);
      back.lineTo(-38, 22); back.lineTo(-16, 10); back.closePath();
      back.moveTo(12, -10); back.lineTo(92, -60); back.lineTo(76, 12); back.lineTo(52, 0);
      back.lineTo(38, 22); back.lineTo(16, 10); back.closePath();
    }, gradV(back, -60, 22, "#991b1b", "#38070a", "#140203"), "#f87171", 2.8);

    // Бронированная чешуйчатая грудь с золотыми пластинами
    fillPath(body, () => {
      body.moveTo(0, -22); body.lineTo(30, 8); body.lineTo(22, 40); body.lineTo(-22, 40); body.lineTo(-30, 8); body.closePath();
    }, gradV(body, -22, 40, "#7f1d1d", "#2c0609"), ink, 3.0);
    // Сегменты золотого брюха
    [4, 15, 26].forEach((gy, i) => {
      fillPath(body, () => { body.ellipse(0, gy, 15 - i * 2, 5, 0, 0, Math.PI * 2); }, "#d97706", ink, 1.6);
    });

    // Мощная рогатая голова дракона с короной шипов
    fillPath(body, () => {
      body.moveTo(0, -48); body.lineTo(26, -24); body.lineTo(16, 2); body.lineTo(-16, 2); body.lineTo(-26, -24); body.closePath();
    }, gradV(body, -48, 2, "#b91c1c", "#450a0a"), "#fca5a5", 2.6);
    // Четыре обсидиановых рога
    fillPath(body, () => {
      body.moveTo(-12, -38); body.quadraticCurveTo(-36, -54, -40, -72); body.lineTo(-6, -44); body.closePath();
      body.moveTo(12, -38); body.quadraticCurveTo(36, -54, 40, -72); body.lineTo(6, -44); body.closePath();
    }, "#1c1917", "#fbbf24", 2.0);

    // Пылающие клыки, огненные ноздри и глаза
    fillPath(front, () => {
      front.moveTo(-12, -2); front.lineTo(-8, 10); front.lineTo(-3, -1);
      front.moveTo(12, -2); front.lineTo(8, 10); front.lineTo(3, -1);
    }, "#fef3c7", ink, 1.6);
    drawGlow(front, -9, -22, "#fde047", 4.4);
    drawGlow(front, 9, -22, "#fde047", 4.4);
    drawGlow(front, 0, -6, "#ff5500", 5.0);
    return;
  }

  // 16. КАРАНДАШНЫЙ НАБРОСОК (ОКО РАЗЛОМА — АКТ IV)
  if (key === "eye") {
    // Разлетающиеся чернильные ленты и геометрия на заднем слое
    back.strokeStyle = "rgba(216, 132, 255, 0.55)"; back.lineWidth = 2;
    back.beginPath(); back.arc(0, -4, 46, 0, Math.PI * 2); back.stroke();
    back.strokeRect(-34, -38, 68, 68);

    // Миндалевидное сюрреалистичное око в туши
    fillPath(body, () => {
      body.moveTo(-54, -4); body.quadraticCurveTo(0, -46, 54, -4); body.quadraticCurveTo(0, 38, -54, -4); body.closePath();
    }, gradV(body, -42, 34, "#2e1065", "#0c041c"), "#e879f9", 3.0);
    fillPath(body, () => {
      body.moveTo(-42, -4); body.quadraticCurveTo(0, -32, 42, -4); body.quadraticCurveTo(0, 24, -42, -4); body.closePath();
    }, "#f5e6ff", ink, 2.0);

    // Радужка с концентрическими рунами и вертикальный зрачок
    fillPath(front, () => { front.arc(0, -4, 17, 0, Math.PI * 2); },
      gradV(front, -21, 13, "#a855f7", "#4c1d95"), ink, 2.2);
    fillPath(front, () => { front.ellipse(0, -4, 5, 14, 0, 0, Math.PI * 2); }, "#05020a", null);
    drawGlow(front, 6, -10, "#ffffff", 2.8);
    return;
  }

  // 17. СМЯТЫЙ ЧЕРНОВИК (ПРИЗРАК ЛИСТОВ ПЕРГАМЕНТА)
  if (key === "wraith") {
    // Парящие оторванные листки тетради сзади
    [[-40, -14, -0.35], [40, -10, 0.3], [-32, 20, 0.25], [34, 18, -0.3]].forEach(([px, py, rot]) => {
      back.save(); back.translate(px, py); back.rotate(rot);
      fillPath(back, () => { back.rect(-10, -13, 20, 26); }, "#e2d6bc", "#38bdf8", 1.6);
      back.strokeStyle = "rgba(56, 189, 248, 0.45)"; back.lineWidth = 1;
      back.beginPath(); back.moveTo(-7, -6); back.lineTo(7, -6); back.moveTo(-7, 0); back.lineTo(7, 0); back.moveTo(-7, 6); back.lineTo(4, 6); back.stroke();
      back.restore();
    });

    // Готический силуэт призрака из тёмных чернил и сияющих швов
    fillPath(body, () => {
      body.moveTo(0, -48); body.quadraticCurveTo(32, -24, 28, 36);
      body.lineTo(12, 22); body.lineTo(0, 38); body.lineTo(-12, 22); body.lineTo(-28, 36);
      body.quadraticCurveTo(-32, -24, 0, -48); body.closePath();
    }, gradV(body, -48, 38, "#1e293b", "#090f1c", "#03050a"), "#38bdf8", 2.6);
    drawHatch(body, -16, -6, 16, 4, 6);

    drawGlow(front, -7, -20, "#67e8f9", 3.6);
    drawGlow(front, 7, -20, "#67e8f9", 3.6);
    return;
  }

  // 18. ХРАНИТЕЛЬ ПРАВИЛ (ЭЛИТА АКТА IV)
  if (key === "boss_mage") {
    // Золотая астролябия за спиной
    back.strokeStyle = "#f59e0b"; back.lineWidth = 2.2;
    back.beginPath(); back.arc(0, -16, 44, 0, Math.PI * 2); back.stroke();
    back.strokeStyle = "#a855f7"; back.lineWidth = 1.6;
    back.beginPath(); back.arc(0, -16, 34, 0, Math.PI * 2); back.stroke();

    // Мантия и высокая митра Архимага
    fillPath(body, () => {
      body.moveTo(-30, 40); body.lineTo(-24, -14); body.lineTo(24, -14); body.lineTo(30, 40); body.closePath();
    }, gradV(body, -14, 40, "#4c1d95", "#170730"), "#e2b258", 2.6);
    // Золотая маска-лицо
    fillPath(body, () => {
      body.moveTo(0, -56); body.lineTo(16, -32); body.lineTo(12, -10); body.lineTo(0, -4); body.lineTo(-12, -10); body.lineTo(-16, -32); body.closePath();
    }, gradV(body, -56, -4, "#fef08a", "#b45309"), ink, 2.4);

    // Посох с парящим светящимся икосаэдром (d20)!
    fillPath(front, () => { front.rect(36, -36, 4.5, 76); }, "#d97706", ink, 1.8);
    fillPath(front, () => {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const x = 38 + Math.cos(a) * 14, y = -46 + Math.sin(a) * 14;
        if (i === 0) front.moveTo(x, y); else front.lineTo(x, y);
      }
      front.closePath();
    }, "#7c3aed", "#67e8f9", 2.0);
    drawGlow(front, 38, -46, "#67e8f9", 4.0);
    drawGlow(front, -5, -24, "#67e8f9", 3.2);
    drawGlow(front, 5, -24, "#67e8f9", 3.2);
    return;
  }

  // 19. БОЛОТНЫЙ МЕРТВЕЦ (АКТ III)
  if (key === "bog_dead") {
    fillPath(back, () => {
      back.moveTo(-26, -16); back.quadraticCurveTo(-50, 8, -42, 38); back.lineTo(-22, 24); back.closePath();
      back.moveTo(26, -14); back.quadraticCurveTo(50, 6, 44, 38); back.lineTo(22, 24); back.closePath();
    }, gradV(back, -16, 38, "#166534", "#052e16"), ink, 2.4);

    fillPath(body, () => {
      body.moveTo(-30, 36); body.lineTo(-34, -8); body.quadraticCurveTo(0, -40, 34, -8);
      body.lineTo(30, 36); body.closePath();
    }, gradV(body, -36, 36, "#3f6212", "#1a2e05", "#091204"), ink, 3.0);
    body.strokeStyle = "#cbd5e1"; body.lineWidth = 2.6;
    [-2, 6, 14].forEach((ry) => { body.beginPath(); body.moveTo(-14, ry); body.quadraticCurveTo(0, ry - 4, 14, ry); body.stroke(); });
    fillPath(body, () => { body.ellipse(0, -24, 16, 17, 0.08, 0, Math.PI * 2); }, gradV(body, -40, -6, "#4d7c0f", "#1e330a"), ink, 2.6);
    drawHatch(body, -14, 10, 14, 14, 4);

    fillPath(front, () => { front.arc(-26, -14, 7, Math.PI, 0); front.arc(-18, -16, 5, Math.PI, 0); }, "#84cc16", ink, 1.8);
    drawGlow(front, -6, -24, "#bef264", 3.4);
    drawGlow(front, 6, -24, "#bef264", 3.4);
    return;
  }

  // 20. ПИЯВКА-КРОВОСОС (АКТ III)
  if (key === "leech") {
    fillPath(back, () => {
      back.moveTo(-16, 26); back.bezierCurveTo(-56, 36, -64, -10, -34, -22);
      back.bezierCurveTo(-48, -4, -36, 16, -8, 12); back.closePath();
    }, gradV(back, -22, 34, "#881337", "#2e0614"), ink, 2.6);

    fillPath(body, () => {
      body.moveTo(-26, 32); body.bezierCurveTo(-36, -26, 22, -46, 34, -10);
      body.bezierCurveTo(42, 16, 16, 38, -26, 32); body.closePath();
    }, gradV(body, -42, 36, "#9f1239", "#4c0519", "#170309"), "#fb7185", 2.8);
    body.strokeStyle = "rgba(10, 2, 6, 0.72)"; body.lineWidth = 2.4;
    [-16, -4, 8, 18].forEach((sy) => {
      body.beginPath(); body.moveTo(-20, sy); body.quadraticCurveTo(4, sy - 6, 26, sy + 4); body.stroke();
    });

    fillPath(front, () => { front.arc(14, -12, 19, 0, Math.PI * 2); }, "#2e0614", "#fb7185", 2.6);
    fillPath(front, () => { front.arc(14, -12, 11, 0, Math.PI * 2); }, "#080104", null);
    front.fillStyle = "#fef3c7";
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      front.beginPath();
      front.moveTo(14 + Math.cos(a) * 16, -12 + Math.sin(a) * 16);
      front.lineTo(14 + Math.cos(a + 0.25) * 9, -12 + Math.sin(a + 0.25) * 9);
      front.lineTo(14 + Math.cos(a + 0.5) * 16, -12 + Math.sin(a + 0.5) * 16);
      front.closePath(); front.fill();
    }
    drawGlow(front, 14, -12, "#ff2a55", 3.6);
    return;
  }

  // 21. ТОПКИЙ ТРОЛЛЬ (АКТ III)
  if (key === "swamp_troll") {
    fillPath(back, () => {
      back.moveTo(20, 28); back.lineTo(54, -42); back.lineTo(66, -34); back.lineTo(30, 34); back.closePath();
    }, gradV(back, -42, 34, "#5c3b20", "#24160b"), ink, 2.8);

    fillPath(body, () => {
      body.moveTo(-42, 38); body.lineTo(-46, -14); body.quadraticCurveTo(-12, -46, 24, -36);
      body.lineTo(44, -8); body.lineTo(38, 38); body.closePath();
    }, gradV(body, -42, 38, "#15803d", "#0b4222", "#041a0d"), "#34d399", 3.0);
    fillPath(body, () => { body.ellipse(-28, -16, 16, 12, -0.3, 0, Math.PI * 2); }, "#365314", ink, 2.0);
    drawHatch(body, -20, 2, 20, 6, 6);

    fillPath(front, () => { front.ellipse(0, -18, 18, 16, 0, 0, Math.PI * 2); }, "#166534", ink, 2.6);
    fillPath(front, () => { front.moveTo(-4, -22); front.lineTo(5, -22); front.lineTo(1, -2); front.closePath(); }, "#22c55e", ink, 1.8);
    fillPath(front, () => { front.moveTo(-12, -6); front.lineTo(-8, -16); front.lineTo(-4, -6); front.moveTo(12, -6); front.lineTo(8, -16); front.lineTo(4, -6); }, "#fef3c7", ink, 1.6);
    drawGlow(front, -8, -24, "#fde047", 3.4);
    drawGlow(front, 8, -24, "#fde047", 3.4);
    return;
  }

  // 22. ВЕДЬМА ТРЯСИНЫ (ЭЛИТА АКТА III)
  if (key === "bog_witch") {
    back.strokeStyle = "#4d3828"; back.lineWidth = 4.2;
    [-1, 1].forEach((s) => {
      back.beginPath();
      back.moveTo(s * 12, -32); back.quadraticCurveTo(s * 36, -54, s * 48, -42);
      back.moveTo(s * 28, -44); back.lineTo(s * 34, -64);
      back.moveTo(s * 18, -38); back.lineTo(s * 14, -58);
      back.stroke();
    });
    fillPath(back, () => {
      back.moveTo(-28, -16); back.lineTo(28, -16); back.lineTo(44, 42); back.lineTo(16, 32);
      back.lineTo(0, 44); back.lineTo(-16, 32); back.lineTo(-44, 42); back.closePath();
    }, gradV(back, -16, 44, "#1e3a1e", "#071409"), "#a3e635", 2.4);

    fillPath(body, () => {
      body.moveTo(0, -56); body.lineTo(24, -22); body.lineTo(20, 32); body.lineTo(-20, 32); body.lineTo(-24, -22); body.closePath();
    }, gradV(body, -56, 32, "#2f4f22", "#111f0e"), ink, 2.8);
    fillPath(body, () => { body.ellipse(0, -20, 14, 17, 0, 0, Math.PI * 2); }, "#d6c8a8", ink, 2.2);

    fillPath(front, () => { front.rect(-40, -44, 4.5, 84); }, "#3f2e1e", ink, 1.8);
    drawGlow(front, -38, -46, "#a3e635", 5.5);
    drawGlow(front, -5, -22, "#a3e635", 3.2);
    drawGlow(front, 5, -22, "#a3e635", 3.2);
    return;
  }

  // 23. ВЛАДЫКА БОЛОТ (БОСС АКТА III)
  if (key === "boss_swamp") {
    for (let s of [-1, 1]) {
      fillPath(back, () => {
        back.moveTo(s * 18, 20); back.bezierCurveTo(s * 66, 20, s * 78, -28, s * 54, -52);
        back.bezierCurveTo(s * 62, -22, s * 48, 2, s * 16, 4); back.closePath();
      }, gradV(back, -52, 24, "#15803d", "#052e16"), "#34d399", 2.4);
    }

    fillPath(body, () => {
      body.moveTo(-40, 42); body.lineTo(-46, -12); body.lineTo(-28, -36); body.lineTo(0, -44);
      body.lineTo(28, -36); body.lineTo(46, -12); body.lineTo(40, 42); body.closePath();
    }, gradV(body, -44, 42, "#065f46", "#052e16", "#02120a"), "#10b981", 3.2);
    drawHatch(body, -24, -6, 24, 6, 7);

    fillPath(front, () => {
      front.moveTo(-18, 4); front.quadraticCurveTo(0, -8, 18, 4); front.quadraticCurveTo(0, 22, -18, 4); front.closePath();
    }, "#041c10", "#34d399", 2.2);
    drawGlow(front, 0, 6, "#34d399", 6.2);
    drawGlow(front, -12, -24, "#bef264", 3.8);
    drawGlow(front, 12, -24, "#bef264", 3.8);
    drawGlow(front, 0, -32, "#34d399", 3.2);
    return;
  }

  // 24. ЛЕДЯНОЙ ХРАМОВНИК (АКТ V)
  if (key === "frost_templar") {
    fillPath(back, () => {
      back.moveTo(-28, -16); back.lineTo(28, -16); back.lineTo(42, 40); back.lineTo(0, 32); back.lineTo(-42, 40); back.closePath();
    }, gradV(back, -16, 40, "#1d4ed8", "#0b1a4a"), "#60a5fa", 2.6);

    fillPath(body, () => {
      body.moveTo(-26, -12); body.lineTo(26, -12); body.lineTo(20, 34); body.lineTo(-20, 34); body.closePath();
    }, gradV(body, -12, 34, "#dbeafe", "#60a5fa", "#1e3a8a"), ink, 2.8);
    fillPath(body, () => {
      body.moveTo(0, -52); body.lineTo(16, -34); body.lineTo(14, -12); body.lineTo(-14, -12); body.lineTo(-16, -34); body.closePath();
    }, gradV(body, -52, -12, "#f0f9ff", "#3b82f6"), ink, 2.6);

    fillPath(front, () => { front.rect(32, -38, 5, 78); }, "#93c5fd", ink, 2);
    fillPath(front, () => { front.roundRect(18, -52, 32, 18, 4); }, gradV(front, -52, -34, "#e0f2fe", "#2563eb"), ink, 2.4);
    drawGlow(front, 0, -26, "#38bdf8", 4.2);
    return;
  }

  // 25. ХРУСТАЛЬНАЯ ГАРПИЯ (АКТ V)
  if (key === "crystal_harpy") {
    fillPath(back, () => {
      back.moveTo(-8, -8); back.lineTo(-74, -44); back.lineTo(-56, -8); back.lineTo(-64, 10);
      back.lineTo(-34, 8); back.lineTo(-14, 16); back.closePath();
      back.moveTo(8, -8); back.lineTo(74, -44); back.lineTo(56, -8); back.lineTo(64, 10);
      back.lineTo(34, 8); back.lineTo(14, 16); back.closePath();
    }, gradV(back, -44, 16, "#cffafe", "#0284c7", "#0c4a6e"), "#67e8f9", 2.4);

    fillPath(body, () => {
      body.moveTo(0, -40); body.lineTo(16, -20); body.lineTo(18, 22); body.lineTo(0, 36);
      body.lineTo(-18, 22); body.lineTo(-16, -20); body.closePath();
    }, gradV(body, -40, 36, "#a5f3fc", "#1e3a8a", "#090f24"), ink, 2.6);
    fillPath(body, () => { body.moveTo(-12, -30); body.lineTo(-24, -48); body.lineTo(-4, -36); body.moveTo(12, -30); body.lineTo(24, -48); body.lineTo(4, -36); }, "#67e8f9", ink, 1.8);

    drawGlow(front, -6, -22, "#e0f2fe", 3.4);
    drawGlow(front, 6, -22, "#e0f2fe", 3.4);
    return;
  }

  // 26. ЗЕРКАЛЬНЫЙ ПОСЛУШНИК (АКТ V)
  if (key === "mirror_acolyte") {
    [[-40, -18], [40, -14], [-36, 16], [36, 18]].forEach(([mx, my]) => {
      fillPath(back, () => {
        back.moveTo(mx, my - 12); back.lineTo(mx + 9, my); back.lineTo(mx, my + 12); back.lineTo(mx - 9, my); back.closePath();
      }, gradV(back, my - 12, my + 12, "#f5f3ff", "#6d28d9"), "#c4b5fd", 1.8);
    });

    fillPath(body, () => {
      body.moveTo(0, -44); body.lineTo(24, -14); body.lineTo(28, 38); body.lineTo(-28, 38); body.lineTo(-24, -14); body.closePath();
    }, gradV(body, -44, 38, "#4c1d95", "#1e1b4b", "#09071a"), "#a78bfa", 2.6);
    fillPath(front, () => { front.ellipse(0, -20, 14, 19, 0, 0, Math.PI * 2); },
      gradV(front, -39, -1, "#ffffff", "#a5b4fc", "#312e81"), "#e2e8f0", 2.4);
    front.strokeStyle = "#1e1b4b"; front.lineWidth = 1.6;
    front.beginPath(); front.moveTo(-6, -34); front.lineTo(2, -20); front.lineTo(-3, -6); front.stroke();
    drawGlow(front, 0, -20, "#c4b5fd", 4.0);
    return;
  }

  // 27. ИНКВИЗИТОР ИНЕЯ (ЭЛИТА АКТА V)
  if (key === "frost_inquisitor") {
    back.strokeStyle = "#38bdf8"; back.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      back.beginPath(); back.moveTo(Math.cos(a) * 16, -24 + Math.sin(a) * 16); back.lineTo(Math.cos(a) * 46, -24 + Math.sin(a) * 46); back.stroke();
    }
    fillPath(body, () => {
      body.moveTo(-30, 42); body.lineTo(-26, -14); body.lineTo(0, -54); body.lineTo(26, -14); body.lineTo(30, 42); body.closePath();
    }, gradV(body, -54, 42, "#0284c7", "#0f172a", "#040814"), "#7dd3fc", 2.8);
    fillPath(front, () => {
      front.moveTo(0, -40); front.lineTo(13, -24); front.lineTo(9, -8); front.lineTo(-9, -8); front.lineTo(-13, -24); front.closePath();
    }, gradV(front, -40, -8, "#e2e8f0", "#475569"), ink, 2.2);
    fillPath(front, () => { front.arc(-36, 12, 11, 0, Math.PI * 2); }, "#38bdf8", ink, 2.2);
    drawGlow(front, -36, 12, "#7dd3fc", 4.5);
    drawGlow(front, -5, -24, "#38bdf8", 3.4);
    drawGlow(front, 5, -24, "#38bdf8", 3.4);
    return;
  }

  // 28. АРХИЕПИСКОП ПУСТОТЫ (БОСС АКТА V)
  if (key === "boss_archbishop") {
    fillPath(back, () => {
      back.moveTo(-12, -16); back.lineTo(-82, -52); back.lineTo(-68, 22); back.lineTo(-24, 16); back.closePath();
      back.moveTo(12, -16); back.lineTo(82, -52); back.lineTo(68, 22); back.lineTo(24, 16); back.closePath();
    }, gradV(back, -52, 22, "#818cf8", "#1e1b4b", "#09071a"), "#93c5fd", 2.6);

    fillPath(body, () => {
      body.moveTo(-34, 44); body.lineTo(-28, -14); body.lineTo(28, -14); body.lineTo(34, 44); body.closePath();
    }, gradV(body, -14, 44, "#312e81", "#0f172a"), "#93c5fd", 3.0);
    fillPath(body, () => {
      body.moveTo(0, -64); body.lineTo(18, -32); body.lineTo(14, -10); body.lineTo(-14, -10); body.lineTo(-18, -32); body.closePath();
    }, gradV(body, -64, -10, "#e0e7ff", "#4338ca"), "#93c5fd", 2.6);

    fillPath(front, () => { front.rect(38, -56, 5, 98); }, "#93c5fd", ink, 2);
    drawGlow(front, 40.5, -56, "#a78bfa", 5.8);
    drawGlow(front, 0, 8, "#38bdf8", 5.2);
    drawGlow(front, -6, -24, "#67e8f9", 3.8);
    drawGlow(front, 6, -24, "#67e8f9", 3.8);
    return;
  }

    // 19. РУКА МАСТЕРА (ФИНАЛЬНЫЙ БОСС)
  // Космический разлом с золотыми орбитами и парящими картами
  back.strokeStyle = "#e879f9"; back.lineWidth = 2.6;
  back.save(); back.rotate(0.4); back.strokeRect(-44, -44, 88, 88); back.restore();
  back.strokeStyle = "#67e8f9"; back.lineWidth = 2.2;
  back.beginPath(); back.arc(0, -6, 52, 0, Math.PI * 2); back.stroke();

  // Исполинская теневая ладонь Мастера в золотых перстнях, держащая гиперкуб!
  fillPath(body, () => {
    body.moveTo(-26, 42); body.lineTo(-34, 8); body.lineTo(-46, -12); body.lineTo(-38, -18); body.lineTo(-24, 2);
    body.lineTo(-26, -36); body.lineTo(-16, -38); body.lineTo(-12, -6);
    body.lineTo(-6, -48); body.lineTo(6, -48); body.lineTo(12, -6);
    body.lineTo(16, -38); body.lineTo(26, -36); body.lineTo(24, 2);
    body.lineTo(38, -18); body.lineTo(46, -12); body.lineTo(34, 8); body.lineTo(26, 42);
    body.closePath();
  }, gradV(body, -48, 42, "#2e1065", "#0c041c", "#04010a"), "#d4a64a", 2.8);

  // Пылающий тессеракт-ядро прямо в центре ладони
  fillPath(front, () => { front.rect(-16, -20, 32, 32); }, "rgba(24, 10, 52, 0.85)", "#67e8f9", 2.2);
  fillPath(front, () => { front.rect(-9, -13, 18, 18); }, "rgba(192, 132, 252, 0.35)", "#e879f9", 1.8);
  drawGlow(front, 0, -4, "#f0abfc", 7.2);
}

export function getMonsterSpriteLayers(key, accent = "#e2b258") {
  const cacheKey = `${key}_${accent}`;
  if (spriteCache.has(cacheKey)) return spriteCache.get(cacheKey);

  const backL = makeLayer();
  const bodyL = makeLayer();
  const frontL = makeLayer();

  paintMonster(key, accent, backL.ctx, bodyL.ctx, frontL.ctx);

  // Предзапечённый чистый белый силуэт для мгновенной комиксной вспышки попадания (Darkest Dungeon impact!)
  const hitCanvas = document.createElement("canvas");
  hitCanvas.width = SPRITE_SIZE;
  hitCanvas.height = SPRITE_SIZE;
  const hctx = hitCanvas.getContext("2d");
  hctx.drawImage(bodyL.canvas, 0, 0);
  hctx.drawImage(frontL.canvas, 0, 0);
  hctx.globalCompositeOperation = "source-in";
  hctx.fillStyle = "#fff4e0";
  hctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);

  const pack = {
    size: SPRITE_SIZE,
    cx: CX,
    cy: CY,
    back: backL.canvas,
    body: bodyL.canvas,
    front: frontL.canvas,
    hitMask: hitCanvas
  };

  if (spriteCache.size > 6) {
    const oldest = spriteCache.keys().next().value;
    spriteCache.delete(oldest);
  }
  spriteCache.set(cacheKey, pack);
  return pack;
}
