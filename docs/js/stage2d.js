import { getMonsterSpriteLayers } from "./monsterArt.js?v=13";
import { renderIsoHubCanvas, drawIsoHubLive, createIsoProjector } from "./hubIso.js?v=13";
import { hasModularRig, getActiveRig, ensureMonsterRig, clearActiveRig } from "./art/rigLoader.js?v=19";
import { getActiveTavernScene, ensureTavernScene, clearTavernScene } from "./art/hub/tavernLoader.js?v=20";
import { getActiveForgeScene, ensureForgeScene, clearForgeScene } from "./art/hub/forgeLoader.js?v=21";
import { getActiveGuildScene, ensureGuildScene, clearGuildScene } from "./art/hub/guildLoader.js?v=22";
import { getActiveTowerScene, ensureTowerScene, clearTowerScene } from "./art/hub/watchtowerLoader.js?v=23";
import { getActiveShrineScene, ensureShrineScene, clearShrineScene } from "./art/hub/shrineLoader.js?v=24";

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
    this.tavernView = "interior";
    this.tavernLvl = 0;
    this.tavernHeroState = {};
    this.forgeLvl = 0;
    this.guildLvl = 0;
    this.towerLvl = 0;
    this.shrineLvl = 0;
    this.bossPhase2 = false;
    this.buildings = { tavern: 0, forge: 0, shrine: 0, guild: 0, tower: 0 };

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

    this.embers = [];
    for (let i = 0; i < 22; i++) {
      this.embers.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.0 + Math.random() * 1.9,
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
    const nh = Math.max(200, Math.round(rect.height));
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
    clearActiveRig();
    clearTavernScene();
    clearForgeScene();
    clearGuildScene();
    clearTowerScene();
    clearShrineScene();
    clearTowerScene();
    this.buildings = { ...buildings };
  }

  setTavernMode(view, tavernLvl, heroState = {}) {
    this.mode = "tavern";
    clearActiveRig();
    clearForgeScene();
    clearGuildScene();
    clearTowerScene();
    clearShrineScene();
    this.tavernView = view === "exterior" ? "exterior" : "interior";
    this.tavernLvl = Math.max(0, Math.min(4, Number(tavernLvl) || 0));
    this.tavernHeroState = heroState || {};
    ensureTavernScene(this.tavernView, () => {
      this.lastFrameDraw = 0;
    });
  }

  setForgeMode(forgeLvl) {
    this.mode = "forge";
    clearActiveRig();
    clearTavernScene();
    clearGuildScene();
    clearTowerScene();
    clearShrineScene();
    this.forgeLvl = Math.max(0, Math.min(4, Number(forgeLvl) || 0));
    ensureForgeScene(() => {
      this.lastFrameDraw = 0;
    });
  }

  setGuildMode(guildLvl) {
    this.mode = "guild";
    clearActiveRig();
    clearTavernScene();
    clearForgeScene();
    clearTowerScene();
    clearShrineScene();
    this.guildLvl = Math.max(0, Math.min(4, Number(guildLvl) || 0));
    ensureGuildScene(() => {
      this.lastFrameDraw = 0;
    });
  }

  setTowerMode(towerLvl) {
    this.mode = "tower";
    clearActiveRig();
    clearTavernScene();
    clearForgeScene();
    clearGuildScene();
    clearShrineScene();
    this.towerLvl = Math.max(0, Math.min(4, Number(towerLvl) || 0));
    ensureTowerScene(() => {
      this.lastFrameDraw = 0;
    });
  }

  setShrineMode(shrineLvl) {
    this.mode = "shrine";
    clearActiveRig();
    clearTavernScene();
    clearForgeScene();
    clearGuildScene();
    clearTowerScene();
    this.shrineLvl = Math.max(0, Math.min(4, Number(shrineLvl) || 0));
    ensureShrineScene(() => {
      this.lastFrameDraw = 0;
    });
  }

  hitTestHubTavern(lx, ly) {
    if (this.mode !== "hub" || !this.w || !this.h) return false;
    const { u, iso } = createIsoProjector(this.w, this.h);
    const pt = iso(-2.15, -2.51, 1.35);
    const rx = Math.max(46, u * 1.75);
    const ry = Math.max(42, u * 1.65);
    const dx = (lx - pt.x) / rx;
    const dy = (ly - pt.y) / ry;
    return dx * dx + dy * dy <= 1.0;
  }

  setBattleMode(actId, monster, isPhase2 = false) {
    const changedMon = !this.monster || this.monster.key !== monster.key || this.monster.name !== monster.name || this.mode !== "battle";
    this.mode = "battle";
    clearTavernScene();
    clearForgeScene();
    this.actId = actId;
    this.monster = monster;
    this.bossPhase2 = !!isPhase2;
    if (changedMon) {
      this.spawnAnim = 1.0;
      this.deathAnim = 0;
      this.hitFlash = 0;
      this.knockback = 0;
      this.lunge = 0;
      if (monster && hasModularRig(monster.key)) {
        ensureMonsterRig(monster.key, () => {
          this.lastFrameDraw = 0;
        });
      } else {
        clearActiveRig();
      }
    }
  }

  triggerSlotHit({ text, color = "#ffe37d", heavy = false }) {
    this.hitFlash = 1.0;
    this.knockback = heavy ? 18 : 11;
    this.hitStop = heavy ? 0.045 : 0.025;
    this.camZoom = heavy ? 0.055 : 0.03;

    const cx = this.w * 0.5;
    const cy = this.h * 0.28;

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
        x: cx + (Math.random() - 0.5) * 40,
        y: cy - 18,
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
    this.screenFlash = 0.45;
    this.screenFlashColor = "rgba(255, 214, 110, 0.30)";
    const cx = this.w * 0.5;
    const cy = this.h * 0.48;
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 175;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * (this.w * 0.55),
        y: cy + (Math.random() - 0.5) * 55,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 65,
        r: 2.4 + Math.random() * 2.4,
        color: i % 2 ? "#fde047" : "#fb923c",
        life: 0.65 + Math.random() * 0.4, maxLife: 1.05,
        gravity: 160, coin: false
      });
    }
  }

  triggerPhaseShift() {
    this.bossPhase2 = true;
    this.camZoom = 0.12;
    this.screenFlash = 0.92;
    this.screenFlashColor = "rgba(216, 86, 255, 0.52)";
    const cx = this.w * 0.5, cy = this.h * 0.28;
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 210;
      this.particles.push({
        x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 40,
        r: 2.5 + Math.random() * 3.0, color: i % 2 ? "#e879f9" : "#67e8f9",
        life: 0.65 + Math.random() * 0.4, maxLife: 1.05, gravity: 120, coin: false
      });
    }
    this.popups.push({ x: cx, y: cy - 16, text: "ФАЗА II!", color: "#f0abfc", size: 24, life: 1.4 });
  }

  _getHubBackdrop(b) {
    const key = `${this.w}x${this.h}_${b.tavern}_${b.forge}_${b.shrine}_${b.guild}_${b.tower}`;
    if (this.hubBgCache.has(key)) return this.hubBgCache.get(key);
    const canvas = renderIsoHubCanvas(this.w, this.h, this.dpr, b);
    if (this.hubBgCache.size > 4) this.hubBgCache.clear();
    this.hubBgCache.set(key, canvas);
    return canvas;
  }

  _getBattleBackdrop(actId) {
    if (this.battleBgCache.has(actId)) return this.battleBgCache.get(actId);

    const off = document.createElement("canvas");
    off.width = Math.round(this.w * this.dpr);
    off.height = Math.round(this.h * this.dpr);
    const ctx = off.getContext("2d");
    ctx.scale(this.dpr, this.dpr);

    const w = this.w, h = this.h;
    const horizonY = Math.round(h * 0.41);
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
        skyTop: "#040d07", skyMid: "#11301d", skyBot: "#081a0f",
        stoneLight: "#234a31", stoneMid: "#122b1c", stoneDark: "#08140d",
        floorA: "#14291c", floorB: "#0c1a12", grout: "#030a06",
        accent: "#4ade80", rimGlow: "rgba(52, 211, 153, 0.32)", ink: "#030805"
      },
      4: {
        skyTop: "#0d0402", skyMid: "#361308", skyBot: "#1a0905",
        stoneLight: "#442218", stoneMid: "#26120c", stoneDark: "#130806",
        floorA: "#26140f", floorB: "#1a0d0a", grout: "#080302",
        accent: "#f57830", rimGlow: "rgba(255, 102, 24, 0.35)", ink: "#070202"
      },
      5: {
        skyTop: "#050918", skyMid: "#14254c", skyBot: "#0a132a",
        stoneLight: "#334e7c", stoneMid: "#1a2a4a", stoneDark: "#0b1429",
        floorA: "#182848", floorB: "#0e1930", grout: "#040814",
        accent: "#93c5fd", rimGlow: "rgba(125, 195, 255, 0.34)", ink: "#030612"
      },
      6: {
        skyTop: "#04020a", skyMid: "#230e3d", skyBot: "#10061e",
        stoneLight: "#372158", stoneMid: "#1c1032", stoneDark: "#0c0618",
        floorA: "#1b1030", floorB: "#120922", grout: "#05020a",
        accent: "#d96af5", rimGlow: "rgba(216, 98, 248, 0.36)", ink: "#030106"
      }
    };
    const p = palMap[actId] || palMap[1];

    const wallGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    wallGrad.addColorStop(0, p.skyTop);
    wallGrad.addColorStop(0.65, p.skyMid);
    wallGrad.addColorStop(1, p.skyBot);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, horizonY + 4);

    // Детальная каменная кладка стен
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
        ctx.fillStyle = "rgba(255,235,200,0.06)";
        ctx.fillRect(x + 1, y + 1, bw - 2, 2);
        ctx.strokeStyle = "rgba(0,0,0,0.58)";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x + 0.5, y + 0.5, bw - 1, rh - 1);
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

    // Контровой ореол позади монстра
    const halo = ctx.createRadialGradient(w * 0.5, horizonY * 0.68, 12, w * 0.5, horizonY * 0.68, w * 0.48);
    halo.addColorStop(0, p.rimGlow);
    halo.addColorStop(0.55, "rgba(0,0,0,0.08)");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, horizonY);

    // Массивные готические колонны по краям
    const colW = Math.max(24, w * 0.085);
    [0, w - colW].forEach((cx, side) => {
      ctx.fillStyle = p.ink;
      ctx.fillRect(cx, 0, colW, horizonY + 14);
      const edgeX = side === 0 ? cx + colW - 2 : cx + 2;
      ctx.strokeStyle = `${p.accent}55`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(edgeX, 0); ctx.lineTo(edgeX, horizonY + 12); ctx.stroke();
      ctx.fillStyle = p.stoneMid;
      ctx.fillRect(side === 0 ? cx : cx - 6, horizonY - 12, colW + 6, 14);
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(side === 0 ? cx : cx - 6, horizonY - 12, colW + 6, 14);
    });

    // Стрельчатый свод сверху
    ctx.fillStyle = p.ink;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, horizonY * 0.42);
    ctx.quadraticCurveTo(w * 0.78, horizonY * 0.06, w * 0.5, 4);
    ctx.quadraticCurveTo(w * 0.22, horizonY * 0.06, 0, horizonY * 0.42);
    ctx.closePath();
    ctx.fill();

    // Антураж каждого из 6 актов
    if (actId === 1) {
      ctx.strokeStyle = "#1c120b"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(colW, 24); ctx.lineTo(w - colW, 24); ctx.stroke();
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
      ctx.strokeStyle = p.ink; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(colW + 8, horizonY); ctx.quadraticCurveTo(colW + 16, horizonY * 0.45, colW + 46, 18);
      ctx.moveTo(w - colW - 8, horizonY); ctx.quadraticCurveTo(w - colW - 16, horizonY * 0.45, w - colW - 46, 18);
      ctx.stroke();
      ctx.strokeStyle = "rgba(34, 120, 68, 0.42)"; ctx.lineWidth = 2;
      for (let lx = colW + 28; lx < w - colW - 24; lx += 34) {
        const lh = 24 + ((lx * 13) % 42);
        ctx.beginPath(); ctx.moveTo(lx, 12); ctx.quadraticCurveTo(lx + 4, lh * 0.6, lx - 3, lh); ctx.stroke();
      }
      const fog = ctx.createLinearGradient(0, horizonY - 36, 0, horizonY + 8);
      fog.addColorStop(0, "rgba(52, 211, 153, 0)");
      fog.addColorStop(0.7, "rgba(52, 211, 153, 0.16)");
      fog.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = fog; ctx.fillRect(0, horizonY - 36, w, 44);
    } else if (actId === 4) {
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
    } else if (actId === 5) {
      ctx.strokeStyle = "rgba(147, 197, 253, 0.28)"; ctx.lineWidth = 2.4;
      const rx = w * 0.5, ry = horizonY * 0.52;
      [58, 40, 20].forEach((rr) => { ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.stroke(); });
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + Math.cos(a) * 58, ry + Math.sin(a) * 58); ctx.stroke();
      }
      ctx.fillStyle = "rgba(186, 230, 253, 0.26)";
      for (let ix = colW + 10; ix < w - colW - 10; ix += 26) {
        const ih = 16 + ((ix * 7) % 28);
        ctx.beginPath(); ctx.moveTo(ix - 6, 4); ctx.lineTo(ix + 6, 4); ctx.lineTo(ix, 4 + ih); ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.strokeStyle = "rgba(186, 134, 255, 0.14)"; ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, horizonY); ctx.stroke(); }
      for (let y = 0; y < horizonY; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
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

    // Перспективный каменный пол
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    floorGrad.addColorStop(0, p.stoneDark);
    floorGrad.addColorStop(0.25, p.floorA);
    floorGrad.addColorStop(0.85, p.floorB);
    floorGrad.addColorStop(1, p.ink);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    const vpX = w * 0.5;
    const slabRows = 8;
    const rowYs = [];
    for (let i = 0; i <= slabRows; i++) {
      const frac = Math.pow(i / slabRows, 1.52);
      rowYs.push(horizonY + frac * (h - horizonY));
    }

    for (let r = 0; r < slabRows; r++) {
      const y0 = rowYs[r], y1 = rowYs[r + 1];
      const cols = 6;
      for (let c = -cols / 2; c < cols / 2; c++) {
        const spread0 = 0.28 + ((y0 - horizonY) / (h - horizonY)) * 0.95;
        const spread1 = 0.28 + ((y1 - horizonY) / (h - horizonY)) * 0.95;
        const x00 = vpX + c * (w * 0.28) * spread0;
        const x10 = vpX + (c + 1) * (w * 0.28) * spread0;
        const x01 = vpX + c * (w * 0.28) * spread1;
        const x11 = vpX + (c + 1) * (w * 0.28) * spread1;

        ctx.beginPath();
        ctx.moveTo(x00, y0); ctx.lineTo(x10, y0); ctx.lineTo(x11, y1); ctx.lineTo(x01, y1);
        ctx.closePath();

        const v = rng();
        ctx.fillStyle = v > 0.65 ? "rgba(255,235,205,0.045)" : v < 0.3 ? "rgba(0,0,0,0.22)" : "rgba(0,0,0,0.06)";
        ctx.fill();
        ctx.strokeStyle = p.grout; ctx.lineWidth = 1.6; ctx.stroke();

        ctx.strokeStyle = "rgba(255, 232, 195, 0.065)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x00 + 2, y0 + 1); ctx.lineTo(x10 - 2, y0 + 1); ctx.stroke();
      }
    }

    const seamGrad = ctx.createLinearGradient(0, horizonY - 8, 0, horizonY + 18);
    seamGrad.addColorStop(0, "rgba(0,0,0,0)");
    seamGrad.addColorStop(0.45, "rgba(0,0,0,0.75)");
    seamGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = seamGrad;
    ctx.fillRect(0, horizonY - 8, w, 26);

    ctx.strokeStyle = "rgba(0, 0, 0, 0.32)"; ctx.lineWidth = 1;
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

  // Отрисовка многослойного предзапечённого спрайта монстра (0 тормозов, максимум деталей!)
  _drawMonster(ctx, t) {
    const m = this.monster;
    if (!m) return;

    const horizonY = this.h * 0.41;
    const cx = this.w * 0.5 + (Math.random() - 0.5) * (this.hitFlash * 9);
    const baseY = horizonY + 12;

    // 1. Новый модульный многокостный векторный риг (уровень Погребной крысы!)
    const modRig = getActiveRig(m.key);
    if (modRig) {
      const breath = Math.sin(t * 2.9);
      const fitH = Math.min(1.06, Math.max(0.68, (horizonY - 46) / 130));
      const spawnS = 1 - this.spawnAnim * 0.35;
      const deathAlpha = Math.max(0, 1 - this.deathAnim * 1.15);

      // Контактная тень на каменных плитах
      const shS = fitH * (1 - this.deathAnim * 0.65);
      ctx.fillStyle = "rgba(0, 0, 0, 0.76)";
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 3, (modRig.shadowRx || 52) * shS, (modRig.shadowRy || 12) * shS, 0, 0, Math.PI * 2);
      ctx.fill();

      // Подсветка элиты / босса
      if ((m.isBoss || m.isElite) && this.deathAnim <= 0.1) {
        const ay = baseY + (modRig.auraY || -58) * fitH;
        const aura = ctx.createRadialGradient(cx, ay, 8, cx, ay, 88 * fitH + breath * 5);
        aura.addColorStop(0, `${m.color}44`);
        aura.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = aura;
        ctx.beginPath(); ctx.arc(cx, ay, 92 * fitH, 0, Math.PI * 2); ctx.fill();
      }

      ctx.save();
      ctx.translate(cx, baseY + 2);
      ctx.scale(fitH * spawnS, fitH * spawnS);
      ctx.globalAlpha = deathAlpha;
      modRig.draw(ctx, {
        t,
        hitFlash: this.hitFlash,
        knockback: this.knockback,
        lunge: this.lunge,
        spawn: this.spawnAnim,
        death: this.deathAnim,
        accent: m.color,
        actId: this.actId,
        bossPhase2: this.bossPhase2
      });
      ctx.restore();
      return;
    }

    // 2. Временный запасной рендер для Актов II–VI (до их поэтапной перерисовки)
    const layers = getMonsterSpriteLayers(m.key, m.color);

    const breath = Math.sin(t * 2.9);
    const sway = Math.sin(t * 2.1);

    // Густая тень на каменных плитах
    const shS = (m.isBoss ? 1.32 : m.isElite ? 1.15 : 1.0) * (1 - this.deathAnim * 0.75);
    ctx.fillStyle = "rgba(0, 0, 0, 0.76)";
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 3, 44 * shS, 10 * shS, 0, 0, Math.PI * 2);
    ctx.fill();

    // Подсветка босса / элиты
    if ((m.isBoss || m.isElite) && this.deathAnim <= 0.1) {
      const aura = ctx.createRadialGradient(cx, baseY - 48, 8, cx, baseY - 48, 84 + breath * 5);
      aura.addColorStop(0, `${m.color}44`);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(cx, baseY - 48, 88, 0, Math.PI * 2); ctx.fill();
    }

    // Масштаб под высоту арены, чтобы монстр гармонично стоял между колонками слотов!
    const fitH = Math.min(1.05, Math.max(0.68, (horizonY - 52) / 118));
    const spawnS = 1 - this.spawnAnim * 0.35;
    const lungeS = 1 + Math.sin(this.lunge * Math.PI) * 0.34;
    const deathS = 1 - this.deathAnim * 0.45;
    const scale = fitH * (m.isBoss ? 1.08 : m.isElite ? 1.0 : 0.94) * spawnS * lungeS * deathS;

    ctx.save();
    ctx.translate(cx, baseY - 40 * scale + breath * 2.4 - this.knockback * 0.5 + Math.sin(this.lunge * Math.PI) * 22);
    ctx.globalAlpha = Math.max(0, 1 - this.deathAnim);

    const drawScaledLayer = (img, sx, sy, rot, ox, oy) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);
      ctx.scale(scale * sx, scale * sy);
      ctx.drawImage(img, -layers.cx, -layers.cy);
      ctx.restore();
    };

    // Слой 1: Задний (крылья/плащ/хвост/лапы — плавный живой взмах)
    const wingBeat = m.key === "wyvern" || m.key === "boss_dragon" || m.key === "crystal_harpy" || m.key === "boss_archbishop" ? Math.sin(t * 6.2) * 0.08 : sway * 0.035;
    drawScaledLayer(layers.back, 1 + wingBeat, 1 - wingBeat * 0.6, sway * 0.03, 0, breath * 1.5);

    // Слой 2: Основное тело (дыхание squash & stretch)
    drawScaledLayer(layers.body, 1 + breath * 0.024, 1 - breath * 0.024, 0, 0, 0);

    // Слой 3: Передний (оружие/глаза/челюсти — лёгкое вторичное покачивание)
    drawScaledLayer(layers.front, 1 + breath * 0.018, 1 - breath * 0.018, Math.sin(t * 2.5 + 0.6) * 0.025, 0, -breath * 1.2);

    // Точная силуэтная вспышка при ударе (Darkest Dungeon impact!)
    if (this.hitFlash > 0.08) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, this.hitFlash * 0.9) * Math.max(0, 1 - this.deathAnim);
      ctx.scale(scale * (1 + breath * 0.024), scale * (1 - breath * 0.024));
      ctx.drawImage(layers.hitMask, -layers.cx, -layers.cy);
      ctx.restore();
    }

    ctx.restore();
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

    // 25–28 FPS в спокойном режиме, 60 FPS в момент удара — минимальный нагрев телефона
    const minInterval = hasFx ? 16 : 38;
    if (now - this.lastFrameDraw < minInterval) return;
    this.lastFrameDraw = now;

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      return;
    }

    const t = now * 0.001;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 4.8);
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
      ctx.translate(this.w * 0.5, this.h * 0.30);
      ctx.scale(z, z);
      ctx.translate(-this.w * 0.5, -this.h * 0.30);
    }

    if (this.mode === "hub") {
      const hubBg = this._getHubBackdrop(this.buildings);
      ctx.drawImage(hubBg, 0, 0, this.w, this.h);
      drawIsoHubLive(ctx, this.w, this.h, t, this.buildings);

      // Мягкий значок входа над Таверной на карте Заставы (кликабельно!)
      const { u, iso } = createIsoProjector(this.w, this.h);
      const tLv = this.buildings.tavern || 0;
      const topZ = tLv >= 2 ? 3.25 : 2.35;
      const tp = iso(-2.15, -2.51, topZ);
      const bob = Math.sin(t * 2.8) * 2.5;
      ctx.save();
      ctx.translate(tp.x, Math.max(44, tp.y + bob));
      ctx.fillStyle = "rgba(18, 13, 24, 0.84)";
      ctx.strokeStyle = "rgba(243, 205, 102, 0.78)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-34, -11, 68, 20, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffe9a8";
      ctx.font = "700 10px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🍺 Таверна", 0, -0.5);
      ctx.restore();
    } else if (this.mode === "tavern") {
      ctx.fillStyle = "#08060c";
      ctx.fillRect(0, 0, this.w, this.h);
      const scene = getActiveTavernScene(this.tavernView);
      if (scene) {
        const sc = Math.min(this.w / scene.w, this.h / scene.h);
        const dw = scene.w * sc;
        const dh = scene.h * sc;
        const ox = (this.w - dw) * 0.5;
        const oy = (this.h - dh) * 0.5;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);
        scene.draw(ctx, t, this.tavernLvl, this.tavernHeroState);
        ctx.restore();
      }
    } else if (this.mode === "forge") {
      ctx.fillStyle = "#08060c";
      ctx.fillRect(0, 0, this.w, this.h);
      const scene = getActiveForgeScene();
      if (scene) {
        const sc = Math.min(this.w / scene.w, this.h / scene.h);
        const dw = scene.w * sc;
        const dh = scene.h * sc;
        const ox = (this.w - dw) * 0.5;
        const oy = (this.h - dh) * 0.5;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);
        scene.draw(ctx, t, this.forgeLvl);
        ctx.restore();
      }
    } else if (this.mode === "guild") {
      ctx.fillStyle = "#08060c";
      ctx.fillRect(0, 0, this.w, this.h);
      const scene = getActiveGuildScene();
      if (scene) {
        const sc = Math.min(this.w / scene.w, this.h / scene.h);
        const dw = scene.w * sc;
        const dh = scene.h * sc;
        const ox = (this.w - dw) * 0.5;
        const oy = (this.h - dh) * 0.5;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);
        scene.draw(ctx, t, this.guildLvl);
        ctx.restore();
      }
    } else if (this.mode === "tower") {
      ctx.fillStyle = "#08060c";
      ctx.fillRect(0, 0, this.w, this.h);
      const scene = getActiveTowerScene();
      if (scene) {
        const sc = Math.min(this.w / scene.w, this.h / scene.h);
        const dw = scene.w * sc;
        const dh = scene.h * sc;
        const ox = (this.w - dw) * 0.5;
        const oy = (this.h - dh) * 0.5;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);
        scene.draw(ctx, t, this.towerLvl);
        ctx.restore();
      }
        } else if (this.mode === "shrine") {
      ctx.fillStyle = "#08060c";
      ctx.fillRect(0, 0, this.w, this.h);
      const scene = getActiveShrineScene();
      if (scene) {
        const sc = Math.min(this.w / scene.w, this.h / scene.h);
        const dw = scene.w * sc;
        const dh = scene.h * sc;
        const ox = (this.w - dw) * 0.5;
        const oy = (this.h - dh) * 0.5;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);
        scene.draw(ctx, t, this.shrineLvl);
        ctx.restore();
      }
    } else {
      const battleBg = this._getBattleBackdrop(this.actId);
      ctx.drawImage(battleBg, 0, 0, this.w, this.h);

      // Живые факелы на колоннах
      const flk = 0.9 + Math.sin(t * 8.5) * 0.08 + Math.sin(t * 17) * 0.04;
      const ty = this.h * 0.21;
      const col = this.actId === 2 ? "80,210,255" : this.actId === 3 ? "52,211,153" : this.actId === 5 ? "147,197,253" : this.actId === 6 ? (this.bossPhase2 ? "255,80,140" : "218,120,255") : "255,156,56";
      [this.w * 0.11, this.w * 0.89].forEach((tx, idx) => {
        const rad = 52 * flk;
        const g = ctx.createRadialGradient(tx, ty, 2, tx, ty, rad);
        g.addColorStop(0, `rgba(${col}, 0.55)`);
        g.addColorStop(0.45, `rgba(${col}, 0.16)`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(tx, ty, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff4cc";
        ctx.beginPath(); ctx.arc(tx, ty, 3.0 + Math.sin(t * 11 + idx) * 0.7, 0, Math.PI * 2); ctx.fill();
      });

      if (this.bossPhase2) {
        ctx.save();
        ctx.translate(this.w * 0.5, this.h * 0.25);
        ctx.rotate(t * 0.65);
        ctx.strokeStyle = "rgba(244, 114, 182, 0.36)";
        ctx.lineWidth = 2;
        ctx.strokeRect(-54, -54, 108, 108);
        ctx.rotate(Math.PI / 4 - t * 1.3);
        ctx.strokeStyle = "rgba(103, 232, 249, 0.34)";
        ctx.strokeRect(-48, -48, 96, 96);
        ctx.restore();
      }
      this._drawMonster(ctx, t);
    }

    // Дрейфующие угольки / пыль (внутри Таверны свой живой свет и погода)
    if (this.mode !== "tavern" && this.mode !== "forge" && this.mode !== "guild" && this.mode !== "tower" && this.mode !== "shrine") {
    const pCol = this.mode === "hub" ? "255,195,95" : this.actId === 2 ? "104,218,255" : this.actId === 3 ? "74,222,128" : this.actId === 5 ? "165,212,255" : this.actId === 6 ? (this.bossPhase2 ? "255,110,175" : "216,144,255") : "255,176,88";
    for (let i = 0; i < this.embers.length; i++) {
      const e = this.embers[i];
      e.y -= e.spd * 0.008;
      if (e.y < -0.05) { e.y = 1.05; e.x = Math.random(); }
      const ex = e.x * this.w + Math.sin(t * 1.4 + e.phase) * 9;
      const ey = e.y * this.h;
      ctx.fillStyle = `rgba(${pCol}, ${0.20 + 0.22 * Math.sin(t * 3 + e.phase)})`;
      ctx.beginPath(); ctx.arc(ex, ey, e.r, 0, Math.PI * 2); ctx.fill();
    }
    }

    this._drawEffects(ctx, dt);
    ctx.restore();
  }
}
