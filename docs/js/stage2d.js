// Детерминированный псевдорандом для богатой каменной кладки и штриховки без мерцания
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class MonolithicStage2D {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.w = 360;
    this.h = 460;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    this.mode = "hub"; // "hub" | "battle"
    this.actId = 1;
    this.monster = null;
    this.buildings = { tavern: 0, forge: 0, shrine: 0, guild: 0, tower: 0 };

    // Состояния боевых эффектов
    this.hitFlash = 0;
    this.hitStop = 0;
    this.camZoom = 0;
    this.knockback = 0;
    this.lunge = 0;
    this.deathAnim = 0;
    this.spawnAnim = 0;
    this.screenFlash = 0;
    this.screenFlashColor = "rgba(255,255,255,0.35)";

    this.particles = [];
    this.slashes = [];
    this.popups = [];
    this.battleBgCache = new Map();
    this.hubBgCache = new Map();
    this.monsterCache = new Map();

    // Фоновые искры / пепел / звёзды
    this.embers = [];
    for (let i = 0; i < 24; i++) {
      this.embers.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.0 + Math.random() * 2.0,
        spd: 0.03 + Math.random() * 0.12,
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
      : { width: 360, height: 460 };
    const nw = Math.max(220, Math.round(rect.width));
    const nh = Math.max(240, Math.round(rect.height));
    if (nw !== this.w || nh !== this.h) {
      this.w = nw;
      this.h = nh;
      this.battleBgCache.clear();
      this.hubBgCache.clear();
    }
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  setHubMode(buildings) {
    this.mode = "hub";
    this.buildings = { ...buildings };
  }

  setBattleMode(actId, monster) {
    const changedMon = !this.monster || this.monster.key !== monster.key || this.monster.name !== monster.name || this.mode !== "battle";
    this.mode = "battle";
    this.actId = actId;
    this.monster = monster;
    if (changedMon) {
      this.spawnAnim = 1.0;
      this.deathAnim = 0;
      this.hitFlash = 0;
      this.knockback = 0;
    }
  }

  triggerSlotHit({ text, color = "#ffe37d", heavy = false }) {
    this.hitFlash = 1.0;
    this.knockback = heavy ? 18 : 11;
    this.hitStop = heavy ? 0.045 : 0.025;
    this.camZoom = heavy ? 0.055 : 0.03;

    const cx = this.w * 0.5;
    const cy = this.h * 0.27;

    this.slashes.push({
      x: cx + (Math.random() - 0.5) * 38,
      y: cy + (Math.random() - 0.5) * 26,
      angle: -0.75 + Math.random() * 1.5,
      life: 1.0,
      color,
      radius: heavy ? 62 : 46,
      isRing: heavy
    });

    for (let i = 0; i < (heavy ? 18 : 11); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 170;
      this.particles.push({
        x: cx, y: cy,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 45,
        r: 2 + Math.random() * 2.6,
        color,
        life: 0.40 + Math.random() * 0.30, maxLife: 0.70,
        gravity: 270, coin: false
      });
    }

    if (text) {
      this.popups.push({
        x: cx + (Math.random() - 0.5) * 44,
        y: cy - 16,
        text, color, size: heavy ? 19 : 16, life: 1.0
      });
    }
  }

  triggerEnemyAttack(dmgText) {
    this.lunge = 1.0;
    this.camZoom = 0.08;
    this.screenFlash = 0.85;
    this.screenFlashColor = "rgba(195, 22, 34, 0.45)";
    if (dmgText) {
      this.popups.push({
        x: this.w * 0.5,
        y: this.h * 0.42,
        text: dmgText,
        color: "#fca5a5",
        size: 21,
        life: 1.15
      });
    }
  }

  triggerKill(rewardText) {
    this.deathAnim = 1.0;
    this.camZoom = 0.05;
    const cx = this.w * 0.5;
    const cy = this.h * 0.29;
    for (let i = 0; i < 18; i++) {
      const a = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spd = 80 + Math.random() * 145;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 24, y: cy,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 50,
        r: 4, color: "#facc15",
        life: 0.72 + Math.random() * 0.35, maxLife: 1.05,
        gravity: 330, coin: true
      });
    }
    if (rewardText) {
      this.popups.push({ x: cx, y: cy - 14, text: rewardText, color: "#fde047", size: 17, life: 1.2 });
    }
  }

  triggerBuildSparkle() {
    this.screenFlash = 0.48;
    this.screenFlashColor = "rgba(255, 214, 110, 0.32)";
    const cx = this.w * 0.5;
    const cy = this.h * 0.42;
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 180;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * (this.w * 0.5),
        y: cy + (Math.random() - 0.5) * 60,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 65,
        r: 2.5 + Math.random() * 2.5,
        color: i % 2 ? "#fde047" : "#fb923c",
        life: 0.65 + Math.random() * 0.4, maxLife: 1.05,
        gravity: 160, coin: false
      });
    }
  }

  // =========================================================================
  // 1. ПРЕДРЕНДЕР МОНОЛИТНОЙ ГОТИЧЕСКОЙ АРЕНЫ (ВЫСОКОДЕТАЛИЗИРОВАННАЯ ГРАВЮРА)
  // =========================================================================
  _getBattleBackdrop(actId) {
    if (this.battleBgCache.has(actId)) return this.battleBgCache.get(actId);

    const off = document.createElement("canvas");
    off.width = Math.round(this.w * this.dpr);
    off.height = Math.round(this.h * this.dpr);
    const ctx = off.getContext("2d");
    ctx.scale(this.dpr, this.dpr);

    const w = this.w, h = this.h;
    const horizonY = Math.round(h * 0.44);
    const rng = mulberry32(actId * 9137 + w * 13);

    const palMap = {
      1: {
        skyTop: "#090605", skyMid: "#24160d", skyBot: "#140c07",
        stoneLight: "#3b281c", stoneMid: "#221610", stoneDark: "#120b08",
        floorA: "#241812", floorB: "#1a110d", grout: "#080504",
        accent: "#e5a94c", rimGlow: "rgba(240, 152, 54, 0.30)", ink: "#050303"
      },
      2: {
        skyTop: "#04080e", skyMid: "#102434", skyBot: "#08121b",
        stoneLight: "#243b4c", stoneMid: "#13222e", stoneDark: "#091118",
        floorA: "#162430", floorB: "#0f1a24", grout: "#04080c",
        accent: "#58c4e8", rimGlow: "rgba(68, 194, 240, 0.28)", ink: "#03060a"
      },
      3: {
        skyTop: "#0d0402", skyMid: "#361308", skyBot: "#1a0905",
        stoneLight: "#442218", stoneMid: "#26120c", stoneDark: "#130806",
        floorA: "#26140f", floorB: "#1a0d0a", grout: "#080302",
        accent: "#f57830", rimGlow: "rgba(255, 102, 24, 0.35)", ink: "#070202"
      },
      4: {
        skyTop: "#04020a", skyMid: "#230e3d", skyBot: "#10061e",
        stoneLight: "#372158", stoneMid: "#1c1032", stoneDark: "#0c0618",
        floorA: "#1b1030", floorB: "#120922", grout: "#05020a",
        accent: "#d96af5", rimGlow: "rgba(216, 98, 248, 0.36)", ink: "#030106"
      }
    };
    const p = palMap[actId] || palMap[1];

    // А. Фон стены / глубины зала
    const wallGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    wallGrad.addColorStop(0, p.skyTop);
    wallGrad.addColorStop(0.65, p.skyMid);
    wallGrad.addColorStop(1, p.skyBot);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, horizonY + 4);

    // Б. Детальная каменная кладка с индивидуальными скосами и трещинами
    const rows = 9;
    const rh = horizonY / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      let x = (r % 2) * -22;
      while (x < w) {
        const bw = 32 + Math.floor(rng() * 28);
        const shade = rng();
        ctx.fillStyle = shade > 0.65 ? p.stoneLight : shade > 0.28 ? p.stoneMid : p.stoneDark;
        ctx.globalAlpha = 0.42;
        ctx.fillRect(x + 1, y + 1, bw - 2, rh - 2);
        // Светлый верхний скос камня (chiaroscuro)
        ctx.fillStyle = "rgba(255,235,200,0.06)";
        ctx.fillRect(x + 1, y + 1, bw - 2, 2);
        // Глубокий шов
        ctx.strokeStyle = "rgba(0,0,0,0.58)";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x + 0.5, y + 0.5, bw - 1, rh - 1);
        // Случайные мелкие трещины
        if (rng() < 0.25) {
          ctx.beginPath();
          const cx = x + bw * 0.4;
          ctx.moveTo(cx, y + 2);
          ctx.lineTo(cx + (rng() - 0.5) * 10, y + rh * 0.55);
          ctx.lineTo(cx + (rng() - 0.5) * 14, y + rh - 2);
          ctx.stroke();
        }
        x += bw;
      }
    }
    ctx.globalAlpha = 1;

    // В. Драматичный контровой ореол позади врага
    const halo = ctx.createRadialGradient(w * 0.5, horizonY * 0.68, 12, w * 0.5, horizonY * 0.68, w * 0.48);
    halo.addColorStop(0, p.rimGlow);
    halo.addColorStop(0.55, "rgba(0,0,0,0.08)");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, horizonY);

    // Г. Архитектура акта (многослойные стрельчатые арки, колонны, знамёна, цепи)
    ctx.fillStyle = p.ink;
    // Внешние массивные готические колонны с капителями
    const colW = Math.max(24, w * 0.085);
    [0, w - colW].forEach((cx, side) => {
      ctx.fillStyle = p.ink;
      ctx.fillRect(cx, 0, colW, horizonY + 14);
      // Каменный обрез света по внутреннему ребру колонны
      const edgeX = side === 0 ? cx + colW - 2 : cx + 2;
      ctx.strokeStyle = `${p.accent}55`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(edgeX, 0); ctx.lineTo(edgeX, horizonY + 12); ctx.stroke();
      // Капитель и база колонны
      ctx.fillStyle = p.stoneMid;
      ctx.fillRect(side === 0 ? cx : cx - 6, horizonY - 12, colW + 6, 14);
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(side === 0 ? cx : cx - 6, horizonY - 12, colW + 6, 14);
    });

    // Стрельчатый свод сверху (обрамляет сцену как гравюра Darkest Dungeon)
    ctx.fillStyle = p.ink;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, horizonY * 0.42);
    ctx.quadraticCurveTo(w * 0.78, horizonY * 0.06, w * 0.5, 4);
    ctx.quadraticCurveTo(w * 0.22, horizonY * 0.06, 0, horizonY * 0.42);
    ctx.closePath();
    ctx.fill();

    // Детали каждого акта
    if (actId === 1) {
      // Деревянные стропила, висячие цепи, винные бочки и факельные чаши
      ctx.strokeStyle = "#1c120b"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(colW, 24); ctx.lineTo(w - colW, 24); ctx.stroke();
      // Бочки у стен
      const drawBarrel = (bx, by) => {
        ctx.fillStyle = "#2b190f"; ctx.strokeStyle = p.ink; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(bx, by, 20, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "#7a5b38"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(bx - 18, by - 9); ctx.lineTo(bx + 18, by - 9); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx - 18, by + 9); ctx.lineTo(bx + 18, by + 9); ctx.stroke();
      };
      drawBarrel(colW + 18, horizonY - 22);
      drawBarrel(w - colW - 18, horizonY - 24);
    } else if (actId === 2) {
      // Готические решётки склепа и рваные синие штандарты
      ctx.strokeStyle = "rgba(5, 10, 16, 0.78)"; ctx.lineWidth = 3;
      for (let x = colW + 24; x < w - colW - 16; x += 24) {
        ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, horizonY); ctx.stroke();
      }
      [colW + 22, w - colW - 22].forEach((bx) => {
        ctx.fillStyle = "#10283d"; ctx.strokeStyle = p.ink; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx - 12, 16); ctx.lineTo(bx + 12, 16); ctx.lineTo(bx + 10, 92);
        ctx.lineTo(bx, 76); ctx.lineTo(bx - 10, 96); ctx.closePath();
        ctx.fill(); ctx.stroke();
      });
    } else if (actId === 3) {
      // Раскалённый гномий горн и гигантская шестерня сзади + цепи
      ctx.strokeStyle = "rgba(255, 118, 42, 0.25)"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(w * 0.5, horizonY * 0.65, 58, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + Math.cos(a) * 52, horizonY * 0.65 + Math.sin(a) * 52);
        ctx.lineTo(w * 0.5 + Math.cos(a) * 68, horizonY * 0.65 + Math.sin(a) * 68);
        ctx.stroke();
      }
      ctx.strokeStyle = p.ink; ctx.lineWidth = 3; ctx.setLineDash([7, 4]);
      [colW + 28, w - colW - 28].forEach((cx) => {
        ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, horizonY * 0.78); ctx.stroke();
      });
      ctx.setLineDash([]);
    } else {
      // Акт IV: Проломленная ширма Мастера — тетрадная сетка и рваный золотой картон!
      ctx.strokeStyle = "rgba(186, 134, 255, 0.14)"; ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, horizonY); ctx.stroke(); }
      for (let y = 0; y < horizonY; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      // Рваные края картонной ширмы
      ctx.fillStyle = "#0b0714"; ctx.strokeStyle = "#d4a64a"; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(58, 0); ctx.lineTo(32, horizonY * 0.28); ctx.lineTo(62, horizonY * 0.56);
      ctx.lineTo(30, horizonY * 0.84); ctx.lineTo(48, horizonY); ctx.lineTo(0, horizonY); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w, 0); ctx.lineTo(w - 58, 0); ctx.lineTo(w - 32, horizonY * 0.30); ctx.lineTo(w - 62, horizonY * 0.58);
      ctx.lineTo(w - 28, horizonY * 0.85); ctx.lineTo(w - 48, horizonY); ctx.lineTo(w, horizonY); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Д. ПЕРСПЕКТИВНЫЙ КАМЕННЫЙ ПОЛ (МОНОЛИТНАЯ АРЕНА ПОД 3D-КУБИКИ!)
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    floorGrad.addColorStop(0, p.stoneDark);
    floorGrad.addColorStop(0.25, p.floorA);
    floorGrad.addColorStop(0.85, p.floorB);
    floorGrad.addColorStop(1, p.ink);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Плиты пола в честной линейной перспективе, уходящие прямо к ногам монстра
    const vpX = w * 0.5;
    const vpY = horizonY - h * 0.22;
    const slabRows = 8;
    const rowYs = [];
    for (let i = 0; i <= slabRows; i++) {
      // Нелинейный шаг для настоящей 3D-перспективы
      const frac = Math.pow(i / slabRows, 1.52);
      rowYs.push(horizonY + frac * (h - horizonY));
    }

    for (let r = 0; r < slabRows; r++) {
      const y0 = rowYs[r];
      const y1 = rowYs[r + 1];
      const cols = 6;
      for (let c = -cols / 2; c < cols / 2; c++) {
        const spread0 = 0.28 + (y0 - horizonY) / (h - horizonY) * 0.95;
        const spread1 = 0.28 + (y1 - horizonY) / (h - horizonY) * 0.95;
        const x00 = vpX + (c * (w * 0.28)) * spread0;
        const x10 = vpX + ((c + 1) * (w * 0.28)) * spread0;
        const x01 = vpX + (c * (w * 0.28)) * spread1;
        const x11 = vpX + ((c + 1) * (w * 0.28)) * spread1;

        ctx.beginPath();
        ctx.moveTo(x00, y0); ctx.lineTo(x10, y0); ctx.lineTo(x11, y1); ctx.lineTo(x01, y1);
        ctx.closePath();

        // Разнотон каменных плит
        const v = rng();
        ctx.fillStyle = v > 0.65 ? "rgba(255,235,205,0.045)" : v < 0.3 ? "rgba(0,0,0,0.22)" : "rgba(0,0,0,0.06)";
        ctx.fill();

        ctx.strokeStyle = p.grout;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Тонкий световой блик на передней кромке плиты
        ctx.strokeStyle = "rgba(255, 232, 195, 0.065)";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x00 + 2, y0 + 1); ctx.lineTo(x10 - 2, y0 + 1); ctx.stroke();
      }
    }

    // Линия стыка стены и пола с мягкой контактной тенью
    const seamGrad = ctx.createLinearGradient(0, horizonY - 8, 0, horizonY + 18);
    seamGrad.addColorStop(0, "rgba(0,0,0,0)");
    seamGrad.addColorStop(0.45, "rgba(0,0,0,0.75)");
    seamGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = seamGrad;
    ctx.fillRect(0, horizonY - 8, w, 26);

    // Е. Гравюрная тушевая штриховка по углам + готическая виньетка
    ctx.strokeStyle = "rgba(0, 0, 0, 0.32)";
    ctx.lineWidth = 1;
    for (let i = -40; i < w + 40; i += 9) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 26, 38); ctx.stroke();
    }

    const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.68)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    this.battleBgCache.set(actId, off);
    return off;
  }

  // =========================================================================
  // 2. ПРЕДРЕНДЕР ЭВОЛЮЦИОНИРУЮЩЕЙ ЗАСТАВЫ «ПОСЛЕДНЯЯ ГРАНЬ» (HUB MODE)
  // =========================================================================
  _getHubBackdrop(b) {
    const key = `${b.tavern}_${b.forge}_${b.shrine}_${b.guild}_${b.tower}`;
    if (this.hubBgCache.has(key)) return this.hubBgCache.get(key);

    const off = document.createElement("canvas");
    off.width = Math.round(this.w * this.dpr);
    off.height = Math.round(this.h * this.dpr);
    const ctx = off.getContext("2d");
    ctx.scale(this.dpr, this.dpr);

    const w = this.w, h = this.h;
    const groundY = Math.round(h * 0.74);
    const rng = mulberry32(4242);

    // Ночное сумеречное небо с лунным градиентом
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, "#070712");
    sky.addColorStop(0.45, "#151428");
    sky.addColorStop(0.82, "#2c1e26");
    sky.addColorStop(1, "#3b2318");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Звёзды
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = rng() > 0.8 ? "rgba(255,235,190,0.85)" : "rgba(210,225,255,0.45)";
      ctx.beginPath();
      ctx.arc(rng() * w, rng() * groundY * 0.65, 0.7 + rng() * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Огромная бледная луна в стиле Darkest Dungeon
    const mx = w * 0.78, my = h * 0.16;
    const moonHalo = ctx.createRadialGradient(mx, my, 12, mx, my, 85);
    moonHalo.addColorStop(0, "rgba(255, 240, 200, 0.32)");
    moonHalo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = moonHalo;
    ctx.beginPath(); ctx.arc(mx, my, 85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f7ead0";
    ctx.beginPath(); ctx.arc(mx, my, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#161529";
    ctx.beginPath(); ctx.arc(mx + 8, my - 5, 21, 0, Math.PI * 2); ctx.fill();

    // Дальние зубчатые горы и вход в подземелье
    ctx.fillStyle = "#0e0c18";
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(w * 0.14, groundY - 82); ctx.lineTo(w * 0.30, groundY - 46);
    ctx.lineTo(w * 0.50, groundY - 96); ctx.lineTo(w * 0.68, groundY - 54);
    ctx.lineTo(w * 0.86, groundY - 88); ctx.lineTo(w, groundY - 42);
    ctx.lineTo(w, groundY); ctx.closePath();
    ctx.fill();

    // Холм и мощёная дорога заставы
    ctx.fillStyle = "#0c090d";
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.strokeStyle = "rgba(224, 178, 92, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(w, groundY); ctx.stroke();

    // Хелпер для тёплых светящихся окон
    const litWindow = (x, y, ww, wh, col = "#ffbe4f") => {
      const g = ctx.createRadialGradient(x + ww / 2, y + wh / 2, 1, x + ww / 2, y + wh / 2, ww * 2.8);
      g.addColorStop(0, `${col}77`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x + ww / 2, y + wh / 2, ww * 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.fillRect(x, y, ww, wh);
      ctx.strokeStyle = "#1a0e05"; ctx.lineWidth = 1.2;
      ctx.strokeRect(x, y, ww, wh);
    };

    const ink = "#09070b";

    // --- 1. СТОРОЖЕВАЯ БАШНЯ (справа на заднем плане, растёт по уровням 0..3) ---
    const tx = w * 0.80;
    const tLvl = b.tower || 0;
    const tH = tLvl === 0 ? 32 : tLvl === 1 ? 82 : tLvl === 2 ? 124 : 158;
    ctx.fillStyle = "#181424"; ctx.strokeStyle = tLvl >= 3 ? "#c084fc" : "#4a3e54"; ctx.lineWidth = 1.8;
    ctx.fillRect(tx - 16, groundY - tH, 32, tH);
    ctx.strokeRect(tx - 16, groundY - tH, 32, tH);
    if (tLvl >= 2) {
      // Острый готический шпиль
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.moveTo(tx - 22, groundY - tH); ctx.lineTo(tx, groundY - tH - 36); ctx.lineTo(tx + 22, groundY - tH); ctx.closePath();
      ctx.fill(); ctx.stroke();
      litWindow(tx - 4, groundY - tH + 18, 8, 16, "#c084fc");
    }
    if (tLvl >= 3) {
      // Маяк За Гранью в небе
      const bx = tx, by = groundY - tH - 42;
      const bg = ctx.createRadialGradient(bx, by, 2, bx, by, 54);
      bg.addColorStop(0, "rgba(224, 130, 255, 0.9)");
      bg.addColorStop(0.4, "rgba(120, 210, 255, 0.35)");
      bg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, 54, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
    }

    // --- 2. КУЗНИЦА (слева, ур. 0..4) ---
    const fx = w * 0.17;
    const fLvl = b.forge || 0;
    ctx.fillStyle = "#1a1314"; ctx.strokeStyle = fLvl > 0 ? "#fb923c" : "#3a3030"; ctx.lineWidth = 1.8;
    const fH = fLvl === 0 ? 36 : 54 + fLvl * 6;
    ctx.fillRect(fx - 26, groundY - fH, 52, fH);
    ctx.strokeRect(fx - 26, groundY - fH, 52, fH);
    // Труба кузницы
    if (fLvl >= 1) {
      ctx.fillStyle = ink;
      ctx.fillRect(fx - 20, groundY - fH - 22 - fLvl * 6, 12, 24 + fLvl * 6);
      // Пылающий проём горна
      litWindow(fx - 10, groundY - 24, 20, 22, fLvl >= 3 ? "#ff5a18" : "#fb923c");
    }

    // --- 3. ТАВЕРНА «ПОСЛЕДНЯЯ ГРАНЬ» (в центре-слева, главное здание, ур. 0..4) ---
    const vx = w * 0.44;
    const vLvl = b.tavern || 0;
    const vW = 78 + vLvl * 5;
    const vH = 56 + vLvl * 8;
    ctx.fillStyle = "#221712"; ctx.strokeStyle = vLvl >= 2 ? "#e2b258" : "#5c4430"; ctx.lineWidth = 2;
    ctx.fillRect(vx - vW / 2, groundY - vH, vW, vH);
    ctx.strokeRect(vx - vW / 2, groundY - vH, vW, vH);
    // Крыша (дырявая на ур. 0, высокая островерхая с ур. 1+)
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(vx - vW / 2 - 10, groundY - vH);
    if (vLvl === 0) {
      ctx.lineTo(vx - 12, groundY - vH - 22);
      ctx.lineTo(vx + 6, groundY - vH - 10);
      ctx.lineTo(vx + 18, groundY - vH - 18);
    } else {
      ctx.lineTo(vx, groundY - vH - 34 - vLvl * 4);
    }
    ctx.lineTo(vx + vW / 2 + 10, groundY - vH);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // Тёплые окна и дверь
    ctx.fillStyle = "#3a2212";
    ctx.fillRect(vx - 9, groundY - 28, 18, 28);
    if (vLvl >= 1) {
      litWindow(vx - vW * 0.34, groundY - vH + 18, 12, 14, "#ffbe4f");
      litWindow(vx + vW * 0.20, groundY - vH + 18, 12, 14, "#ffbe4f");
    }
    if (vLvl >= 2) {
      litWindow(vx - 6, groundY - vH - 14, 12, 12, "#fde047");
    }
    if (vLvl >= 3) {
      // Золотая вывеска таверны
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(vx + vW / 2, groundY - vH + 14); ctx.lineTo(vx + vW / 2 + 16, groundY - vH + 14); ctx.stroke();
      ctx.fillStyle = "#f59e0b"; ctx.fillRect(vx + vW / 2 + 6, groundY - vH + 16, 10, 10);
    }

    // --- 4. ГИЛЬДИЯ (между таверной и башней, ур. 0..3) ---
    const gx = w * 0.64;
    const gLvl = b.guild || 0;
    if (gLvl >= 1) {
      ctx.fillStyle = "#241920"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 1.6;
      const gH = 38 + gLvl * 9;
      ctx.fillRect(gx - 18, groundY - gH, 36, gH);
      ctx.strokeRect(gx - 18, groundY - gH, 36, gH);
      // Флаги Гильдии
      ctx.fillStyle = "#991b1b";
      ctx.beginPath();
      ctx.moveTo(gx - 12, groundY - gH); ctx.lineTo(gx - 12, groundY - gH - 22);
      ctx.lineTo(gx + 6, groundY - gH - 15); ctx.lineTo(gx - 12, groundY - gH - 8);
      ctx.fill();
      if (gLvl >= 2) litWindow(gx - 5, groundY - 22, 10, 12, "#fde047");
    } else {
      // Пустой деревянный столб с оборванным флажком
      ctx.strokeStyle = "#5c4838"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(gx, groundY); ctx.lineTo(gx, groundY - 34); ctx.stroke();
    }

    // --- 5. СВЯТИЛИЩЕ ФОКУСА (передний край слева-центр, ур. 0..4) ---
    const sx = w * 0.29;
    const sLvl = b.shrine || 0;
    ctx.fillStyle = "#16202e"; ctx.strokeStyle = sLvl > 0 ? "#38bdf8" : "#44505e"; ctx.lineWidth = 1.8;
    ctx.fillRect(sx - 12, groundY - 10, 24, 10);
    if (sLvl >= 1) {
      const obH = 32 + sLvl * 9;
      ctx.beginPath();
      ctx.moveTo(sx - 8, groundY - 10); ctx.lineTo(sx - 5, groundY - obH);
      ctx.lineTo(sx, groundY - obH - 10); ctx.lineTo(sx + 5, groundY - obH);
      ctx.lineTo(sx + 8, groundY - 10); ctx.closePath();
      ctx.fill(); ctx.stroke();
      const sg = ctx.createRadialGradient(sx, groundY - obH, 2, sx, groundY - obH, 28 + sLvl * 8);
      sg.addColorStop(0, "rgba(88, 214, 255, 0.72)");
      sg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, groundY - obH, 28 + sLvl * 8, 0, Math.PI * 2); ctx.fill();
    }

    // Костёр в центре площади
    const fx2 = w * 0.50, fy2 = groundY + 14;
    const fg = ctx.createRadialGradient(fx2, fy2, 2, fx2, fy2, 62);
    fg.addColorStop(0, "rgba(255, 178, 62, 0.58)");
    fg.addColorStop(0.5, "rgba(234, 88, 12, 0.16)");
    fg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fx2, fy2, 62, 0, Math.PI * 2); ctx.fill();

    // Виньетка
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.68)");
    ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);

    if (this.hubBgCache.size > 6) this.hubBgCache.clear();
    this.hubBgCache.set(key, off);
    return off;
  }

  // =========================================================================
  // 3. ВЫСОКОДЕТАЛИЗИРОВАННЫЕ ГОТИЧЕСКИЕ МОНСТРЫ (DARKEST DUNGEON INK ART)
  // =========================================================================
  _drawGlowEye(ctx, x, y, col, r = 3.2) {
    const g = ctx.createRadialGradient(x, y, 0.4, x, y, r * 3.6);
    g.addColorStop(0, col);
    g.addColorStop(0.35, col);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(x, y, r * 0.52, 0, Math.PI * 2); ctx.fill();
  }

  _drawCrossHatch(ctx, x1, y1, x2, y2, count = 5) {
    ctx.strokeStyle = "rgba(0, 0, 0, 0.72)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < count; i++) {
      const f = i / Math.max(1, count - 1);
      const sx = x1 + (x2 - x1) * f;
      const sy = y1 + (y2 - y1) * f;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 6, sy + 10); ctx.stroke();
    }
  }

  _drawMonster(ctx, t) {
    const m = this.monster;
    if (!m) return;

    const horizonY = this.h * 0.44;
    const cx = this.w * 0.5 + (Math.random() - 0.5) * (this.hitFlash * 9);
    const baseY = horizonY + 14;
    const breath = Math.sin(t * 3.0);
    const bob = breath * 3.0;

    // Контактная тень на каменных плитах
    const shS = (m.isBoss ? 1.45 : m.isElite ? 1.2 : 1.0) * (1 - this.deathAnim * 0.75);
    ctx.fillStyle = "rgba(0, 0, 0, 0.76)";
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 4, 46 * shS, 11 * shS, 0, 0, Math.PI * 2);
    ctx.fill();

    // Грозная аура босса / элиты
    if ((m.isBoss || m.isElite) && this.deathAnim <= 0.1) {
      const aura = ctx.createRadialGradient(cx, baseY - 46, 10, cx, baseY - 46, 86 + breath * 6);
      aura.addColorStop(0, `${m.color}48`);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(cx, baseY - 46, 90, 0, Math.PI * 2); ctx.fill();
    }

    ctx.save();
    const spawnS = 1 - this.spawnAnim * 0.35;
    const lungeS = 1 + Math.sin(this.lunge * Math.PI) * 0.36;
    const deathS = 1 - this.deathAnim * 0.45;
    const scale = (m.isBoss ? 1.24 : m.isElite ? 1.12 : 1.04) * spawnS * lungeS * deathS;

    ctx.translate(cx, baseY - 46 + bob - this.knockback * 0.55 + Math.sin(this.lunge * Math.PI) * 24);
    ctx.scale(scale * (1 + breath * 0.025), scale * (1 - breath * 0.025));
    ctx.globalAlpha = Math.max(0, 1 - this.deathAnim);

    this._drawGothicRig(ctx, m.key, m.color, t, !!m.isBoss);

    if (this.hitFlash > 0.12) {
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = `rgba(255, 224, 180, ${this.hitFlash * 0.42})`;
      ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  _drawGothicRig(ctx, key, accent, t, isBoss) {
    const sway = Math.sin(t * 2.6);
    const flap = Math.sin(t * 7.0);
    const ink = "#08060a";
    ctx.lineJoin = "miter";
    ctx.lineCap = "round";

    if (key === "rat" || key === "boss_rat") {
      // Длинный хвост и вздыбленная шкура в чёрной туши
      ctx.strokeStyle = "#6e3e38"; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(22, 18); ctx.quadraticCurveTo(50, 8 + sway * 10, 42, -22 + sway * 6); ctx.stroke();
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-34, 24); ctx.lineTo(-30, -6); ctx.lineTo(-20, -20); ctx.lineTo(-10, -10);
      ctx.lineTo(0, -22); ctx.lineTo(10, -10); ctx.lineTo(24, -20); ctx.lineTo(34, 6); ctx.lineTo(28, 26);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Светотень на морде и штриховка
      ctx.fillStyle = key === "boss_rat" ? "#452010" : "#34241c";
      ctx.beginPath(); ctx.ellipse(-2, 4, 20, 14, -0.08, 0, Math.PI * 2); ctx.fill();
      this._drawCrossHatch(ctx, -12, 5, 14, 9, 5);
      // Когтистые лапы
      ctx.strokeStyle = "#d6c8b4"; ctx.lineWidth = 2;
      [-18, -14, 14, 18].forEach((lx) => { ctx.beginPath(); ctx.moveTo(lx, 20); ctx.lineTo(lx + (lx < 0 ? -4 : 4), 29); ctx.stroke(); });
      this._drawGlowEye(ctx, -9, -2, "#ff2a2a", isBoss ? 4.0 : 3.0);
      this._drawGlowEye(ctx, 9, -2, "#ff2a2a", isBoss ? 4.0 : 3.0);
      ctx.fillStyle = "#f5ebd6";
      ctx.beginPath(); ctx.moveTo(-6, 11); ctx.lineTo(-3, 21); ctx.lineTo(0, 11); ctx.fill();
      ctx.beginPath(); ctx.moveTo(2, 11); ctx.lineTo(5, 21); ctx.lineTo(8, 11); ctx.fill();
      if (isBoss) {
        ctx.fillStyle = "#c78818"; ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-16, -18); ctx.lineTo(-14, -36); ctx.lineTo(-5, -24); ctx.lineTo(0, -40);
        ctx.lineTo(5, -24); ctx.lineTo(14, -36); ctx.lineTo(16, -18); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      return;
    }

    if (key === "slime") {
      const sq = Math.sin(t * 4.2) * 4;
      ctx.fillStyle = "#081c10"; ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-34 - sq, 26); ctx.quadraticCurveTo(-36, -18 + sq, -6, -24 + sq);
      ctx.quadraticCurveTo(30, -24 + sq, 34 + sq, 26); ctx.quadraticCurveTo(0, 34, -34 - sq, 26);
      ctx.fill(); ctx.stroke();
      // Внутри плавает череп и старый кинжал
      ctx.fillStyle = "rgba(187, 247, 208, 0.28)";
      ctx.beginPath(); ctx.arc(4, 2 + sway * 3, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#05140a";
      ctx.beginPath(); ctx.arc(0, 1 + sway * 3, 2.6, 0, Math.PI * 2); ctx.arc(8, 1 + sway * 3, 2.6, 0, Math.PI * 2); ctx.fill();
      this._drawGlowEye(ctx, -13, 4, "#86efac", 3.2);
      this._drawGlowEye(ctx, 15, 2, "#86efac", 2.8);
      return;
    }

    if (key === "goblin") {
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-22, 2); ctx.lineTo(22, 2); ctx.lineTo(30, 32); ctx.lineTo(12, 25);
      ctx.lineTo(0, 34); ctx.lineTo(-12, 25); ctx.lineTo(-30, 32); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#293f0b";
      ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(-44, -18 + sway * 4); ctx.lineTo(-16, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, -8); ctx.lineTo(44, -18 - sway * 4); ctx.lineTo(16, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(19, -8); ctx.lineTo(13, 12); ctx.lineTo(-13, 12); ctx.lineTo(-19, -8); ctx.closePath();
      ctx.fill(); ctx.stroke();
      this._drawCrossHatch(ctx, -10, 0, 10, 4, 4);
      this._drawGlowEye(ctx, -7, -6, "#fde047", 3.2);
      this._drawGlowEye(ctx, 7, -6, "#fde047", 3.2);
      ctx.save(); ctx.translate(27, 8); ctx.rotate(-0.35 + sway * 0.25);
      ctx.fillStyle = "#dbe4ee"; ctx.strokeStyle = ink; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(9, -2); ctx.lineTo(-3, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      return;
    }

    if (key === "mimic") {
      const chomp = Math.abs(Math.sin(t * 4.0)) * 13;
      ctx.fillStyle = ink; ctx.strokeStyle = "#d97706"; ctx.lineWidth = 2.6;
      ctx.fillRect(-30, 4, 60, 28); ctx.strokeRect(-30, 4, 60, 28);
      ctx.fillStyle = "#4a1c04"; ctx.fillRect(-26, 8, 52, 20);
      this._drawCrossHatch(ctx, -20, 10, 20, 10, 5);
      ctx.save(); ctx.translate(0, 4 - chomp);
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.moveTo(-32, 0); ctx.lineTo(-24, -24); ctx.lineTo(24, -24); ctx.lineTo(32, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      this._drawGlowEye(ctx, -11, -12, "#ff2e2e", 3.4);
      this._drawGlowEye(ctx, 11, -12, "#ff2e2e", 3.4);
      ctx.restore();
      ctx.fillStyle = "#fef3c7";
      for (let x = -24; x <= 18; x += 9) {
        ctx.beginPath(); ctx.moveTo(x, 4 - chomp); ctx.lineTo(x + 4, 13 - chomp); ctx.lineTo(x + 8, 4 - chomp); ctx.fill();
      }
      ctx.strokeStyle = "#e11d48"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 9); ctx.quadraticCurveTo(14, 24 + sway * 4, 24, 13); ctx.stroke();
      return;
    }

    if (key === "spider") {
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? ink : accent;
        ctx.lineWidth = pass === 0 ? 5.5 : 1.7;
        for (let i = 0; i < 4; i++) {
          const yOff = -8 + i * 7;
          const wgl = Math.sin(t * 6.5 + i * 1.4) * 5;
          ctx.beginPath(); ctx.moveTo(-10, yOff); ctx.lineTo(-36, yOff - 14 + wgl); ctx.lineTo(-48, yOff + 18); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(10, yOff); ctx.lineTo(36, yOff - 14 - wgl); ctx.lineTo(48, yOff + 18); ctx.stroke();
        }
      }
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(0, -14, 18, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 8, 15, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      this._drawGlowEye(ctx, -6, 9, "#f43f5e", 2.8);
      this._drawGlowEye(ctx, 6, 9, "#f43f5e", 2.8);
      this._drawGlowEye(ctx, 0, 13, "#f43f5e", 2.1);
      return;
    }

    if (key === "skeleton" || key === "ghoul" || key === "boss_knight" || key === "armor") {
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-26, -8); ctx.lineTo(26, -8); ctx.lineTo(36 + sway * 4, 36);
      ctx.lineTo(14, 27); ctx.lineTo(0, 36); ctx.lineTo(-14, 27); ctx.lineTo(-36 + sway * 4, 36);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.fillStyle = "#181e28";
      ctx.beginPath();
      ctx.moveTo(-25, -8); ctx.lineTo(25, -8); ctx.lineTo(17, 24); ctx.lineTo(-17, 24); ctx.closePath();
      ctx.fill(); ctx.stroke();
      this._drawCrossHatch(ctx, -14, -2, 14, 2, 5);

      ctx.fillStyle = key === "skeleton" ? "#d6dce5" : ink;
      ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(15, -22); ctx.lineTo(12, -6); ctx.lineTo(-12, -6); ctx.lineTo(-15, -22); ctx.closePath();
      ctx.fill(); ctx.stroke();
      if (isBoss) {
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.moveTo(-12, -24); ctx.lineTo(-32, -46); ctx.lineTo(-6, -32); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(12, -24); ctx.lineTo(32, -46); ctx.lineTo(6, -32); ctx.fill(); ctx.stroke();
      }
      this._drawGlowEye(ctx, -5, -18, key === "armor" ? "#f59e0b" : "#38bdf8", 3.2);
      this._drawGlowEye(ctx, 5, -18, key === "armor" ? "#f59e0b" : "#38bdf8", 3.2);

      // Двуручник + башенный щит
      ctx.save(); ctx.translate(29, 4); ctx.rotate(-0.18 + sway * 0.16);
      ctx.fillStyle = "#e2e8f0"; ctx.strokeStyle = ink; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(6, -36); ctx.lineTo(4, 4); ctx.lineTo(-4, 4); ctx.lineTo(-6, -36); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = accent; ctx.fillRect(-11, 2, 22, 4);
      ctx.restore();

      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-34, -8); ctx.lineTo(-14, -8); ctx.lineTo(-14, 15); ctx.lineTo(-24, 30); ctx.lineTo(-34, 15); ctx.closePath();
      ctx.fill(); ctx.stroke();
      return;
    }

    if (key === "orc" || key === "golem") {
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(-46, -8 + sway * 2); ctx.lineTo(-25, -28); ctx.lineTo(-12, 8); ctx.lineTo(-40, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(46, -8 - sway * 2); ctx.lineTo(25, -28); ctx.lineTo(12, 8); ctx.lineTo(40, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = key === "orc" ? "#21330c" : "#1c1716";
      ctx.beginPath(); ctx.moveTo(-27, -20); ctx.lineTo(27, -20); ctx.lineTo(19, 34); ctx.lineTo(-19, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
      this._drawCrossHatch(ctx, -16, -10, 16, -6, 5);
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.moveTo(-15, -38); ctx.lineTo(15, -38); ctx.lineTo(17, -16); ctx.lineTo(-17, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
      this._drawGlowEye(ctx, -6, -27, "#ff5210", 3.6);
      this._drawGlowEye(ctx, 6, -27, "#ff5210", 3.6);
      this._drawGlowEye(ctx, 0, 6, accent, 6.0 + Math.sin(t * 5) * 1.2);
      return;
    }

    if (key === "wyvern" || key === "boss_dragon") {
      const wy = -36 + flap * 14;
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-70, wy); ctx.lineTo(-54, 16); ctx.lineTo(-36, 8); ctx.lineTo(-26, 22); ctx.lineTo(-12, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(70, wy); ctx.lineTo(54, 16); ctx.lineTo(36, 8); ctx.lineTo(26, 22); ctx.lineTo(12, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#3d080b";
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(24, 6); ctx.lineTo(15, 32); ctx.lineTo(-15, 32); ctx.lineTo(-24, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      this._drawCrossHatch(ctx, -14, 4, 14, 8, 5);
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(22, -16); ctx.lineTo(13, 3); ctx.lineTo(-13, 3); ctx.lineTo(-22, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-10, -30); ctx.lineTo(-28, -50); ctx.moveTo(10, -30); ctx.lineTo(28, -50); ctx.stroke();
      this._drawGlowEye(ctx, -8, -16, "#fde047", isBoss ? 4.2 : 3.2);
      this._drawGlowEye(ctx, 8, -16, "#fde047", isBoss ? 4.2 : 3.2);
      return;
    }

    if (key === "necro" || key === "wraith" || key === "boss_mage") {
      ctx.fillStyle = ink; ctx.strokeStyle = accent; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -38); ctx.lineTo(24, -16); ctx.lineTo(30, 32);
      ctx.lineTo(13, 21); ctx.lineTo(0, 34); ctx.lineTo(-13, 21); ctx.lineTo(-30, 32); ctx.lineTo(-24, -16);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      this._drawCrossHatch(ctx, -14, 0, 14, 2, 5);
      ctx.fillStyle = "#030206";
      ctx.beginPath(); ctx.ellipse(0, -14, 12, 15, 0, 0, Math.PI * 2); ctx.fill();
      this._drawGlowEye(ctx, -5, -14, accent, 3.2);
      this._drawGlowEye(ctx, 5, -14, accent, 3.2);
      for (let i = 0; i < 3; i++) {
        const a = t * 2.1 + (i * Math.PI * 2) / 3;
        this._drawGlowEye(ctx, Math.cos(a) * 40, -4 + Math.sin(a) * 14, accent, 2.4);
      }
      return;
    }

    if (key === "eye") {
      ctx.fillStyle = ink; ctx.strokeStyle = "#e879f9"; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(-44, 0); ctx.quadraticCurveTo(0, -34, 44, 0); ctx.quadraticCurveTo(0, 34, -44, 0); ctx.fill(); ctx.stroke();
      const lookX = Math.sin(t * 2.1) * 8;
      ctx.fillStyle = "#6d28d9"; ctx.beginPath(); ctx.arc(lookX, 0, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#030106"; ctx.beginPath(); ctx.ellipse(lookX, 0, 4.5, 12, 0, 0, Math.PI * 2); ctx.fill();
      this._drawGlowEye(ctx, lookX + 4, -4, "#ffffff", 2.2);
      return;
    }

    // Финальный Босс — Рука Мастера (священная многогранная печать + парящие персты тени)
    ctx.save();
    ctx.rotate(t * 0.72);
    ctx.strokeStyle = "#e879f9"; ctx.lineWidth = 2.8;
    ctx.strokeRect(-32, -32, 64, 64);
    ctx.rotate(Math.PI / 4 - t * 1.44);
    ctx.strokeStyle = "#67e8f9"; ctx.lineWidth = 2.6;
    ctx.fillStyle = ink;
    ctx.fillRect(-26, -26, 52, 52);
    ctx.strokeRect(-26, -26, 52, 52);
    ctx.restore();
    this._drawGlowEye(ctx, 0, 0, "#f0abfc", 7.0 + Math.sin(t * 5) * 1.6);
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
        ctx.strokeStyle = s.color; ctx.lineWidth = 4.5 * s.life;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.rotate(s.angle);
        ctx.strokeStyle = s.color; ctx.lineWidth = 6.5 * s.life; ctx.lineCap = "round";
        ctx.beginPath(); ctx.arc(0, 0, s.radius, -0.95, 0.95); ctx.stroke();
      }
      ctx.restore();
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / (p.maxLife * 0.5));
      if (p.coin) {
        ctx.fillStyle = "#facc15"; ctx.strokeStyle = "#78350f"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt * 1.05;
      if (pop.life <= 0) { this.popups.splice(i, 1); continue; }
      pop.y -= dt * 34;
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life * 2.2);
      ctx.textAlign = "center";
      ctx.font = `700 ${pop.size}px "Cinzel", Georgia, serif`;
      ctx.strokeStyle = "#000000"; ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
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

    const hasFx =
      this.hitFlash > 0.01 || this.lunge > 0.01 || this.deathAnim > 0.01 ||
      this.spawnAnim > 0.01 || this.camZoom > 0.002 || this.screenFlash > 0.01 ||
      this.particles.length > 0 || this.slashes.length > 0 || this.popups.length > 0;

    // 24–30 FPS в спокойном режиме, 60 FPS при вспышках удара -> нулевой перегрев телефона!
    const minInterval = hasFx ? 16 : 36;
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
      ctx.translate(this.w * 0.5, this.h * 0.32);
      ctx.scale(z, z);
      ctx.translate(-this.w * 0.5, -this.h * 0.32);
    }

    if (this.mode === "hub") {
      const hubBg = this._getHubBackdrop(this.buildings);
      ctx.drawImage(hubBg, 0, 0, this.w, this.h);

      // Живой мерцающий огонь костра на площади Заставы
      const fx = this.w * 0.50, fy = this.h * 0.74 + 10;
      const flk = 0.85 + Math.sin(t * 9) * 0.12;
      ctx.fillStyle = "#ff9424";
      ctx.beginPath(); ctx.moveTo(fx - 7, fy + 6); ctx.quadraticCurveTo(fx, fy - 12 * flk, fx + 7, fy + 6); ctx.fill();
      ctx.fillStyle = "#ffe680";
      ctx.beginPath(); ctx.moveTo(fx - 3.5, fy + 5); ctx.quadraticCurveTo(fx, fy - 6 * flk, fx + 3.5, fy + 5); ctx.fill();
    } else {
      const battleBg = this._getBattleBackdrop(this.actId);
      ctx.drawImage(battleBg, 0, 0, this.w, this.h);

      // Живые факелы на колоннах арены (радиальные градиенты, без shadowBlur!)
      const flk = 0.9 + Math.sin(t * 8.5) * 0.08 + Math.sin(t * 17) * 0.04;
      const ty = this.h * 0.22;
      const col = this.actId === 2 ? "80,210,255" : this.actId === 4 ? "218,120,255" : "255,156,56";
      [this.w * 0.11, this.w * 0.89].forEach((tx, idx) => {
        const rad = 52 * flk;
        const g = ctx.createRadialGradient(tx, ty, 2, tx, ty, rad);
        g.addColorStop(0, `rgba(${col}, 0.55)`);
        g.addColorStop(0.45, `rgba(${col}, 0.16)`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(tx, ty, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff4cc";
        ctx.beginPath(); ctx.arc(tx, ty, 3.2 + Math.sin(t * 11 + idx) * 0.8, 0, Math.PI * 2); ctx.fill();
      });

      this._drawMonster(ctx, t);
    }

    // Дрейфующие угольки / пыль
    const pCol = this.mode === "hub" ? "255,195,95" : this.actId === 2 ? "104,218,255" : this.actId === 4 ? "216,144,255" : "255,176,88";
    for (let i = 0; i < this.embers.length; i++) {
      const e = this.embers[i];
      e.y -= e.spd * 0.008;
      if (e.y < -0.05) { e.y = 1.05; e.x = Math.random(); }
      const ex = e.x * this.w + Math.sin(t * 1.4 + e.phase) * 10;
      const ey = e.y * this.h;
      ctx.fillStyle = `rgba(${pCol}, ${0.22 + 0.24 * Math.sin(t * 3 + e.phase)})`;
      ctx.beginPath(); ctx.arc(ex, ey, e.r, 0, Math.PI * 2); ctx.fill();
    }

    this._drawEffects(ctx, dt);
    ctx.restore();
  }
}
