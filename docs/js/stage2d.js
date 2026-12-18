export class BattleStage2D {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.w = 360;
    this.h = 200;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.chapterId = 1;
    this.monster = { key: "rat", name: "Погребная крыса", color: "#c29b70", isBoss: false };

    // Анимационные состояния монстра и арены
    this.hitFlash = 0;
    this.knockback = 0;
    this.lunge = 0;
    this.deathAnim = 0;
    this.spawnAnim = 1;
    this.screenFlash = 0;
    this.screenFlashColor = "rgba(255,255,255,0.3)";

    this.particles = [];
    this.slashes = [];
    this.bolts = [];
    this.popups = [];
    this.ambParticles = [];
    for (let i = 0; i < 28; i++) {
      this.ambParticles.push({
        x: Math.random(),
        y: Math.random(),
        r: 1 + Math.random() * 2.2,
        spd: 0.04 + Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2
      });
    }

    this._onResize = this.resize.bind(this);
    window.addEventListener("resize", this._onResize);
    this.resize();

    this.lastTime = performance.now();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  resize() {
    const rect = this.canvas.parentElement ? this.canvas.parentElement.getBoundingClientRect() : { width: 360, height: 190 };
    this.w = Math.max(200, Math.round(rect.width));
    this.h = Math.max(120, Math.round(rect.height));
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

  triggerHit({ damageText, isCrit = false, isCrush = false, isEcho = false, tag = "" }) {
    this.hitFlash = 1.0;
    this.knockback = isCrit || isCrush ? 18 : 10;

    const cx = this.w * 0.5;
    const cy = this.h * 0.48;

    // Ударный след (рубящий / дробящий / эхо)
    this.slashes.push({
      x: cx + (Math.random() - 0.5) * 34,
      y: cy + (Math.random() - 0.5) * 24,
      angle: -0.7 + Math.random() * 1.4,
      life: 1.0,
      color: isEcho ? "#c084fc" : isCrit ? "#ffe37d" : isCrush ? "#fb923c" : "#ffffff",
      radius: isCrit || isCrush ? 56 : 42,
      isRing: isCrush
    });

    const pCount = isCrit || isCrush ? 18 : 10;
    const pCol = isEcho ? "#d8b4fe" : isCrit ? "#fde047" : isCrush ? "#fb923c" : "#f8fafc";
    for (let i = 0; i < pCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 170;
      this.particles.push({
        x: cx, y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        r: 2 + Math.random() * 3,
        color: pCol,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        gravity: 260,
        coin: false
      });
    }

    this.popups.push({
      x: cx + (Math.random() - 0.5) * 54,
      y: cy - 18,
      text: damageText,
      sub: tag,
      color: isEcho ? "#e9d5ff" : isCrit ? "#ffe478" : isCrush ? "#fdba74" : "#ffffff",
      size: isCrit || isCrush ? 21 : 17,
      life: 1.0
    });
  }

  triggerLightning(damageText) {
    this.hitFlash = 1.0;
    this.knockback = 20;
    this.screenFlash = 0.7;
    this.screenFlashColor = "rgba(104, 224, 255, 0.38)";

    const cx = this.w * 0.5;
    const cy = this.h * 0.48;
    const pts = [{ x: cx + (Math.random() - 0.5) * 40, y: 0 }];
    const steps = 6;
    for (let i = 1; i < steps; i++) {
      pts.push({
        x: cx + (Math.random() - 0.5) * 44,
        y: (cy * i) / steps
      });
    }
    pts.push({ x: cx, y: cy });
    this.bolts.push({ pts, life: 1.0 });

    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 190;
      this.particles.push({
        x: cx, y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 30,
        r: 2 + Math.random() * 2.5,
        color: i % 2 ? "#7dd3fc" : "#ffffff",
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        gravity: 160,
        coin: false
      });
    }

    this.popups.push({
      x: cx,
      y: cy - 30,
      text: `⚡ ${damageText}`,
      sub: "МОЛНИЯ АРХИМАГА",
      color: "#7dd3fc",
      size: 20,
      life: 1.15
    });
  }

  triggerGoldBurst(goldText, count = 10) {
    const cx = this.w * 0.5;
    const cy = this.h * 0.50;
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spd = 75 + Math.random() * 145;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 24,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 50,
        r: 4.5,
        color: "#facc15",
        life: 0.75 + Math.random() * 0.35,
        maxLife: 1.1,
        gravity: 340,
        coin: true
      });
    }
    if (goldText) {
      this.popups.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy - 8,
        text: goldText,
        sub: "",
        color: "#fde047",
        size: 15,
        life: 1.05
      });
    }
  }

  triggerKill(goldText) {
    this.deathAnim = 1.0;
    this.triggerGoldBurst(goldText, this.monster && this.monster.isBoss ? 24 : 13);
  }

  triggerBossAttack() {
    this.lunge = 1.0;
    this.screenFlash = 0.85;
    this.screenFlashColor = "rgba(239, 68, 68, 0.44)";
  }

  // --- ОТРИСОВКА ФОНОВ 6 ГЛАВ ---
  _drawBackground(ctx, t) {
    const w = this.w, h = this.h;
    const ch = this.chapterId;

    if (ch === 1) {
      // Глава I: Погреб таверны (тёплая каменная арка, бочки, раскачивающийся фонарь)
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#1c130d");
      g.addColorStop(0.7, "#2a1b12");
      g.addColorStop(1, "#120c08");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Каменная арка на заднем плане
      ctx.strokeStyle = "rgba(130, 92, 58, 0.22)";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.76, w * 0.34, Math.PI, 0);
      ctx.stroke();

      // Бочки по бокам
      const drawBarrel = (bx, by, bw, bh) => {
        ctx.fillStyle = "#3a2213";
        ctx.strokeStyle = "#1b0e07";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(bx, by, bw, bh, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#6b543a";
        ctx.beginPath();
        ctx.moveTo(bx - bw * 0.9, by - bh * 0.35); ctx.lineTo(bx + bw * 0.9, by - bh * 0.35);
        ctx.moveTo(bx - bw * 0.9, by + bh * 0.35); ctx.lineTo(bx + bw * 0.9, by + bh * 0.35);
        ctx.stroke();
      };
      drawBarrel(w * 0.12, h * 0.66, 26, 36);
      drawBarrel(w * 0.88, h * 0.68, 28, 38);

      // Качающийся фонарь сверху
      const swing = Math.sin(t * 1.6) * 0.08;
      const lx = w * 0.24 + Math.sin(swing) * 28;
      const ly = 34;
      ctx.strokeStyle = "#6e563c";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(w * 0.24, 0); ctx.lineTo(lx, ly); ctx.stroke();

      const flick = 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 17) * 0.05;
      const lg = ctx.createRadialGradient(lx, ly + 8, 2, lx, ly + 8, 95 * flick);
      lg.addColorStop(0, "rgba(255, 210, 110, 0.55)");
      lg.addColorStop(0.4, "rgba(255, 145, 48, 0.16)");
      lg.addColorStop(1, "rgba(255, 120, 30, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx, ly + 8, 95 * flick, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffe49c";
      ctx.fillRect(lx - 4, ly, 8, 11);
    } else if (ch === 2) {
      // Глава II: Забытые Катакомбы (готические колонны, голубые жаровни, туман)
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#081018");
      g.addColorStop(0.65, "#10202e");
      g.addColorStop(1, "#070c12");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Стрельчатые арки склепа
      ctx.fillStyle = "#0b1520";
      [0.14, 0.86].forEach((px) => {
        ctx.fillRect(w * px - 16, 0, 32, h * 0.82);
        // Жаровни душ
        const bx = w * px + (px < 0.5 ? 24 : -24);
        const by = h * 0.44;
        const glow = ctx.createRadialGradient(bx, by, 2, bx, by, 62);
        glow.addColorStop(0, "rgba(88, 214, 255, 0.5)");
        glow.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(bx, by, 62, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#bae6fd";
        ctx.beginPath(); ctx.arc(bx, by, 4 + Math.sin(t * 6 + px) * 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#0b1520";
      });
    } else if (ch === 3) {
      // Глава III: Кузня Глубин (пылающий горн в центре, цепи, угли)
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#140906");
      g.addColorStop(0.65, "#2b130b");
      g.addColorStop(1, "#120705");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Огненная арка горна позади врага
      const pulse = 0.88 + Math.sin(t * 3.5) * 0.12;
      const fg = ctx.createRadialGradient(w * 0.5, h * 0.58, 12, w * 0.5, h * 0.58, w * 0.42 * pulse);
      fg.addColorStop(0, "rgba(255, 160, 48, 0.52)");
      fg.addColorStop(0.45, "rgba(234, 88, 12, 0.22)");
      fg.addColorStop(1, "rgba(180, 30, 0, 0)");
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, w, h);

      // Висящие цепи
      ctx.strokeStyle = "rgba(120, 88, 72, 0.35)";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      [0.16, 0.84].forEach((cx, i) => {
        const sw = Math.sin(t * 1.4 + i) * 6;
        ctx.beginPath(); ctx.moveTo(w * cx, 0); ctx.lineTo(w * cx + sw, h * 0.52); ctx.stroke();
      });
      ctx.setLineDash([]);
    } else if (ch === 4) {
      // Глава IV: Чертоги Пепла (сталактиты, лава, горы золота)
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#140608");
      g.addColorStop(0.6, "#2c0d10");
      g.addColorStop(1, "#1a0707");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Лавовое зарево снизу
      const lava = ctx.createLinearGradient(0, h * 0.55, 0, h);
      lava.addColorStop(0, "rgba(239, 68, 68, 0)");
      lava.addColorStop(1, "rgba(255, 92, 24, 0.36)");
      ctx.fillStyle = lava;
      ctx.fillRect(0, h * 0.55, w, h * 0.45);

      // Сталактиты сверху
      ctx.fillStyle = "#0e0506";
      for (let i = 0; i < 9; i++) {
        const sx = (i / 8) * w;
        const sh = 18 + (i % 3) * 14;
        ctx.beginPath(); ctx.moveTo(sx - 18, 0); ctx.lineTo(sx + 18, 0); ctx.lineTo(sx, sh); ctx.closePath(); ctx.fill();
      }

      // Холмы золота по бокам
      ctx.fillStyle = "rgba(217, 158, 36, 0.32)";
      ctx.beginPath(); ctx.arc(w * 0.14, h * 0.84, 52, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.arc(w * 0.86, h * 0.86, 58, Math.PI, 0); ctx.fill();
    } else if (ch === 5) {
      // Глава V: Перевёрнутая Башня (вращающийся магический витраж-роза и колонны сверху)
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#0b081c");
      g.addColorStop(0.65, "#1b123b");
      g.addColorStop(1, "#090616");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w * 0.5, h * 0.46);
      ctx.rotate(t * 0.14);
      ctx.strokeStyle = "rgba(167, 139, 250, 0.22)";
      ctx.lineWidth = 2;
      [62, 46, 28].forEach((r) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); });
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62); ctx.stroke();
      }
      ctx.restore();
    } else {
      // Глава VI: Стол Архитектора (космос, туманность, разлом реальности)
      const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.45, w * 0.65);
      g.addColorStop(0, "#2b1052");
      g.addColorStop(0.55, "#110724");
      g.addColorStop(1, "#05020c");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Вращающиеся астральные многогранники на фоне
      ctx.save();
      ctx.translate(w * 0.5, h * 0.46);
      ctx.rotate(-t * 0.22);
      ctx.strokeStyle = "rgba(104, 232, 255, 0.22)";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-52, -52, 104, 104);
      ctx.rotate(Math.PI / 4 + t * 0.4);
      ctx.strokeStyle = "rgba(232, 121, 249, 0.26)";
      ctx.strokeRect(-42, -42, 84, 84);
      ctx.restore();
    }

    // Пол арены (горизонт)
    const floorY = h * 0.78;
    const fg = ctx.createLinearGradient(0, floorY, 0, h);
    fg.addColorStop(0, "rgba(0, 0, 0, 0.25)");
    fg.addColorStop(1, "rgba(0, 0, 0, 0.78)");
    ctx.fillStyle = fg;
    ctx.fillRect(0, floorY, w, h - floorY);
    ctx.strokeStyle = "rgba(255, 224, 150, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(w, floorY); ctx.stroke();

    // Фоновые атмосферные частицы
    const pCol = ch === 3 || ch === 4 ? "255,140,60" : ch === 2 ? "110,224,255" : ch >= 5 ? "210,160,255" : "255,220,145";
    for (let i = 0; i < this.ambParticles.length; i++) {
      const p = this.ambParticles[i];
      p.y -= p.spd * 0.008 * (ch === 3 || ch === 4 ? 2.4 : 1);
      if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
      const px = p.x * w + Math.sin(t * 1.4 + p.phase) * 10;
      const py = p.y * h;
      ctx.fillStyle = `rgba(${pCol}, ${0.22 + 0.25 * Math.sin(t * 3 + p.phase)})`;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- КРУПНЫЕ АНИМИРОВАННЫЕ 2D МОДЕЛИ ВСЕХ МОНСТРОВ И БОССОВ ---
  _drawMonster(ctx, t) {
    const m = this.monster;
    if (!m) return;

    const cx = this.w * 0.5 + (Math.random() - 0.5) * (this.hitFlash * 8);
    const baseY = this.h * 0.72;
    const breath = Math.sin(t * 3.2);
    const bob = breath * 3.5;

    // Тень под монстром
    const shadowScale = (m.isBoss ? 1.35 : 1.0) * (1 - this.deathAnim * 0.7);
    ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 6, 38 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Аура босса
    if (m.isBoss && this.deathAnim <= 0.1) {
      const aura = ctx.createRadialGradient(cx, baseY - 40, 8, cx, baseY - 40, 68 + breath * 6);
      aura.addColorStop(0, `${m.color}44`);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, baseY - 40, 72, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    const spawnScale = 1 - this.spawnAnim * 0.35;
    const lungeScale = 1 + Math.sin(this.lunge * Math.PI) * 0.32;
    const deathScale = 1 - this.deathAnim * 0.45;
    const totalScale = (m.isBoss ? 1.16 : 0.98) * spawnScale * lungeScale * deathScale;

    ctx.translate(cx, baseY - 38 + bob - this.knockback * 0.55 + Math.sin(this.lunge * Math.PI) * 18);
    ctx.scale(totalScale * (1 + breath * 0.025), totalScale * (1 - breath * 0.025));
    ctx.globalAlpha = Math.max(0, 1 - this.deathAnim);

    this._drawRigByKey(ctx, m.key, m.color, t, m.isBoss);

    // Белая вспышка при попадании
    if (this.hitFlash > 0.08) {
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = `rgba(255, 255, 255, ${this.hitFlash * 0.75})`;
      ctx.fillRect(-90, -90, 180, 180);
    }
    ctx.restore();
  }

  _drawRigByKey(ctx, key, accent, t, isBoss) {
    const flap = Math.sin(t * 7.5);
    const sway = Math.sin(t * 2.8);

    // Универсальная хелпер-функция светящихся глаз
    const eyes = (x1, y1, x2, y2, col, r = 3.2) => {
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(x1, y1, r, 0, Math.PI * 2); ctx.arc(x2, y2, r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    };

    if (key === "rat" || key === "boss_rat") {
      // Хвост
      ctx.strokeStyle = "#b07368"; ctx.lineWidth = 4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(22, 16); ctx.quadraticCurveTo(44, 12 + sway * 10, 38, -14 + sway * 6); ctx.stroke();
      // Тело и голова
      ctx.fillStyle = key === "boss_rat" ? "#452414" : "#564033";
      ctx.strokeStyle = accent; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(0, 10, 28, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Уши
      ctx.beginPath(); ctx.arc(-18, -12 + sway * 2, 10, 0, Math.PI * 2); ctx.arc(16, -12 - sway * 2, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#9d5a52";
      ctx.beginPath(); ctx.arc(-18, -12 + sway * 2, 5, 0, Math.PI * 2); ctx.arc(16, -12 - sway * 2, 5, 0, Math.PI * 2); ctx.fill();
      // Морда
      ctx.fillStyle = key === "boss_rat" ? "#5a321c" : "#6b5243";
      ctx.beginPath(); ctx.ellipse(0, 2, 20, 15, 0, 0, Math.PI * 2); ctx.fill();
      eyes(-8, -2, 8, -2, "#ff3030", key === "boss_rat" ? 4 : 3);
      // Зубы и нос
      ctx.fillStyle = "#f4a4a4"; ctx.beginPath(); ctx.arc(0, 6, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fef9c3"; ctx.fillRect(-5, 10, 4, 6); ctx.fillRect(1, 10, 4, 6);
      if (key === "boss_rat") {
        // Корона Короля Крыс
        ctx.fillStyle = "#f59e0b"; ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(-10, -28); ctx.lineTo(-3, -19); ctx.lineTo(0, -32); ctx.lineTo(3, -19); ctx.lineTo(10, -28); ctx.lineTo(14, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      return;
    }

    if (key === "slime") {
      const sq = Math.sin(t * 4.5) * 4;
      ctx.fillStyle = "rgba(22, 163, 74, 0.82)";
      ctx.strokeStyle = "#86efac"; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-30 - sq, 26);
      ctx.quadraticCurveTo(-32, -16 + sq, 0, -20 + sq);
      ctx.quadraticCurveTo(32, -16 + sq, 30 + sq, 26);
      ctx.quadraticCurveTo(0, 32, -30 - sq, 26);
      ctx.fill(); ctx.stroke();
      // Внутри плавающий черепок/пузыри
      ctx.fillStyle = "rgba(187, 247, 208, 0.35)";
      ctx.beginPath(); ctx.arc(10, 4 + sway * 3, 6, 0, Math.PI * 2); ctx.arc(-14, 12 - sway * 2, 4, 0, Math.PI * 2); ctx.fill();
      eyes(-10, 4, 10, 4, "#ecfccb", 3.8);
      return;
    }

    if (key === "goblin" || key === "kobold" || key === "imp") {
      const skin = key === "goblin" ? "#4d7c0f" : key === "kobold" ? "#9f1239" : "#c2410c";
      // Уши/рога
      ctx.fillStyle = skin; ctx.strokeStyle = accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-38, -14 + sway * 4); ctx.lineTo(-18, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(16, -6); ctx.lineTo(38, -14 - sway * 4); ctx.lineTo(18, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Плащ/тело
      ctx.fillStyle = "#292524";
      ctx.beginPath(); ctx.moveTo(-18, 8); ctx.lineTo(18, 8); ctx.lineTo(24, 30); ctx.lineTo(-24, 30); ctx.closePath(); ctx.fill();
      // Голова
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.ellipse(0, -4, 19, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      eyes(-7, -6, 7, -6, "#fde047", 3.2);
      // Кинжал в руке
      ctx.save(); ctx.translate(24, 10); ctx.rotate(-0.4 + sway * 0.25);
      ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(5, 0); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#92400e"; ctx.fillRect(-2, 0, 4, 9);
      ctx.restore();
      return;
    }

    if (key === "mimic") {
      const chomp = Math.abs(Math.sin(t * 4)) * 10;
      ctx.fillStyle = "#6c3a16"; ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2.4;
      ctx.fillRect(-26, 2, 52, 26); ctx.strokeRect(-26, 2, 52, 26);
      // Крышка
      ctx.save(); ctx.translate(0, 2 - chomp);
      ctx.fillStyle = "#854d0e";
      ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(-22, -20); ctx.lineTo(22, -20); ctx.lineTo(28, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      eyes(-10, -10, 10, -10, "#ff2e2e", 3.4);
      ctx.restore();
      // Зубы и язык
      ctx.fillStyle = "#1c0707"; ctx.fillRect(-24, 2 - chomp, 48, chomp + 6);
      ctx.fillStyle = "#fef3c7";
      for (let x = -20; x <= 16; x += 9) {
        ctx.beginPath(); ctx.moveTo(x, 2 - chomp); ctx.lineTo(x + 4, 8 - chomp); ctx.lineTo(x + 8, 2 - chomp); ctx.fill();
      }
      ctx.strokeStyle = "#f43f5e"; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0, 5); ctx.quadraticCurveTo(10, 18 + sway * 4, 18, 12); ctx.stroke();
      return;
    }

    if (key === "spider") {
      ctx.strokeStyle = "#6366f1"; ctx.lineWidth = 3; ctx.lineCap = "round";
      for (let i = 0; i < 4; i++) {
        const yOff = -8 + i * 7;
        const wiggle = Math.sin(t * 7 + i * 1.4) * 5;
        ctx.beginPath(); ctx.moveTo(-12, yOff); ctx.lineTo(-32, yOff - 10 + wiggle); ctx.lineTo(-42, yOff + 14); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(12, yOff); ctx.lineTo(32, yOff - 10 - wiggle); ctx.lineTo(42, yOff + 14); ctx.stroke();
      }
      ctx.fillStyle = "#1e1b4b"; ctx.strokeStyle = "#818cf8"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(0, -10, 16, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 8, 14, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      eyes(-6, 9, 6, 9, "#f43f5e", 2.8);
      eyes(-2, 12, 2, 12, "#f43f5e", 1.8);
      return;
    }

    if (key === "skeleton" || key === "ghoul" || key === "boss_knight" || key === "armor" || key === "drakeguard" || key === "mirror_self") {
      const isDark = key === "boss_knight" || key === "armor" || key === "drakeguard";
      const mainCol = key === "mirror_self" ? "#4338ca" : isDark ? "#334155" : "#cbd5e1";
      // Плащ
      ctx.fillStyle = key === "boss_knight" ? "#1e3a8a" : key === "drakeguard" ? "#7f1d1d" : "#1e293b";
      ctx.beginPath(); ctx.moveTo(-22, -4); ctx.lineTo(22, -4); ctx.lineTo(30 + sway * 4, 34); ctx.lineTo(-30 + sway * 4, 34); ctx.closePath(); ctx.fill();
      // Торс/доспех
      ctx.fillStyle = mainCol; ctx.strokeStyle = accent; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.roundRect(-18, -4, 36, 30, 7); ctx.fill(); ctx.stroke();
      // Голова/шлем
      ctx.beginPath(); ctx.arc(0, -18, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (isBoss || key === "drakeguard") {
        // Рогатый шлем
        ctx.beginPath(); ctx.moveTo(-14, -22); ctx.lineTo(-26, -36); ctx.lineTo(-8, -28); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(14, -22); ctx.lineTo(26, -36); ctx.lineTo(8, -28); ctx.fill(); ctx.stroke();
      }
      eyes(-6, -18, 6, -18, key === "drakeguard" ? "#fbbf24" : "#38bdf8", 3.3);
      // Меч и щит
      ctx.save(); ctx.translate(26, 4); ctx.rotate(-0.2 + sway * 0.18);
      ctx.fillStyle = "#e2e8f0"; ctx.fillRect(-3, -34, 6, 38);
      ctx.fillStyle = accent; ctx.fillRect(-9, 2, 18, 4);
      ctx.restore();
      ctx.fillStyle = "#1e293b"; ctx.strokeStyle = accent; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-30, -6); ctx.lineTo(-14, -6); ctx.lineTo(-14, 14); ctx.lineTo(-22, 24); ctx.lineTo(-30, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      return;
    }

    if (key === "orc" || key === "golem" || key === "boss_colossus" || key === "poly_sentinel") {
      // Могучий тяжеловес / Колосс
      ctx.fillStyle = key === "orc" ? "#365314" : key === "poly_sentinel" ? "#1e293b" : "#292524";
      ctx.strokeStyle = accent; ctx.lineWidth = 2.8;
      // Наплечники
      ctx.beginPath(); ctx.arc(-28, -6 + sway * 2, 16, 0, Math.PI * 2); ctx.arc(28, -6 - sway * 2, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Монолитный торс
      ctx.beginPath(); ctx.moveTo(-24, -18); ctx.lineTo(24, -18); ctx.lineTo(18, 30); ctx.lineTo(-18, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Голова
      ctx.beginPath(); ctx.roundRect(-14, -34, 28, 22, 6); ctx.fill(); ctx.stroke();
      eyes(-6, -24, 6, -24, key === "poly_sentinel" ? "#67e8f9" : "#ff5500", 3.5);
      // Ядро горна на груди
      ctx.fillStyle = accent;
      ctx.shadowColor = accent; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(0, 4, 7 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      return;
    }

    if (key === "wyvern" || key === "boss_dragon" || key === "gargoyle" || key === "salamander" || key === "chimera") {
      const bodyCol = key === "gargoyle" ? "#334155" : key === "chimera" ? "#4c1d95" : "#7f1d1d";
      // Крылья с реальным взмахом
      ctx.fillStyle = bodyCol; ctx.strokeStyle = accent; ctx.lineWidth = 2.2;
      const wy = -26 + flap * 12;
      ctx.beginPath(); ctx.moveTo(-12, -2); ctx.lineTo(-56, wy); ctx.lineTo(-42, 16); ctx.lineTo(-14, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, -2); ctx.lineTo(56, wy); ctx.lineTo(42, 16); ctx.lineTo(14, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Тело и шея
      ctx.beginPath(); ctx.ellipse(0, 8, 20, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Голова дракона
      ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(18, -16); ctx.lineTo(12, 2); ctx.lineTo(-12, 2); ctx.lineTo(-18, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Рога
      ctx.beginPath(); ctx.moveTo(-10, -26); ctx.lineTo(-22, -40); ctx.moveTo(10, -26); ctx.lineTo(22, -40); ctx.stroke();
      eyes(-7, -14, 7, -14, "#fde047", isBoss ? 4.0 : 3.2);
      return;
    }

    if (key === "necro" || key === "boss_mage" || key === "wraith" || key === "grimoire" || key === "chrono_echo") {
      // Парящий маг / дух / гримуар
      ctx.fillStyle = key === "wraith" ? "#0f172a" : "#2e1065";
      ctx.strokeStyle = accent; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -32);
      ctx.quadraticCurveTo(26, -16, 22, 26);
      ctx.lineTo(10, 18); ctx.lineTo(0, 28); ctx.lineTo(-10, 18); ctx.lineTo(-22, 26);
      ctx.quadraticCurveTo(-26, -16, 0, -32);
      ctx.fill(); ctx.stroke();

      // Глубокий капюшон
      ctx.fillStyle = "#05030a";
      ctx.beginPath(); ctx.ellipse(0, -12, 12, 14, 0, 0, Math.PI * 2); ctx.fill();
      eyes(-5, -12, 5, -12, accent, 3.3);

      // Орбитальные руны вокруг мага
      for (let i = 0; i < 3; i++) {
        const a = t * 2.2 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 34, -4 + Math.sin(a) * 14, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }

    if (key === "eye") {
      ctx.fillStyle = "#1e1035"; ctx.strokeStyle = "#e879f9"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-38, 0); ctx.quadraticCurveTo(0, -30, 38, 0); ctx.quadraticCurveTo(0, 30, -38, 0); ctx.fill(); ctx.stroke();
      const lookX = Math.sin(t * 2.1) * 7;
      ctx.fillStyle = "#7c3aed"; ctx.beginPath(); ctx.arc(lookX, 0, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#05020a"; ctx.beginPath(); ctx.ellipse(lookX, 0, 4.5, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(lookX + 4, -4, 2.6, 0, Math.PI * 2); ctx.fill();
      return;
    }

    // Финальный Босс — Архитектор Граней (вращающийся священный многогранник с всевидящим ядром)
    ctx.save();
    ctx.rotate(t * 0.9);
    ctx.strokeStyle = "#e879f9"; ctx.lineWidth = 2.6;
    ctx.strokeRect(-28, -28, 56, 56);
    ctx.rotate(Math.PI / 4 - t * 1.8);
    ctx.strokeStyle = "#67e8f9"; ctx.lineWidth = 2.4;
    ctx.fillStyle = "rgba(24, 10, 52, 0.85)";
    ctx.fillRect(-24, -24, 48, 48);
    ctx.strokeRect(-24, -24, 48, 48);
    ctx.restore();

    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#e879f9"; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(0, 0, 9 + Math.sin(t * 5) * 2, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }

  _drawEffects(ctx, dt) {
    // 1. Следы ударов и ударные волны
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life -= dt * 3.6;
      if (s.life <= 0) { this.slashes.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.globalAlpha = s.life;
      if (s.isRing) {
        const r = s.radius * (1.3 - s.life * 0.8);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 4 * s.life;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.rotate(s.angle);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 6 * s.life;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(0, 0, s.radius, -0.9, 0.9);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Молнии Архимага
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt * 3.2;
      if (b.life <= 0) { this.bolts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = b.life;
      ctx.strokeStyle = "#7dd3fc";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 16;
      ctx.lineWidth = 5 * b.life;
      ctx.beginPath();
      b.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2 * b.life;
      ctx.stroke();
      ctx.restore();
    }

    // 3. Частицы искр и золотых монет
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
        ctx.fillStyle = "#facc15";
        ctx.strokeStyle = "#92400e";
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 4. Всплывающий урон и золото
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt * 1.05;
      if (pop.life <= 0) { this.popups.splice(i, 1); continue; }
      pop.y -= dt * 36;
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life * 2.2);
      ctx.textAlign = "center";
      ctx.font = `700 ${pop.size}px "Cinzel", Georgia, serif`;
      ctx.strokeStyle = "rgba(0,0,0,0.92)";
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

    // 5. Вспышка экрана (молния / удар босса)
    if (this.screenFlash > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.screenFlash;
      ctx.fillStyle = this.screenFlashColor;
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.restore();
      this.screenFlash = Math.max(0, this.screenFlash - dt * 2.6);
    }
  }

  _loop(now) {
    requestAnimationFrame(this._loop);
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    const t = now * 0.001;

    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);
    if (this.knockback > 0) this.knockback *= Math.pow(0.002, dt);
    if (this.lunge > 0) this.lunge = Math.max(0, this.lunge - dt * 2.4);
    if (this.spawnAnim > 0) this.spawnAnim = Math.max(0, this.spawnAnim - dt * 3.8);
    if (this.deathAnim > 0) this.deathAnim = Math.max(0, this.deathAnim - dt * 2.2);

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    this._drawBackground(ctx, t);
    this._drawMonster(ctx, t);
    this._drawEffects(ctx, dt);
    ctx.restore();
  }
}
