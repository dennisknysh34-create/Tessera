export class BattleStage2D {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.w = 360;
    this.h = 196;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    this.chapterId = 1;
    this.monster = { key: "rat", name: "Погребная крыса", color: "#e2b258", isBoss: false };

    this.hitFlash = 0;
    this.hitStop = 0;
    this.camZoom = 0;
    this.knockback = 0;
    this.lunge = 0;
    this.deathAnim = 0;
    this.spawnAnim = 1;
    this.screenFlash = 0;
    this.screenFlashColor = "rgba(255,255,255,0.35)";

    this.particles = [];
    this.slashes = [];
    this.bolts = [];
    this.popups = [];
    this.bgCache = new Map();

    this.ambParticles = [];
    for (let i = 0; i < 20; i++) {
      this.ambParticles.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.0 + Math.random() * 2.0,
        spd: 0.04 + Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2
      });
    }

    this.lastFrameDraw = 0;
    this._onResize = this.resize.bind(this);
    window.addEventListener("resize", this._onResize);
    this.resize();

    this.lastTime = performance.now();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  resize() {
    const rect = this.canvas.parentElement
      ? this.canvas.parentElement.getBoundingClientRect()
      : { width: 360, height: 196 };
    const nw = Math.max(200, Math.round(rect.width));
    const nh = Math.max(120, Math.round(rect.height));
    if (nw !== this.w || nh !== this.h) {
      this.w = nw;
      this.h = nh;
      this.bgCache.clear();
    }
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  setScene(chapterId, monster) {
    const changedMon = !this.monster || this.monster.key !== monster.key || this.monster.name !== monster.name;
    this.chapterId = chapterId;
    this.monster = monster;
    if (changedMon) {
      this.spawnAnim = 1.0;
      this.deathAnim = 0;
      this.hitFlash = 0;
      this.knockback = 0;
    }
  }

  triggerHit({ damageText, isCrit = false, isCrush = false, isEcho = false, isExplode = false, tag = "" }) {
    this.hitFlash = 1.0;
    this.knockback = isCrit || isCrush || isExplode ? 20 : 11;
    if (isCrit || isCrush || isExplode) {
      this.hitStop = 0.045;
      this.camZoom = isExplode ? 0.10 : 0.075;
    }

    const cx = this.w * 0.5;
    const cy = this.h * 0.50;

    this.slashes.push({
      x: cx + (Math.random() - 0.5) * 32,
      y: cy + (Math.random() - 0.5) * 20,
      angle: -0.75 + Math.random() * 1.5,
      life: 1.0,
      color: isExplode ? "#ff385c" : isEcho ? "#c084fc" : isCrit ? "#ffe37d" : isCrush ? "#fb923c" : "#f8fafc",
      radius: isCrit || isCrush || isExplode ? 58 : 44,
      isRing: isCrush || isExplode
    });

    const pCount = isCrit || isCrush || isExplode ? 16 : 9;
    const pCol = isExplode ? "#ff4d6d" : isEcho ? "#d8b4fe" : isCrit ? "#fde047" : isCrush ? "#fb923c" : "#e2e8f0";
    for (let i = 0; i < pCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 175;
      this.particles.push({
        x: cx, y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        r: 2 + Math.random() * 2.8,
        color: pCol,
        life: 0.42 + Math.random() * 0.32,
        maxLife: 0.74,
        gravity: 270,
        coin: false
      });
    }

    this.popups.push({
      x: cx + (Math.random() - 0.5) * 56,
      y: cy - 18,
      text: damageText,
      sub: tag,
      color: isExplode ? "#ff7a94" : isEcho ? "#e9d5ff" : isCrit ? "#ffe478" : isCrush ? "#fdba74" : "#ffffff",
      size: isCrit || isCrush || isExplode ? 22 : 17,
      life: 1.0
    });
  }

  triggerLightning(damageText) {
    this.hitFlash = 1.0;
    this.hitStop = 0.05;
    this.camZoom = 0.09;
    this.knockback = 22;
    this.screenFlash = 0.65;
    this.screenFlashColor = "rgba(104, 224, 255, 0.34)";

    const cx = this.w * 0.5;
    const cy = this.h * 0.48;
    const pts = [{ x: cx + (Math.random() - 0.5) * 36, y: 0 }];
    for (let i = 1; i < 6; i++) {
      pts.push({ x: cx + (Math.random() - 0.5) * 44, y: (cy * i) / 6 });
    }
    pts.push({ x: cx, y: cy });
    this.bolts.push({ pts, life: 1.0 });

    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 180;
      this.particles.push({
        x: cx, y: cy,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 30,
        r: 2 + Math.random() * 2.4,
        color: i % 2 ? "#7dd3fc" : "#ffffff",
        life: 0.42 + Math.random() * 0.28, maxLife: 0.7,
        gravity: 160, coin: false
      });
    }

    this.popups.push({
      x: cx, y: cy - 30,
      text: `⚡ ${damageText}`, sub: "МОЛНИЯ",
      color: "#7dd3fc", size: 21, life: 1.1
    });
  }

  triggerGoldBurst(goldText, count = 9) {
    const cx = this.w * 0.5;
    const cy = this.h * 0.52;
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spd = 75 + Math.random() * 140;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 24, y: cy,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 50,
        r: 4.2, color: "#facc15",
        life: 0.70 + Math.random() * 0.35, maxLife: 1.05,
        gravity: 340, coin: true
      });
    }
    if (goldText) {
      this.popups.push({
        x: cx + (Math.random() - 0.5) * 42, y: cy - 8,
        text: goldText, sub: "",
        color: "#fde047", size: 15, life: 1.05
      });
    }
  }

  triggerKill(goldText) {
    this.deathAnim = 1.0;
    this.camZoom = 0.06;
    this.triggerGoldBurst(goldText, this.monster && this.monster.isBoss ? 20 : 11);
  }

  triggerBossAttack() {
    this.lunge = 1.0;
    this.camZoom = 0.11;
    this.screenFlash = 0.85;
    this.screenFlashColor = "rgba(210, 28, 38, 0.44)";
  }

  // --- ПРЕДРЕНДЕР ГРАФИЧНЫХ ГОТИЧЕСКИХ ФОНОВ (DARKEST DUNGEON STYLE) ---
  _getStaticBackdrop(ch) {
    if (this.bgCache.has(ch)) return this.bgCache.get(ch);

    const off = document.createElement("canvas");
    off.width = Math.round(this.w * this.dpr);
    off.height = Math.round(this.h * this.dpr);
    const ctx = off.getContext("2d");
    ctx.scale(this.dpr, this.dpr);

    const w = this.w, h = this.h;
    const floorY = h * 0.79;

    // 1. Драматичный тёмный градиент неба/стен с контрастной подсветкой за врагом
    const themes = {
      1: { top: "#0b0806", mid: "#28190e", bot: "#090604", rim: "rgba(235, 152, 54, 0.28)", ink: "#050403" },
      2: { top: "#050a10", mid: "#112536", bot: "#04070b", rim: "rgba(64, 188, 240, 0.25)", ink: "#03060a" },
      3: { top: "#0c0503", mid: "#361409", bot: "#0a0403", rim: "rgba(255, 102, 24, 0.34)", ink: "#070302" },
      4: { top: "#0e0406", mid: "#380d12", bot: "#0b0304", rim: "rgba(238, 52, 52, 0.34)", ink: "#080203" },
      5: { top: "#070512", mid: "#201342", bot: "#05030d", rim: "rgba(156, 114, 250, 0.30)", ink: "#04030a" },
      6: { top: "#04020a", mid: "#280f42", bot: "#030108", rim: "rgba(220, 96, 248, 0.34)", ink: "#020105" }
    };
    const th = themes[ch] || themes[1];

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, th.top);
    bg.addColorStop(0.58, th.mid);
    bg.addColorStop(1, th.bot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Контровой луч позади центра арены (выделяет силуэт врага!)
    const rim = ctx.createRadialGradient(w * 0.5, h * 0.50, 12, w * 0.5, h * 0.50, w * 0.42);
    rim.addColorStop(0, th.rim);
    rim.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, w, h);

    // 2. Архитектура локации (резкие тушевые силуэты)
    ctx.fillStyle = th.ink;
    ctx.strokeStyle = "rgba(255, 224, 175, 0.12)";
    ctx.lineWidth = 1.5;

    if (ch === 1) {
      // Погреб таверны: каменная кладка, массивные дубовые балки, винные бочки и железная решётка
      for (let row = 0; row < 6; row++) {
        const y = row * 24;
        ctx.strokeStyle = "rgba(0,0,0,0.45)";
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        for (let col = 0; col < 8; col++) {
          const x = col * 52 + (row % 2 ? 26 : 0);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 24); ctx.stroke();
        }
      }
      // Массивная арка сзади
      ctx.fillStyle = "rgba(6, 4, 3, 0.72)";
      ctx.beginPath();
      ctx.rect(0, 0, w, floorY);
      ctx.arc(w * 0.5, floorY, w * 0.36, Math.PI, 0, false);
      ctx.fill("evenodd");
      // Деревянные балки по краям и бочки-силуэты
      ctx.fillStyle = th.ink;
      ctx.fillRect(0, 0, 24, h);
      ctx.fillRect(w - 24, 0, 24, h);
      ctx.beginPath(); ctx.ellipse(34, floorY - 22, 22, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(w - 34, floorY - 24, 24, 32, 0, 0, Math.PI * 2); ctx.fill();
    } else if (ch === 2) {
      // Катакомбы: стрельчатые готические арки, решётка склепа, ниши с черепами
      ctx.fillStyle = "rgba(4, 7, 11, 0.82)";
      [0.14, 0.86].forEach((px) => {
        ctx.fillRect(w * px - 18, 0, 36, floorY);
        ctx.strokeStyle = "rgba(110, 200, 240, 0.16)";
        ctx.strokeRect(w * px - 18, 0, 36, floorY);
      });
      // Готическая решётка на заднем плане
      ctx.strokeStyle = "rgba(5, 10, 16, 0.7)";
      ctx.lineWidth = 3;
      for (let x = w * 0.26; x <= w * 0.74; x += 22) {
        ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, floorY); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(w * 0.24, floorY * 0.45); ctx.lineTo(w * 0.76, floorY * 0.45); ctx.stroke();
    } else if (ch === 3) {
      // Кузня Глубин: гигантская наковальня-арка, зубчатые шестерни, цепи
      ctx.fillStyle = th.ink;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, floorY); ctx.lineTo(w * 0.82, floorY);
      ctx.lineTo(w * 0.75, 22); ctx.lineTo(w * 0.25, 22); ctx.lineTo(w * 0.18, floorY); ctx.lineTo(0, floorY);
      ctx.closePath(); ctx.fill();
      // Зубчатое колесо за горном
      ctx.strokeStyle = "rgba(255, 130, 50, 0.16)";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(w * 0.5, floorY * 0.62, 54, 0, Math.PI * 2); ctx.stroke();
    } else if (ch === 4) {
      // Чертоги Пепла: острые зубцы сталактитов, силуэты гор золота и трещины лавы
      ctx.fillStyle = th.ink;
      for (let i = 0; i < 11; i++) {
        const sx = (i / 10) * w;
        const sh = 18 + ((i * 19) % 28);
        ctx.beginPath(); ctx.moveTo(sx - 20, 0); ctx.lineTo(sx + 20, 0); ctx.lineTo(sx, sh); ctx.closePath(); ctx.fill();
      }
      // Золотые холмы в темноте
      ctx.fillStyle = "#1c0e06";
      ctx.beginPath(); ctx.moveTo(0, floorY); ctx.quadraticCurveTo(w * 0.18, floorY - 52, w * 0.35, floorY); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w, floorY); ctx.quadraticCurveTo(w * 0.82, floorY - 56, w * 0.64, floorY); ctx.fill();
      ctx.strokeStyle = "rgba(245, 185, 52, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(4, floorY - 2); ctx.quadraticCurveTo(w * 0.18, floorY - 50, w * 0.34, floorY - 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w - 4, floorY - 2); ctx.quadraticCurveTo(w * 0.82, floorY - 54, w * 0.65, floorY - 2); ctx.stroke();
    } else if (ch === 5) {
      // Перевёрнутая Башня: книжные полки вверх ногами, огромные стрельчатые витражи
      ctx.fillStyle = th.ink;
      ctx.fillRect(0, 0, 32, h); ctx.fillRect(w - 32, 0, 32, h);
      // Полки на потолке (перевёрнутые колонны)
      for (let x = 44; x < w - 44; x += 48) {
        ctx.fillRect(x, 0, 12, 34 + (x % 24));
      }
      ctx.strokeStyle = "rgba(167, 139, 250, 0.20)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(w * 0.5, floorY * 0.58, 60, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(w * 0.5, floorY * 0.58, 42, 0, Math.PI * 2); ctx.stroke();
    } else {
      // Глава VI: За Ширмой Мастера — разорванный картон ширмы, тетрадная сетка и бездна!
      ctx.strokeStyle = "rgba(180, 130, 255, 0.12)";
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, floorY); ctx.stroke(); }
      for (let y = 0; y < floorY; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      // Рваные края проломленной ширмы Мастера по бокам
      ctx.fillStyle = "#0b0714";
      ctx.strokeStyle = "rgba(224, 180, 78, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(48, 0); ctx.lineTo(28, h * 0.25); ctx.lineTo(54, h * 0.5);
      ctx.lineTo(26, h * 0.78); ctx.lineTo(44, h); ctx.lineTo(0, h); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w, 0); ctx.lineTo(w - 48, 0); ctx.lineTo(w - 28, h * 0.28); ctx.lineTo(w - 54, h * 0.54);
      ctx.lineTo(w - 24, h * 0.80); ctx.lineTo(w - 44, h); ctx.lineTo(w, h); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // 3. Гравюрная тушевая штриховка (фирменный приём Darkest Dungeon!)
    ctx.strokeStyle = "rgba(0, 0, 0, 0.28)";
    ctx.lineWidth = 1;
    for (let i = -h; i < w; i += 11) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 34, 48);
      ctx.stroke();
    }

    // 4. Пол арены и каменные плиты перспективы
    ctx.fillStyle = th.ink;
    ctx.fillRect(0, floorY, w, h - floorY);
    ctx.strokeStyle = "rgba(255, 224, 165, 0.18)";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(w, floorY); ctx.stroke();
    for (let i = -3; i <= 3; i++) {
      ctx.strokeStyle = "rgba(255, 224, 165, 0.08)";
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 32, floorY);
      ctx.lineTo(w * 0.5 + i * 76, h);
      ctx.stroke();
    }

    // 5. Глубокая готическая виньетка по краям
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.24, w * 0.5, h * 0.5, w * 0.68);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.72)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    this.bgCache.set(ch, off);
    return off;
  }

  // Дешёвая отрисовка светящихся глаз БЕЗ shadowBlur (в 10 раз быстрее на телефоне)
  _drawGlowEye(ctx, x, y, col, r = 3.2) {
    const g = ctx.createRadialGradient(x, y, 0.5, x, y, r * 3.4);
    g.addColorStop(0, col);
    g.addColorStop(0.35, col);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * 3.4, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fill();
  }

  // Готическая штриховка по телу монстра (добавляет фактуру комикса/гравюры)
  _drawInkHatch(ctx, x1, y1, x2, y2, count = 4) {
    ctx.strokeStyle = "rgba(0, 0, 0, 0.65)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < count; i++) {
      const f = i / Math.max(1, count - 1);
      const sx = x1 + (x2 - x1) * f;
      const sy = y1 + (y2 - y1) * f;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 6, sy + 9); ctx.stroke();
    }
  }

  _drawMonster(ctx, t) {
    const m = this.monster;
    if (!m) return;

    const cx = this.w * 0.5 + (Math.random() - 0.5) * (this.hitFlash * 9);
    const baseY = this.h * 0.77;
    const breath = Math.sin(t * 3.1);
    const bob = breath * 3.0;

    // Густая чёрная тень под врагом
    const shadowScale = (m.isBoss ? 1.4 : 1.05) * (1 - this.deathAnim * 0.7);
    ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 4, 42 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Зловещая аура босса
    if (m.isBoss && this.deathAnim <= 0.1) {
      const aura = ctx.createRadialGradient(cx, baseY - 40, 10, cx, baseY - 40, 74 + breath * 6);
      aura.addColorStop(0, `${m.color}42`);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(cx, baseY - 40, 78, 0, Math.PI * 2); ctx.fill();
    }

    ctx.save();
    const spawnScale = 1 - this.spawnAnim * 0.35;
    const lungeScale = 1 + Math.sin(this.lunge * Math.PI) * 0.32;
    const deathScale = 1 - this.deathAnim * 0.45;
    const totalScale = (m.isBoss ? 1.18 : 1.0) * spawnScale * lungeScale * deathScale;

    ctx.translate(cx, baseY - 40 + bob - this.knockback * 0.55 + Math.sin(this.lunge * Math.PI) * 18);
    ctx.scale(totalScale * (1 + breath * 0.025), totalScale * (1 - breath * 0.025));
    ctx.globalAlpha = Math.max(0, 1 - this.deathAnim);

    this._drawGothicRig(ctx, m.key, m.color, t, m.isBoss);

    // Резкая комиксная вспышка при ударе
    if (this.hitFlash > 0.12) {
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = `rgba(255, 220, 180, ${this.hitFlash * 0.45})`;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  _drawGothicRig(ctx, key, accent, t, isBoss) {
    const sway = Math.sin(t * 2.8);
    const flap = Math.sin(t * 7.2);
    const ink = "#0b090e";

    ctx.lineJoin = "miter";
    ctx.lineCap = "round";

    if (key === "rat" || key === "boss_rat") {
      // Хвост-кнут
      ctx.strokeStyle = "#5c3430"; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(22, 18); ctx.quadraticCurveTo(46, 10 + sway * 10, 40, -18 + sway * 6); ctx.stroke();
      // Взъерошенная спина в чёрной туши с острым контурным светом
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-30, 22); ctx.lineTo(-28, -4); ctx.lineTo(-18, -16); ctx.lineTo(-8, -8);
      ctx.lineTo(0, -18); ctx.lineTo(10, -8); ctx.lineTo(22, -16); ctx.lineTo(30, 6); ctx.lineTo(26, 24);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Внутренняя цветная полутень (chiaroscuro)
      ctx.fillStyle = key === "boss_rat" ? "#3b1c10" : "#2e221b";
      ctx.beginPath(); ctx.ellipse(-2, 4, 18, 12, -0.1, 0, Math.PI * 2); ctx.fill();
      this._drawInkHatch(ctx, -10, 4, 12, 8, 4);
      // Хищные глаза и клыки
      this._drawGlowEye(ctx, -8, -1, "#ff2a2a", key === "boss_rat" ? 3.8 : 2.8);
      this._drawGlowEye(ctx, 8, -1, "#ff2a2a", key === "boss_rat" ? 3.8 : 2.8);
      ctx.fillStyle = "#f5ebd6";
      ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(-3, 19); ctx.lineTo(0, 10); ctx.fill();
      ctx.beginPath(); ctx.moveTo(2, 10); ctx.lineTo(5, 19); ctx.lineTo(8, 10); ctx.fill();
      if (key === "boss_rat") {
        ctx.fillStyle = "#c78818"; ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-14, -15); ctx.lineTo(-12, -31); ctx.lineTo(-4, -20); ctx.lineTo(0, -34);
        ctx.lineTo(4, -20); ctx.lineTo(12, -31); ctx.lineTo(14, -15); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      return;
    }

    if (key === "slime") {
      const sq = Math.sin(t * 4.4) * 4;
      ctx.fillStyle = "#081c10"; ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-32 - sq, 26); ctx.quadraticCurveTo(-34, -16 + sq, -6, -22 + sq);
      ctx.quadraticCurveTo(28, -22 + sq, 32 + sq, 26); ctx.quadraticCurveTo(0, 32, -32 - sq, 26);
      ctx.fill(); ctx.stroke();
      // Внутри — поглощённый череп!
      ctx.fillStyle = "rgba(187, 247, 208, 0.25)";
      ctx.beginPath(); ctx.arc(4, 2 + sway * 3, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#05140a";
      ctx.beginPath(); ctx.arc(0, 1 + sway * 3, 2.5, 0, Math.PI * 2); ctx.arc(8, 1 + sway * 3, 2.5, 0, Math.PI * 2); ctx.fill();
      this._drawGlowEye(ctx, -12, 4, "#86efac", 3.0);
      this._drawGlowEye(ctx, 14, 2, "#86efac", 2.6);
      return;
    }

    if (key === "goblin" || key === "kobold" || key === "imp") {
      const tone = key === "goblin" ? "#263b0b" : key === "kobold" ? "#4c0d1f" : "#5c1f08";
      // Рваный плащ силуэтом
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-20, 2); ctx.lineTo(20, 2); ctx.lineTo(28, 30); ctx.lineTo(12, 24);
      ctx.lineTo(0, 32); ctx.lineTo(-12, 24); ctx.lineTo(-28, 30); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Острые уши/рога + череп-голова
      ctx.fillStyle = tone;
      ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(-42, -16 + sway * 4); ctx.lineTo(-16, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, -8); ctx.lineTo(42, -16 - sway * 4); ctx.lineTo(16, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(18, -8); ctx.lineTo(12, 10); ctx.lineTo(-12, 10); ctx.lineTo(-18, -8); ctx.closePath();
      ctx.fill(); ctx.stroke();
      this._drawGlowEye(ctx, -7, -6, "#fde047", 3.0);
      this._drawGlowEye(ctx, 7, -6, "#fde047", 3.0);
      // Кривой тесак
      ctx.save(); ctx.translate(25, 8); ctx.rotate(-0.35 + sway * 0.25);
      ctx.fillStyle = "#cbd5e1"; ctx.strokeStyle = ink; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(8, -2); ctx.lineTo(-3, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      return;
    }

    if (key === "mimic") {
      const chomp = Math.abs(Math.sin(t * 4.2)) * 12;
      ctx.fillStyle = ink; ctx.strokeStyle = "#d97706"; ctx.lineWidth = 2.5;
      ctx.fillRect(-28, 4, 56, 26); ctx.strokeRect(-28, 4, 56, 26);
      ctx.fillStyle = "#451a03"; ctx.fillRect(-24, 8, 48, 18);
      this._drawInkHatch(ctx, -18, 10, 18, 10, 5);
      // Распахнутая пасть-крышка
      ctx.save(); ctx.translate(0, 4 - chomp);
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-22, -22); ctx.lineTo(22, -22); ctx.lineTo(30, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      this._drawGlowEye(ctx, -10, -11, "#ff2e2e", 3.2);
      this._drawGlowEye(ctx, 10, -11, "#ff2e2e", 3.2);
      ctx.restore();
      // Клыки и багровый язык
      ctx.fillStyle = "#fef3c7";
      for (let x = -22; x <= 16; x += 9) {
        ctx.beginPath(); ctx.moveTo(x, 4 - chomp); ctx.lineTo(x + 4, 12 - chomp); ctx.lineTo(x + 8, 4 - chomp); ctx.fill();
      }
      ctx.strokeStyle = "#e11d48"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(12, 22 + sway * 4, 22, 12); ctx.stroke();
      return;
    }

    if (key === "spider") {
      ctx.strokeStyle = ink; ctx.lineWidth = 5;
      for (let i = 0; i < 4; i++) {
        const yOff = -8 + i * 7;
        const wgl = Math.sin(t * 6.5 + i * 1.4) * 5;
        ctx.beginPath(); ctx.moveTo(-10, yOff); ctx.lineTo(-34, yOff - 12 + wgl); ctx.lineTo(-46, yOff + 16); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(10, yOff); ctx.lineTo(34, yOff - 12 - wgl); ctx.lineTo(46, yOff + 16); ctx.stroke();
      }
      ctx.strokeStyle = accent; ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const yOff = -8 + i * 7;
        const wgl = Math.sin(t * 6.5 + i * 1.4) * 5;
        ctx.beginPath(); ctx.moveTo(-10, yOff); ctx.lineTo(-34, yOff - 12 + wgl); ctx.lineTo(-46, yOff + 16); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(10, yOff); ctx.lineTo(34, yOff - 12 - wgl); ctx.lineTo(46, yOff + 16); ctx.stroke();
      }
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(0, -12, 17, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 8, 14, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      this._drawGlowEye(ctx, -6, 9, "#f43f5e", 2.6);
      this._drawGlowEye(ctx, 6, 9, "#f43f5e", 2.6);
      this._drawGlowEye(ctx, 0, 12, "#f43f5e", 2.0);
      return;
    }

    if (key === "skeleton" || key === "ghoul" || key === "boss_knight" || key === "armor" || key === "drakeguard" || key === "mirror_self") {
      // Мрачный рыцарь / нежить в плаще с огромным двуручником
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-24, -8); ctx.lineTo(24, -8); ctx.lineTo(34 + sway * 4, 34);
      ctx.lineTo(14, 26); ctx.lineTo(0, 34); ctx.lineTo(-14, 26); ctx.lineTo(-34 + sway * 4, 34);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Латные плечи и грудь
      ctx.fillStyle = key === "mirror_self" ? "#261a59" : "#181d26";
      ctx.beginPath();
      ctx.moveTo(-24, -8); ctx.lineTo(24, -8); ctx.lineTo(16, 22); ctx.lineTo(-16, 22); ctx.closePath();
      ctx.fill(); ctx.stroke();
      this._drawInkHatch(ctx, -12, -2, 12, 2, 4);

      // Шлем / череп
      ctx.fillStyle = key === "skeleton" ? "#d6dce5" : ink;
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(14, -22); ctx.lineTo(11, -6); ctx.lineTo(-11, -6); ctx.lineTo(-14, -22); ctx.closePath();
      ctx.fill(); ctx.stroke();
      if (isBoss || key === "drakeguard") {
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.moveTo(-12, -24); ctx.lineTo(-30, -42); ctx.lineTo(-6, -30); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(12, -24); ctx.lineTo(30, -42); ctx.lineTo(6, -30); ctx.fill(); ctx.stroke();
      }
      this._drawGlowEye(ctx, -5, -18, key === "drakeguard" ? "#fbbf24" : "#38bdf8", 3.1);
      this._drawGlowEye(ctx, 5, -18, key === "drakeguard" ? "#fbbf24" : "#38bdf8", 3.1);

      // Огромный двуручник + щит
      ctx.save(); ctx.translate(27, 4); ctx.rotate(-0.18 + sway * 0.16);
      ctx.fillStyle = "#e2e8f0"; ctx.strokeStyle = ink; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(5, -34); ctx.lineTo(4, 4); ctx.lineTo(-4, 4); ctx.lineTo(-5, -34); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = accent; ctx.fillRect(-10, 2, 20, 4);
      ctx.restore();

      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-32, -8); ctx.lineTo(-14, -8); ctx.lineTo(-14, 14); ctx.lineTo(-23, 28); ctx.lineTo(-32, 14); ctx.closePath();
      ctx.fill(); ctx.stroke();
      return;
    }

    if (key === "orc" || key === "golem" || key === "boss_colossus" || key === "poly_sentinel") {
      // Массивный монолитный тяжеловес / Колосс
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.8;
      // Гигантские рубленые плечи
      ctx.beginPath(); ctx.moveTo(-44, -8 + sway * 2); ctx.lineTo(-24, -26); ctx.lineTo(-12, 8); ctx.lineTo(-38, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(44, -8 - sway * 2); ctx.lineTo(24, -26); ctx.lineTo(12, 8); ctx.lineTo(38, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Торс
      ctx.fillStyle = key === "orc" ? "#21330c" : "#1c1716";
      ctx.beginPath(); ctx.moveTo(-26, -20); ctx.lineTo(26, -20); ctx.lineTo(18, 32); ctx.lineTo(-18, 32); ctx.closePath(); ctx.fill(); ctx.stroke();
      this._drawInkHatch(ctx, -14, -10, 14, -6, 5);
      // Рубленая голова
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.moveTo(-14, -36); ctx.lineTo(14, -36); ctx.lineTo(16, -16); ctx.lineTo(-16, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
      this._drawGlowEye(ctx, -6, -26, key === "poly_sentinel" ? "#67e8f9" : "#ff5210", 3.4);
      this._drawGlowEye(ctx, 6, -26, key === "poly_sentinel" ? "#67e8f9" : "#ff5210", 3.4);
      // Раскалённое ядро горна на груди
      this._drawGlowEye(ctx, 0, 5, accent, 5.5 + Math.sin(t * 5) * 1.1);
      return;
    }

    if (key === "wyvern" || key === "boss_dragon" || key === "gargoyle" || key === "salamander" || key === "chimera") {
      // Крылатый зверь / Алый Дракон с размашистыми перепончатыми крыльями
      const wy = -32 + flap * 13;
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-64, wy); ctx.lineTo(-50, 14); ctx.lineTo(-34, 8); ctx.lineTo(-24, 20); ctx.lineTo(-12, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(64, wy); ctx.lineTo(50, 14); ctx.lineTo(34, 8); ctx.lineTo(24, 20); ctx.lineTo(12, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Торс
      ctx.fillStyle = key === "gargoyle" ? "#1e293b" : key === "chimera" ? "#2e1065" : "#3d080b";
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(22, 6); ctx.lineTo(14, 30); ctx.lineTo(-14, 30); ctx.lineTo(-22, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Острая драконья пасть + рога
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(20, -16); ctx.lineTo(12, 2); ctx.lineTo(-12, 2); ctx.lineTo(-20, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-10, -28); ctx.lineTo(-26, -46); ctx.moveTo(10, -28); ctx.lineTo(26, -46); ctx.stroke();
      this._drawGlowEye(ctx, -7, -16, "#fde047", isBoss ? 3.8 : 3.0);
      this._drawGlowEye(ctx, 7, -16, "#fde047", isBoss ? 3.8 : 3.0);
      return;
    }

    if (key === "necro" || key === "boss_mage" || key === "wraith" || key === "grimoire" || key === "chrono_echo") {
      // Готический архимаг / призрак в глубоком капюшоне + орбитальные сигилы
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -36); ctx.lineTo(22, -16); ctx.lineTo(28, 30);
      ctx.lineTo(12, 20); ctx.lineTo(0, 32); ctx.lineTo(-12, 20); ctx.lineTo(-28, 30); ctx.lineTo(-22, -16);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      this._drawInkHatch(ctx, -14, 0, 14, 2, 5);
      // Пустота под капюшоном
      ctx.fillStyle = "#030206";
      ctx.beginPath(); ctx.ellipse(0, -13, 11, 14, 0, 0, Math.PI * 2); ctx.fill();
      this._drawGlowEye(ctx, -5, -13, accent, 3.1);
      this._drawGlowEye(ctx, 5, -13, accent, 3.1);
      for (let i = 0; i < 3; i++) {
        const a = t * 2.1 + (i * Math.PI * 2) / 3;
        this._drawGlowEye(ctx, Math.cos(a) * 38, -4 + Math.sin(a) * 14, accent, 2.2);
      }
      return;
    }

    if (key === "eye") {
      ctx.fillStyle = ink; ctx.strokeStyle = "#e879f9"; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(-42, 0); ctx.quadraticCurveTo(0, -32, 42, 0); ctx.quadraticCurveTo(0, 32, -42, 0); ctx.fill(); ctx.stroke();
      const lookX = Math.sin(t * 2.1) * 8;
      ctx.fillStyle = "#6d28d9"; ctx.beginPath(); ctx.arc(lookX, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#030106"; ctx.beginPath(); ctx.ellipse(lookX, 0, 4.5, 11, 0, 0, Math.PI * 2); ctx.fill();
      this._drawGlowEye(ctx, lookX + 4, -4, "#ffffff", 2.0);
      return;
    }

    // Финальный Босс (Глава VI): Рука Мастера, держащая пылающую многогранную печать!
    ctx.save();
    ctx.rotate(t * 0.75);
    ctx.strokeStyle = "#e879f9"; ctx.lineWidth = 2.6;
    ctx.strokeRect(-30, -30, 60, 60);
    ctx.rotate(Math.PI / 4 - t * 1.5);
    ctx.strokeStyle = "#67e8f9"; ctx.lineWidth = 2.4;
    ctx.fillStyle = ink;
    ctx.fillRect(-24, -24, 48, 48);
    ctx.strokeRect(-24, -24, 48, 48);
    ctx.restore();
    this._drawGlowEye(ctx, 0, 0, "#f0abfc", 6.5 + Math.sin(t * 5) * 1.5);
  }

  _drawEffects(ctx, dt) {
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life -= dt * 3.8;
      if (s.life <= 0) { this.slashes.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.globalAlpha = s.life;
      if (s.isRing) {
        const r = s.radius * (1.35 - s.life * 0.85);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 4.5 * s.life;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.rotate(s.angle);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 6.5 * s.life;
        ctx.lineCap = "round";
        ctx.beginPath(); ctx.arc(0, 0, s.radius, -0.95, 0.95); ctx.stroke();
      }
      ctx.restore();
    }

    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt * 3.4;
      if (b.life <= 0) { this.bolts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = b.life;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 10 * b.life;
      ctx.beginPath();
      b.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5 * b.life;
      ctx.stroke();
      ctx.restore();
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.coin && p.y > this.h * 0.82) {
        p.y = this.h * 0.82;
        p.vy *= -0.45;
        p.vx *= 0.8;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / (p.maxLife * 0.5));
      if (p.coin) {
        ctx.fillStyle = "#facc15"; ctx.strokeStyle = "#78350f"; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt * 1.08;
      if (pop.life <= 0) { this.popups.splice(i, 1); continue; }
      pop.y -= dt * 36;
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life * 2.2);
      ctx.textAlign = "center";
      ctx.font = `700 ${pop.size}px "Cinzel", Georgia, serif`;
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      if (pop.sub) {
        ctx.font = `700 10px "Inter", sans-serif`;
        ctx.strokeText(pop.sub, pop.x, pop.y + 13);
        ctx.fillStyle = "#fde68a";
        ctx.fillText(pop.sub, pop.x, pop.y + 13);
      }
      ctx.restore();
    }

    if (this.screenFlash > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.screenFlash;
      ctx.fillStyle = this.screenFlashColor;
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.restore();
      this.screenFlash = Math.max(0, this.screenFlash - dt * 2.8);
    }
  }

  _loop(now) {
    requestAnimationFrame(this._loop);
    if (document.hidden) return;

    const hasCombatFx =
      this.hitFlash > 0.01 || this.lunge > 0.01 || this.deathAnim > 0.01 ||
      this.spawnAnim > 0.01 || this.camZoom > 0.002 || this.screenFlash > 0.01 ||
      this.particles.length > 0 || this.slashes.length > 0 || this.bolts.length > 0 || this.popups.length > 0;

    // Термо-оптимизация: 30 FPS в спокойном состоянии, 60 FPS в момент удара!
    const minInterval = hasCombatFx ? 16 : 33;
    if (now - this.lastFrameDraw < minInterval) return;
    this.lastFrameDraw = now;

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      return;
    }

    const t = now * 0.001;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);
    if (this.knockback > 0) this.knockback *= Math.pow(0.002, dt);
    if (this.camZoom > 0) this.camZoom *= Math.pow(0.005, dt);
    if (this.lunge > 0) this.lunge = Math.max(0, this.lunge - dt * 2.4);
    if (this.spawnAnim > 0) this.spawnAnim = Math.max(0, this.spawnAnim - dt * 3.8);
    if (this.deathAnim > 0) this.deathAnim = Math.max(0, this.deathAnim - dt * 2.2);

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (this.camZoom > 0.002) {
      const z = 1 + this.camZoom;
      ctx.translate(this.w * 0.5, this.h * 0.5);
      ctx.scale(z, z);
      ctx.translate(-this.w * 0.5, -this.h * 0.5);
    }

    // 1. Мгновенный блит предрендеренного готического фона
    const bgCanvas = this._getStaticBackdrop(this.chapterId);
    ctx.drawImage(bgCanvas, 0, 0, this.w, this.h);

    // 2. Живое мерцание факела и фоновые угольки
    const ch = this.chapterId;
    const pCol = ch === 3 || ch === 4 ? "255,120,48" : ch === 2 ? "96,214,255" : ch >= 5 ? "204,148,255" : "245,198,112";
    for (let i = 0; i < this.ambParticles.length; i++) {
      const p = this.ambParticles[i];
      p.y -= p.spd * 0.008 * (ch === 3 || ch === 4 ? 2.2 : 1);
      if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
      const px = p.x * this.w + Math.sin(t * 1.4 + p.phase) * 9;
      const py = p.y * this.h;
      ctx.fillStyle = `rgba(${pCol}, ${0.20 + 0.22 * Math.sin(t * 3 + p.phase)})`;
      ctx.beginPath(); ctx.arc(px, py, p.r, 0, Math.PI * 2); ctx.fill();
    }

    // 3. Монстр и эффекты боя
    this._drawMonster(ctx, t);
    this._drawEffects(ctx, dt);
    ctx.restore();
  }
}
