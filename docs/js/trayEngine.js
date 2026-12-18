import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import * as CANNON from "cannon-es";
import { CHAPTERS, MATERIAL_META, MATERIAL_KEYS } from "./content.js?v=8";
import {
  createDieVisual,
  readDieValue,
  setMaxAnisotropy,
  getPhysicsProfile,
  sharedShaderUniforms,
  updateDynamicDie,
  disposeDynamicDie
} from "./diceFactory.js?v=8";

const TRAY_W = 5.4;
const TRAY_D = 6.2;
const WALL_H = 1.4;
export const BASE_RUNE_RADIUS = 1.52;

export class TrayEngine {
  constructor({ container, labelsLayer, audio, canInteract, onSwipeThrow, onRollComplete }) {
    this.container = container;
    this.labelsLayer = labelsLayer;
    this.audio = audio;
    this.canInteract = canInteract || (() => true);
    this.onSwipeThrow = onSwipeThrow || (() => {});
    this.onRollComplete = onRollComplete || (() => {});

    this.diceList = [];
    this.isRolling = false;
    this.rollMode = "IDLE";
    this.settleTimer = 0;
    this.rollElapsed = 0;
    this.rollNonce = 1;
    this.idleSeconds = 0;
    this.lastRenderTime = 0;
    this.meteorPulsesDone = new Set();
    this.runePulse = 0;
    this.shakePower = 0;
    this.currentChapterId = 1;
    this.runeRadiusScale = 1.0;
    this.runeLabelText = "×1.5";

    this.wallHitCount = 0;
    this.diceHitCount = 0;
    this.wallHitDieIds = new Set();

    this.chapterFeltCache = new Map();
    this.chapterFrameCache = new Map();
    this.chapterBgCache = new Map();
    this.baseCamPos = new THREE.Vector3(0, 11, 3.2);
    this._projVec = new THREE.Vector3();

    this._initScene();
    this._initPostProcessing();
    this._initLighting();
    this._buildTray();
    this._initDust();
    this._initSparks();
    this._initPhysics();
    this._bindEvents();

    this.setChapter(CHAPTERS[0], "×1.5");
    this.handleResize();
    this.lastTime = performance.now();
    this._animate = this._animate.bind(this);
    requestAnimationFrame(this._animate);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x16100c);

    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance"
    });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.maxAniso = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
    setMaxAnisotropy(this.maxAniso);
    this.container.appendChild(this.renderer.domElement);

    this.scene.environment = this._buildHDREnvMap();
  }

  _initPostProcessing() {
    this.composer = null;
    this.bloomPass = null;
    try {
      const gl = this.renderer.getContext();
      const isWebGL2 = this.renderer.capabilities.isWebGL2;
      const hasHalfFloat =
        isWebGL2 &&
        !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
      const w = Math.max(1, this.container.clientWidth);
      const h = Math.max(1, this.container.clientHeight);
      const rt = new THREE.WebGLRenderTarget(w, h, {
        type: hasHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
        samples: 0
      });
      this.composer = new EffectComposer(this.renderer, rt);
      this.composer.setPixelRatio(this.pixelRatio);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5))),
        0.38,
        0.36,
        1.08
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    } catch (_) {
      this.composer = null;
    }
  }

  _buildHDREnvMap() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b0910);

    const addHDRPanel = (w, h, rgb, pos) => {
      const col = new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]);
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        toneMapped: false,
        side: THREE.DoubleSide
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.position.set(pos[0], pos[1], pos[2]);
      m.lookAt(0, 0, 0);
      envScene.add(m);
    };

    addHDRPanel(14, 4.5, [3.6, 2.9, 2.0], [4, 11, 4]);
    addHDRPanel(12, 1.1, [9.5, 8.8, 7.6], [-4, 12, 3]);
    addHDRPanel(6, 3.0, [7.5, 4.0, 1.4], [-9, 5, 5]);
    addHDRPanel(7, 2.8, [2.4, 4.4, 8.0], [8, 6, -6]);
    addHDRPanel(1.3, 1.3, [14.0, 13.0, 11.0], [2, 13, -3]);
    addHDRPanel(1.1, 1.1, [12.0, 10.0, 8.0], [-5, 10, -4]);

    const envRT = pmrem.fromScene(envScene, 0.016);
    pmrem.dispose();
    return envRT.texture;
  }

  _initLighting() {
    this.ambientLight = new THREE.AmbientLight(0xd9c8b4, 0.42);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0xffe7c2, 2.45);
    this.keyLight.position.set(3.6, 12.8, 4.0);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 26;
    this.keyLight.shadow.camera.left = -4.2;
    this.keyLight.shadow.camera.right = 4.2;
    this.keyLight.shadow.camera.top = 5.0;
    this.keyLight.shadow.camera.bottom = -5.0;
    this.keyLight.shadow.bias = -0.00055;
    this.keyLight.shadow.normalBias = 0.014;
    this.scene.add(this.keyLight);

    this.torchLight = new THREE.PointLight(0xff9a3d, 7.6, 18, 1.45);
    this.torchLight.position.set(-2.9, 4.5, 3.3);
    this.scene.add(this.torchLight);

    this.rimLight = new THREE.DirectionalLight(0x88b4ff, 1.0);
    this.rimLight.position.set(-5.0, 6.5, -5.0);
    this.scene.add(this.rimLight);
  }

  // Процедурный стол/окружение ПОД подносом (убирает пустой чёрный фон вокруг дайстрея!)
  _getSurroundingTableTexture(chapterId) {
    if (this.chapterBgCache.has(chapterId)) return this.chapterBgCache.get(chapterId);
    const size = 512;
    const c = document.createElement("canvas");
    c.width = size; c.height = size;
    const ctx = c.getContext("2d");

    if (chapterId === 1) {
      // Доски старого трактирного стола с гвоздями и тёплой патиной
      ctx.fillStyle = "#2b190e";
      ctx.fillRect(0, 0, size, size);
      const planks = 6;
      const ph = size / planks;
      for (let p = 0; p < planks; p++) {
        const y = p * ph;
        ctx.fillStyle = p % 2 === 0 ? "#362012" : "#2d1a0f";
        ctx.fillRect(0, y, size, ph - 3);
        ctx.fillStyle = "#160b05";
        ctx.fillRect(0, y + ph - 3, size, 3);
        for (let i = 0; i < 24; i++) {
          ctx.strokeStyle = i % 2 ? "rgba(18,8,3,0.3)" : "rgba(110,66,34,0.16)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          const gy = y + (i / 24) * (ph - 4);
          ctx.moveTo(0, gy);
          ctx.lineTo(size, gy + Math.sin(i + p) * 3);
          ctx.stroke();
        }
      }
    } else if (chapterId === 2) {
      // Сырые плиты катакомб с мхом и трещинами
      ctx.fillStyle = "#131c24";
      ctx.fillRect(0, 0, size, size);
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 5; col++) {
          const x = col * 110 + (row % 2 ? -35 : 0);
          const y = row * 86;
          ctx.fillStyle = (row + col) % 2 ? "#1a2530" : "#15202a";
          ctx.fillRect(x + 3, y + 3, 104, 80);
          ctx.strokeStyle = "rgba(70,130,170,0.12)";
          ctx.strokeRect(x + 4, y + 4, 102, 78);
        }
      }
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = "rgba(45, 110, 95, 0.14)";
        ctx.beginPath();
        ctx.arc(Math.random() * size, Math.random() * size, 3 + Math.random() * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (chapterId === 3) {
      // Гномий базальт с тлеющими лавовыми прожилками
      ctx.fillStyle = "#18100d";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 18; i++) {
        ctx.strokeStyle = i % 3 === 0 ? "rgba(255, 102, 28, 0.55)" : "rgba(180, 48, 12, 0.28)";
        ctx.lineWidth = i % 3 === 0 ? 2.5 : 1.2;
        ctx.beginPath();
        let x = Math.random() * size, y = Math.random() * size;
        ctx.moveTo(x, y);
        for (let s = 0; s < 7; s++) {
          x += (Math.random() - 0.5) * 90;
          y += (Math.random() - 0.5) * 90;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (chapterId === 4) {
      // Вулканическая пещера и россыпь золотых монет дракона
      ctx.fillStyle = "#1a0a0b";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 240; i++) {
        const cx = Math.random() * size;
        const cy = Math.random() * size;
        ctx.fillStyle = Math.random() > 0.35 ? "rgba(218, 165, 42, 0.42)" : "rgba(255, 224, 110, 0.52)";
        ctx.beginPath();
        ctx.arc(cx, cy, 4 + Math.random() * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (chapterId === 5) {
      // Белый и фиолетовый мрамор Башни Архимага с золотыми линиями
      ctx.fillStyle = "#161129";
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = "rgba(168, 132, 255, 0.22)";
      ctx.lineWidth = 2;
      for (let i = 0; i < size; i += 64) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
      }
      ctx.strokeStyle = "rgba(120, 210, 255, 0.2)";
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, 60 + i * 42, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // Глава VI: Звёздная бездна и астральная туманность
      const g = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size * 0.7);
      g.addColorStop(0, "#241142");
      g.addColorStop(0.5, "#110824");
      g.addColorStop(1, "#06030d");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = Math.random() > 0.7 ? "rgba(120,235,255,0.75)" : "rgba(255,245,220,0.6)";
        const r = 0.8 + Math.random() * 1.8;
        ctx.beginPath();
        ctx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.2, 2.2);
    tex.anisotropy = this.maxAniso;
    this.chapterBgCache.set(chapterId, tex);
    return tex;
  }

  // Материал бортов самого подноса — разный для каждой главы!
  _getFrameStyle(chapterId) {
    if (this.chapterFrameCache.has(chapterId)) return this.chapterFrameCache.get(chapterId);

    const styles = {
      1: { base: "#472816", vein1: "rgba(20,9,4,0.45)", vein2: "rgba(116,70,40,0.30)", rough: 0.52, metal: 0.08, corner: 0xe0b258, cornerEm: 0x000000, cornerEmI: 0 },
      2: { base: "#2f3c48", vein1: "rgba(12,18,24,0.52)", vein2: "rgba(95,130,155,0.24)", rough: 0.78, metal: 0.14, corner: 0x8ea4b8, cornerEm: 0x0c3452, cornerEmI: 0.35 },
      3: { base: "#281e1c", vein1: "rgba(10,6,5,0.55)", vein2: "rgba(255,98,32,0.42)", rough: 0.42, metal: 0.78, corner: 0xd97434, cornerEm: 0xff4c12, cornerEmI: 0.65 },
      4: { base: "#1d1416", vein1: "rgba(255,190,64,0.42)", vein2: "rgba(180,28,28,0.34)", rough: 0.30, metal: 0.62, corner: 0xf5b942, cornerEm: 0x991b1b, cornerEmI: 0.45 },
      5: { base: "#2a2344", vein1: "rgba(190,164,255,0.36)", vein2: "rgba(16,12,32,0.48)", rough: 0.28, metal: 0.48, corner: 0xc4b5fd, cornerEm: 0x6d28d9, cornerEmI: 0.55 },
      6: { base: "#160d2b", vein1: "rgba(104,232,255,0.52)", vein2: "rgba(216,120,255,0.44)", rough: 0.18, metal: 0.72, corner: 0xe879f9, cornerEm: 0xa855f7, cornerEmI: 0.85 }
    };
    const st = styles[chapterId] || styles[1];

    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = st.base;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 84; i++) {
      ctx.strokeStyle = i % 2 ? st.vein1 : st.vein2;
      ctx.lineWidth = chapterId === 2 ? 3.2 : 2.0;
      ctx.beginPath();
      const y = i * 3.1;
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + Math.sin(i * 0.8) * (chapterId >= 3 ? 11 : 5));
      ctx.stroke();
    }

    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = this.maxAniso;

    const pack = { map, ...st };
    this.chapterFrameCache.set(chapterId, pack);
    return pack;
  }

  _getChapterFeltMaps(chapterId, labelText) {
    const cacheKey = `${chapterId}_${labelText}`;
    if (this.chapterFeltCache.has(cacheKey)) return this.chapterFeltCache.get(cacheKey);

    const w = 512;
    const h = 588;
    const colC = document.createElement("canvas"); colC.width = w; colC.height = h;
    const ctx = colC.getContext("2d");
    const metC = document.createElement("canvas"); metC.width = w; metC.height = h;
    const mctx = metC.getContext("2d");
    const rghC = document.createElement("canvas"); rghC.width = w; rghC.height = h;
    const rctx = rghC.getContext("2d");
    const emC = document.createElement("canvas"); emC.width = w; emC.height = h;
    const ectx = emC.getContext("2d");

    const palettes = {
      1: { c0: "#24303e", c1: "#151c24", c2: "#0a0e14", inlay: "rgba(232,190,96,0.56)", em: "#e0a93e", zone: "rgba(230,180,74,0.10)", rays: 8 },
      2: { c0: "#142a38", c1: "#0d1b26", c2: "#070e15", inlay: "rgba(116,222,255,0.56)", em: "#38bdf8", zone: "rgba(56,189,248,0.11)", rays: 6 },
      3: { c0: "#321c16", c1: "#1c100d", c2: "#0e0807", inlay: "rgba(255,152,66,0.62)", em: "#ff6e24", zone: "rgba(255,112,48,0.12)", rays: 8 },
      4: { c0: "#341418", c1: "#1d0b0e", c2: "#0d0507", inlay: "rgba(255,198,88,0.62)", em: "#ef4444", zone: "rgba(239,68,68,0.12)", rays: 10 },
      5: { c0: "#1e1a3a", c1: "#110e24", c2: "#080614", inlay: "rgba(186,154,255,0.64)", em: "#8b5cf6", zone: "rgba(139,92,246,0.13)", rays: 12 },
      6: { c0: "#261240", c1: "#120922", c2: "#070310", inlay: "rgba(232,148,255,0.72)", em: "#e879f9", zone: "rgba(232,121,249,0.16)", rays: 12 }
    };
    const pal = palettes[chapterId] || palettes[1];

    const bg = ctx.createRadialGradient(w / 2, h / 2, 22, w / 2, h / 2, h * 0.62);
    bg.addColorStop(0, pal.c0);
    bg.addColorStop(0.55, pal.c1);
    bg.addColorStop(1, pal.c2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const zoneGlow = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, 144);
    zoneGlow.addColorStop(0, pal.zone);
    zoneGlow.addColorStop(0.85, pal.zone);
    zoneGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = zoneGlow;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 144, 0, Math.PI * 2);
    ctx.fill();

    mctx.fillStyle = "#060606"; mctx.fillRect(0, 0, w, h);
    rctx.fillStyle = "#efefef"; rctx.fillRect(0, 0, w, h);
    ectx.fillStyle = "#000000"; ectx.fillRect(0, 0, w, h);

    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.022)" : "rgba(0,0,0,0.08)";
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }

    if (chapterId >= 5) {
      ctx.strokeStyle = "rgba(176, 130, 255, 0.11)";
      ctx.lineWidth = 1;
      for (let gx = 40; gx < w - 36; gx += 36) {
        ctx.beginPath(); ctx.moveTo(gx, 28); ctx.lineTo(gx, h - 28); ctx.stroke();
      }
      for (let gy = 40; gy < h - 36; gy += 36) {
        ctx.beginPath(); ctx.moveTo(28, gy); ctx.lineTo(w - 28, gy); ctx.stroke();
      }
    }

    const drawInlay = (drawFn) => {
      ctx.save(); ctx.strokeStyle = pal.inlay; drawFn(ctx, 1); ctx.restore();
      mctx.save(); mctx.strokeStyle = "#f2f2f2"; drawFn(mctx, 1.1); mctx.restore();
      rctx.save(); rctx.strokeStyle = "#3c3c3c"; drawFn(rctx, 1.1); rctx.restore();
      ectx.save(); ectx.strokeStyle = pal.em; drawFn(ectx, 1.0); ectx.restore();
    };

    drawInlay((c, lwMul) => {
      c.lineWidth = 3 * lwMul;
      c.strokeRect(20, 20, w - 40, h - 40);
      c.lineWidth = 1.4 * lwMul;
      c.strokeRect(30, 30, w - 60, h - 60);

      c.translate(w / 2, h / 2);
      c.lineWidth = 2.4 * lwMul;
      [144, 128, 78].forEach((r) => {
        c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
      });

      c.lineWidth = 1.5 * lwMul;
      for (let i = 0; i < pal.rays; i++) {
        const a = (i * Math.PI * 2) / pal.rays;
        c.beginPath();
        c.moveTo(Math.cos(a) * 34, Math.sin(a) * 34);
        c.lineTo(Math.cos(a) * 144, Math.sin(a) * 144);
        c.stroke();
      }

      c.beginPath();
      for (let i = 0; i <= pal.rays; i++) {
        const a = (i * Math.PI * 2) / pal.rays + Math.PI / pal.rays;
        const x = Math.cos(a) * 128;
        const y = Math.sin(a) * 128;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();

      for (let i = 0; i < 36; i++) {
        const a = (i * Math.PI * 2) / 36;
        c.beginPath();
        c.moveTo(Math.cos(a) * 128, Math.sin(a) * 128);
        c.lineTo(Math.cos(a) * 144, Math.sin(a) * 144);
        c.stroke();
      }
    });

    // Чёткая надпись актуального множителя круга прямо в центре сукна
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.fillStyle = "rgba(255, 244, 212, 0.52)";
    ctx.font = "700 24px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(labelText, 0, -7);
    ctx.font = "700 11px Inter, sans-serif";
    ctx.fillText("КРУГ СИЛЫ", 0, 14);
    ctx.restore();

    const map = new THREE.CanvasTexture(colC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = this.maxAniso;

    const metalnessMap = new THREE.CanvasTexture(metC);
    metalnessMap.anisotropy = this.maxAniso;

    const roughnessMap = new THREE.CanvasTexture(rghC);
    roughnessMap.anisotropy = this.maxAniso;

    const emissiveMap = new THREE.CanvasTexture(emC);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.anisotropy = this.maxAniso;

    const pack = { map, metalnessMap, roughnessMap, emissiveMap, emHex: pal.em };
    // Держим кэш компактным
    if (this.chapterFeltCache.size > 14) {
      const firstKey = this.chapterFeltCache.keys().next().value;
      const old = this.chapterFeltCache.get(firstKey);
      if (old) {
        old.map.dispose(); old.metalnessMap.dispose(); old.roughnessMap.dispose(); old.emissiveMap.dispose();
      }
      this.chapterFeltCache.delete(firstKey);
    }
    this.chapterFeltCache.set(cacheKey, pack);
    return pack;
  }

  _buildTray() {
    const trayGroup = new THREE.Group();

    // Внешняя столешница локации (заполняет весь кадр вокруг подноса!)
    this.outerTableMat = new THREE.MeshStandardMaterial({
      map: this._getSurroundingTableTexture(1),
      roughness: 0.78,
      metalness: 0.12
    });
    const outerTable = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), this.outerTableMat);
    outerTable.rotation.x = -Math.PI / 2;
    outerTable.position.y = -0.06;
    outerTable.receiveShadow = true;
    trayGroup.add(outerTable);

    // Внутреннее сукно подноса
    const initMaps = this._getChapterFeltMaps(1, "×1.5");
    this.floorMat = new THREE.MeshStandardMaterial({
      map: initMaps.map,
      metalnessMap: initMaps.metalnessMap,
      roughnessMap: initMaps.roughnessMap,
      emissive: new THREE.Color(0xffbd4a),
      emissiveMap: initMaps.emissiveMap,
      emissiveIntensity: 0.2,
      metalness: 1.0,
      roughness: 1.0,
      envMapIntensity: 1.1
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(TRAY_W, TRAY_D), this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    trayGroup.add(floor);

    // Кольцо расширенного Рунного круга (при прокачке ветки Архимага ур. 3+)
    const ringGeom = new THREE.RingGeometry(BASE_RUNE_RADIUS * 1.18, BASE_RUNE_RADIUS * 1.24, 64);
    this.expandedRuneRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.45, 1.5, 2.2),
      toneMapped: false,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    });
    this.expandedRuneRing = new THREE.Mesh(ringGeom, this.expandedRuneRingMat);
    this.expandedRuneRing.rotation.x = -Math.PI / 2;
    this.expandedRuneRing.position.y = 0.008;
    trayGroup.add(this.expandedRuneRing);

    // Борта подноса (динамически меняют материал по главам!)
    const fStyle = this._getFrameStyle(1);
    this.frameMat = new THREE.MeshStandardMaterial({
      map: fStyle.map,
      roughness: fStyle.rough,
      metalness: fStyle.metal
    });

    const wallThick = 0.44;
    const wallH = 0.84;
    const topWall = new THREE.Mesh(new THREE.BoxGeometry(TRAY_W + wallThick * 2, wallH, wallThick), this.frameMat);
    topWall.position.set(0, wallH / 2 - 0.05, -TRAY_D / 2 - wallThick / 2);
    topWall.castShadow = true;
    topWall.receiveShadow = true;

    const botWall = topWall.clone();
    botWall.position.z = TRAY_D / 2 + wallThick / 2;

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, TRAY_D), this.frameMat);
    leftWall.position.set(-TRAY_W / 2 - wallThick / 2, wallH / 2 - 0.05, 0);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;

    const rightWall = leftWall.clone();
    rightWall.position.x = TRAY_W / 2 + wallThick / 2;
    trayGroup.add(topWall, botWall, leftWall, rightWall);

    this.cornerMat = new THREE.MeshStandardMaterial({
      color: fStyle.corner,
      emissive: fStyle.cornerEm,
      emissiveIntensity: fStyle.cornerEmI,
      roughness: 0.22,
      metalness: 0.94,
      envMapIntensity: 1.4
    });

    const cornerGeom = new THREE.BoxGeometry(0.58, wallH + 0.05, 0.58);
    const studGeom = new THREE.SphereGeometry(0.068, 12, 12);
    [
      [-TRAY_W / 2 - wallThick / 2, -TRAY_D / 2 - wallThick / 2],
      [TRAY_W / 2 + wallThick / 2, -TRAY_D / 2 - wallThick / 2],
      [-TRAY_W / 2 - wallThick / 2, TRAY_D / 2 + wallThick / 2],
      [TRAY_W / 2 + wallThick / 2, TRAY_D / 2 + wallThick / 2]
    ].forEach(([cx, cz]) => {
      const cap = new THREE.Mesh(cornerGeom, this.cornerMat);
      cap.position.set(cx, wallH / 2 - 0.04, cz);
      cap.castShadow = true;
      trayGroup.add(cap);

      const stud = new THREE.Mesh(studGeom, this.cornerMat);
      stud.position.set(cx, wallH, cz);
      trayGroup.add(stud);
    });

    const trimGeomH = new THREE.BoxGeometry(TRAY_W + 0.08, 0.045, 0.055);
    const trimGeomV = new THREE.BoxGeometry(0.055, 0.045, TRAY_D + 0.08);
    const tTop = new THREE.Mesh(trimGeomH, this.cornerMat);
    tTop.position.set(0, wallH - 0.04, -TRAY_D / 2 - 0.02);
    const tBot = tTop.clone();
    tBot.position.z = TRAY_D / 2 + 0.02;
    const tLeft = new THREE.Mesh(trimGeomV, this.cornerMat);
    tLeft.position.set(-TRAY_W / 2 - 0.02, wallH - 0.04, 0);
    const tRight = tLeft.clone();
    tRight.position.x = TRAY_W / 2 + 0.02;
    trayGroup.add(tTop, tBot, tLeft, tRight);

    this.scene.add(trayGroup);
  }

  _initDust() {
    this.dustCount = 30;
    const positions = new Float32Array(this.dustCount * 3);
    this.dustSeeds = [];
    for (let i = 0; i < this.dustCount; i++) {
      const x = (Math.random() - 0.5) * (TRAY_W + 1.2);
      const y = 0.6 + Math.random() * 4.0;
      const z = (Math.random() - 0.5) * (TRAY_D + 1.2);
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.dustSeeds.push({
        bx: x, by: y, bz: z,
        phase: Math.random() * Math.PI * 2,
        speed: 0.35 + Math.random() * 0.45
      });
    }
    this.dustGeom = new THREE.BufferGeometry();
    this.dustGeom.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const c = document.createElement("canvas");
    c.width = 32; c.height = 32;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    g.addColorStop(0.45, "rgba(255, 255, 255, 0.35)");
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);

    this.dustMat = new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(c),
      color: new THREE.Color(0xffe096),
      size: 0.13,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.dustRiseSpeed = 0;
    this.scene.add(new THREE.Points(this.dustGeom, this.dustMat));
  }

  _initSparks() {
    this.sparkPoolSize = 96;
    const geom = new THREE.OctahedronGeometry(0.044, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.sparkInstanced = new THREE.InstancedMesh(geom, mat, this.sparkPoolSize);
    this.sparkInstanced.frustumCulled = false;

    this.sparkDummy = new THREE.Object3D();
    this.sparkTmpColor = new THREE.Color();
    this.sparkSlots = [];
    this.sparkCursor = 0;

    for (let i = 0; i < this.sparkPoolSize; i++) {
      this.sparkSlots.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5
      });
      this.sparkDummy.scale.setScalar(0);
      this.sparkDummy.updateMatrix();
      this.sparkInstanced.setMatrixAt(i, this.sparkDummy.matrix);
      this.sparkInstanced.setColorAt(i, this.sparkTmpColor.setHex(0xffffff));
    }
    this.sparkInstanced.instanceMatrix.needsUpdate = true;
    if (this.sparkInstanced.instanceColor) this.sparkInstanced.instanceColor.needsUpdate = true;
    this.scene.add(this.sparkInstanced);
  }

  spawnSparks(pos, colorHex, count = 6) {
    this.sparkTmpColor.setHex(colorHex).multiplyScalar(2.1);
    for (let i = 0; i < count; i++) {
      const idx = this.sparkCursor;
      const slot = this.sparkSlots[idx];
      this.sparkCursor = (this.sparkCursor + 1) % this.sparkPoolSize;

      const angle = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 2.8;
      slot.active = true;
      slot.pos.set(pos.x, Math.max(0.08, pos.y), pos.z);
      slot.vel.set(Math.cos(angle) * spd, 1.6 + Math.random() * 2.5, Math.sin(angle) * spd);
      slot.maxLife = 0.34 + Math.random() * 0.24;
      slot.life = slot.maxLife;
      this.sparkInstanced.setColorAt(idx, this.sparkTmpColor);
    }
    if (this.sparkInstanced.instanceColor) this.sparkInstanced.instanceColor.needsUpdate = true;
  }

  _initPhysics() {
    this.world = new CANNON.World({ gravity: new CANNON.Vec3(0, -40, 0) });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = false;

    const floorPhysMat = new CANNON.Material("floor");
    const wallPhysMat = new CANNON.Material("wall");
    this.physMatByKey = {};

    MATERIAL_KEYS.forEach((key) => {
      const p = getPhysicsProfile(key);
      const cm = new CANNON.Material(`die_${key}`);
      this.physMatByKey[key] = cm;

      this.world.addContactMaterial(
        new CANNON.ContactMaterial(cm, floorPhysMat, {
          friction: p.friction,
          restitution: p.restitution
        })
      );
      this.world.addContactMaterial(
        new CANNON.ContactMaterial(cm, wallPhysMat, {
          friction: p.friction * 0.65,
          restitution: Math.min(0.68, p.restitution + 0.14)
        })
      );
    });

    for (let i = 0; i < MATERIAL_KEYS.length; i++) {
      for (let j = i; j < MATERIAL_KEYS.length; j++) {
        const ki = MATERIAL_KEYS[i];
        const kj = MATERIAL_KEYS[j];
        const pi = getPhysicsProfile(ki);
        const pj = getPhysicsProfile(kj);
        this.world.addContactMaterial(
          new CANNON.ContactMaterial(this.physMatByKey[ki], this.physMatByKey[kj], {
            friction: (pi.friction + pj.friction) * 0.45,
            restitution: Math.min(0.62, (pi.restitution + pj.restitution) * 0.52 + 0.06)
          })
        );
      }
    }

    const floorBody = new CANNON.Body({ mass: 0, material: floorPhysMat });
    floorBody.addShape(new CANNON.Plane());
    floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    floorBody.isFloor = true;
    this.world.addBody(floorBody);

    const ceilBody = new CANNON.Body({ mass: 0, material: wallPhysMat });
    ceilBody.addShape(new CANNON.Plane());
    ceilBody.position.set(0, 5.8, 0);
    ceilBody.quaternion.setFromEuler(Math.PI / 2, 0, 0);
    this.world.addBody(ceilBody);

    const addWall = (x, z, w, d) => {
      const b = new CANNON.Body({ mass: 0, material: wallPhysMat });
      b.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, WALL_H * 4, d / 2)));
      b.position.set(x, WALL_H * 2, z);
      b.isWall = true;
      this.world.addBody(b);
    };
    addWall(0, -TRAY_D / 2 - 0.5, TRAY_W + 2, 1.0);
    addWall(0, TRAY_D / 2 + 0.5, TRAY_W + 2, 1.0);
    addWall(-TRAY_W / 2 - 0.5, 0, 1.0, TRAY_D + 2);
    addWall(TRAY_W / 2 + 0.5, 0, 1.0, TRAY_D + 2);
  }

  setChapter(chapter, runeLabel = "×1.5") {
    this.wake();
    if (!chapter) return;
    this.currentChapterId = chapter.id;
    this.runeLabelText = runeLabel;

    const maps = this._getChapterFeltMaps(chapter.id, runeLabel);
    const fStyle = this._getFrameStyle(chapter.id);

    this.scene.background.setHex(chapter.bgHex);
    this.world.gravity.set(0, chapter.gravity, 0);

    this.outerTableMat.map = this._getSurroundingTableTexture(chapter.id);
    this.outerTableMat.needsUpdate = true;

    this.floorMat.map = maps.map;
    this.floorMat.metalnessMap = maps.metalnessMap;
    this.floorMat.roughnessMap = maps.roughnessMap;
    this.floorMat.emissiveMap = maps.emissiveMap;
    this.floorMat.emissive.set(maps.emHex);
    this.floorMat.needsUpdate = true;

    this.frameMat.map = fStyle.map;
    this.frameMat.roughness = fStyle.rough;
    this.frameMat.metalness = fStyle.metal;
    this.frameMat.needsUpdate = true;

    this.cornerMat.color.setHex(fStyle.corner);
    this.cornerMat.emissive.setHex(fStyle.cornerEm);
    this.cornerMat.emissiveIntensity = fStyle.cornerEmI;

    this.keyLight.color.setHex(chapter.lightKey);
    this.torchLight.color.setHex(chapter.lightTorch);
    this.rimLight.color.setHex(chapter.lightRim);

    const [dr, dg, db] = chapter.dustColor;
    this.dustMat.color.setRGB(dr / 255, dg / 255, db / 255);
    this.dustRiseSpeed = chapter.dustRise || 0;
  }

  setGravity(g) {
    this.world.gravity.set(0, g, 0);
    this.wake();
  }

  setRuneRadiusScale(scale) {
    this.runeRadiusScale = scale;
    if (this.expandedRuneRingMat) {
      this.expandedRuneRingMat.opacity = scale > 1.05 ? 0.55 : 0;
    }
  }

  _bindEvents() {
    window.addEventListener("resize", () => this.handleResize());

    let pointerStart = null;
    this.renderer.domElement.addEventListener("pointerdown", (e) => {
      if (e.isPrimary === false) return;
      this.audio.unlock();
      if (!this.canInteract()) return;
      pointerStart = { x: e.clientX, y: e.clientY, t: performance.now() };
    });

    this.renderer.domElement.addEventListener("pointerup", (e) => {
      if (!pointerStart) return;
      const start = pointerStart;
      pointerStart = null;
      if (!this.canInteract()) return;

      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const dt = Math.max(30, performance.now() - start.t);
      const dist = Math.hypot(dx, dy);

      if (dist < 18) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.0;
        this.onSwipeThrow(Math.cos(a), Math.sin(a), 0.95);
      } else {
        const speed = Math.min(1.35, (dist / dt) * 1.25);
        this.onSwipeThrow(dx / dist, dy / dist, speed);
      }
    });

    this.renderer.domElement.addEventListener("pointercancel", () => {
      pointerStart = null;
    });
  }

  handleResize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setSize(w, h);
      if (this.bloomPass) this.bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
    this.wake();
    }

    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const needH = TRAY_D + 1.45;
    const needW = TRAY_W + 1.4;
    const distForH = needH / (2 * Math.tan(vFovRad / 2));
    const distForW = needW / (2 * Math.tan(vFovRad / 2) * this.camera.aspect);
    const dist = Math.max(distForH, distForW);

    this.baseCamPos.set(0, dist * 0.95, dist * 0.28);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0, 0, 0.1);
  }

  wake() {
    this.idleSeconds = 0;
    this.renderer.shadowMap.needsUpdate = true;
  }

  clearBadges() {
    this.labelsLayer.innerHTML = "";
  }

  pulseRune(amount = 1.1) {
    this.wake();
    this.runePulse = Math.max(this.runePulse, amount);
  }

  addShake(power = 0.14) {
    this.shakePower = Math.max(this.shakePower, power);
  }

  celebrateBurst() {
    this.wake();
    this.pulseRune(1.65);
    this.addShake(0.14);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 + Math.random() * 0.4;
      this.spawnSparks(new THREE.Vector3(Math.cos(a) * 1.25, 0.55, Math.sin(a) * 1.25), 0xffe074, 12);
    }
  }

  setDicePool(pool) {
    this.wake();
    this.clearBadges();
    this.diceList.forEach((d) => {
      disposeDynamicDie(d);
      this.scene.remove(d.mesh);
      this.world.removeBody(d.body);
    });
    this.diceList.length = 0;

    pool.forEach((cfg, idx) => {
      const { group, data, dynamicMeta } = createDieVisual(cfg.type, cfg.material);
      this.scene.add(group);

      const prof = getPhysicsProfile(cfg.material);
      const sizeMassMul = cfg.type === "d20" || cfg.type === "d64" ? 1.18 : cfg.type === "d36" ? 1.25 : 1.0;

      const body = new CANNON.Body({
        mass: prof.mass * sizeMassMul,
        shape: data.cannonShape,
        material: this.physMatByKey[cfg.material] || this.physMatByKey.wood,
        linearDamping: prof.linearDamping,
        angularDamping: prof.angularDamping
      });
      body.isDie = true;
      body.dieId = cfg.id;

      const cols = Math.min(pool.length, 4);
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const px = (col - (cols - 1) / 2) * 1.22 + (Math.random() - 0.5) * 0.18;
      const pz = (row - 0.5) * 1.22 + (Math.random() - 0.5) * 0.18;

      body.position.set(px, 1.6 + idx * 0.22, pz);
      body.quaternion.setFromEuler(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2
      );
      body.angularVelocity.set(
        (Math.random() - 0.5) * 7 * prof.spinMul,
        (Math.random() - 0.5) * 7 * prof.spinMul,
        (Math.random() - 0.5) * 7 * prof.spinMul
      );

      const die = {
        id: cfg.id,
        type: cfg.type,
        matKey: cfg.material,
        prof,
        mesh: group,
        body,
        data,
        dynamicMeta
      };

      body.addEventListener("collide", (e) => {
        const impact = Math.abs(e.contact.getImpactVelocityAlongNormal());
        if (impact < 1.15) return;

        const other = e.body;
        const isWall = !!(other && other.isWall);
        const isDieHit = !!(other && other.isDie);

        if (this.rollMode === "ROLL") {
          if (isWall && impact > 2.2) {
            this.wallHitCount++;
            this.wallHitDieIds.add(die.id);
          } else if (isDieHit && impact > 2.3 && die.id < other.dieId) {
            this.diceHitCount++;
          }
        }

        this.audio.playImpact(impact, die.matKey, isWall, die.prof.thudWeight);

        if (die.prof.thudWeight >= 0.7 && impact > 5.8) {
          this.addShake(Math.min(0.09, (impact - 4.5) * 0.011 * die.prof.thudWeight));
        }
        // Метеорит: при первом тяжёлом ударе создаёт гравитационный импульс к себе
        if (this.rollMode === "ROLL" && die.matKey === "meteor" && impact > 4.2 && !this.meteorPulsesDone.has(die.id)) {
          this.meteorPulsesDone.add(die.id);
          for (let k = 0; k < this.diceList.length; k++) {
            const otherDie = this.diceList[k];
            if (otherDie.id === die.id) continue;
            const dx = die.body.position.x - otherDie.body.position.x;
            const dz = die.body.position.z - otherDie.body.position.z;
            const dist = Math.hypot(dx, dz);
            if (dist > 0.65 && dist < 4.0) {
              const pull = 2.4 / Math.max(0.8, otherDie.prof.mass * 0.45);
              otherDie.body.velocity.x += (dx / dist) * pull;
              otherDie.body.velocity.z += (dz / dist) * pull;
            }
          }
          this.spawnSparks(die.body.position, 0xff7028, 12);
        }

        if (impact > 3.2) {
          const contactPt = e.contact.bi.position.vadd(e.contact.ri);
          const sparkHex =
            isWall && this.currentChapterId === 3
              ? 0xff7028
              : (MATERIAL_META[die.matKey] || MATERIAL_META.wood).sparkColor;
          this.spawnSparks(contactPt, sparkHex, impact > 6.8 ? 9 : 4);
        }
      });

      this.world.addBody(body);
      this.diceList.push(die);
    });

    this.isRolling = true;
    this.rollMode = "DROP";
    this.settleTimer = 0;
    this.rollElapsed = 0;
  }

  throwDice(dirX = 0, dirZ = -1, power = 1.0, isAuto = false) {
    this.wake();
    if (this.diceList.length === 0) return;
    this.audio.unlock();
    this.audio.playThrow(isAuto);
    this.clearBadges();
    this.pulseRune(0.8);

    this.wallHitCount = 0;
    this.diceHitCount = 0;
    this.wallHitDieIds.clear();
    this.meteorPulsesDone.clear();
    this.rollNonce += 1;

    const clampedPower = Math.max(0.65, Math.min(1.3, power));
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    const perpX = -nz;
    const perpZ = nx;

    const gravScale = this.currentChapterId === 6 ? 0.78 : 1.0;

    this.diceList.forEach((d, idx) => {
      const p = d.prof;
      // Восстанавливаем штатное затухание перед новым броском
      d.body.linearDamping = p.linearDamping;
      d.body.angularDamping = p.angularDamping;

      const lane = ((idx % 4) - 1.5) * 0.90;
      const row = Math.floor(idx / 4) * 0.90;

      const sx = -nx * (1.7 + row * 0.4) + perpX * lane + (Math.random() - 0.5) * 0.22;
      const sz = -nz * (2.0 + row * 0.4) + perpZ * lane + (Math.random() - 0.5) * 0.22;

      d.body.position.set(
        Math.max(-TRAY_W / 2 + 0.9, Math.min(TRAY_W / 2 - 0.9, sx)),
        1.65 + idx * 0.22 * p.throwLiftMul,
        Math.max(-TRAY_D / 2 + 0.95, Math.min(TRAY_D / 2 - 0.95, sz))
      );

      const toCenterX = -d.body.position.x * 1.25;
      const toCenterZ = -d.body.position.z * 1.25;

      d.body.velocity.set(
        (nx * 4.2 + toCenterX) * clampedPower * p.throwSpeedMul + (Math.random() - 0.5) * 2.2 * p.throwSpeedMul,
        (2.4 + Math.random() * 1.4) * p.throwLiftMul * gravScale,
        (nz * 4.2 + toCenterZ) * clampedPower * p.throwSpeedMul + (Math.random() - 0.5) * 2.2 * p.throwSpeedMul
      );
      d.body.angularVelocity.set(
        (Math.random() - 0.5) * 24 * p.spinMul,
        (Math.random() - 0.5) * 24 * p.spinMul,
        (Math.random() - 0.5) * 24 * p.spinMul
      );
    });

    this.isRolling = true;
    this.rollMode = "ROLL";
    this.settleTimer = 0;
    this.rollElapsed = 0;
  }

  showBadges(results) {
    this.wake();
    this.clearBadges();
    const rect = this.renderer.domElement.getBoundingClientRect();
    const items = [];

    results.forEach((r) => {
      this._projVec.copy(r.position);
      this._projVec.y += 0.68;
      this._projVec.project(this.camera);

      const sx = Math.max(30, Math.min(rect.width - 30, (this._projVec.x * 0.5 + 0.5) * rect.width));
      const sy = Math.max(22, Math.min(rect.height - 22, (-this._projVec.y * 0.5 + 0.5) * rect.height - 32));

      items.push({ x: sx, y: sy, r });
      if (r.isCrit) this.spawnSparks(r.position, 0xffe478, 14);
      else if (r.type === "d36" || r.type === "d64") this.spawnSparks(r.position, 0xc084fc, 11);
      else if (r.inRune) this.spawnSparks(r.position, 0x8be2ff, 8);
    });

    for (let iter = 0; iter < 5; iter++) {
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i];
          const b = items[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const wide = a.r.isCrit || b.r.isCrit || a.r.inRune || b.r.inRune || a.r.type === "d36" || a.r.type === "d64";
          const minX = wide ? 56 : 36;
          const minY = 24;
          if (Math.abs(dx) < minX && Math.abs(dy) < minY) {
            const pushX = (dx >= 0 ? 1 : -1) * (minX - Math.abs(dx)) * 0.42;
            const pushY = (dy >= 0 ? 1 : -1) * (minY - Math.abs(dy)) * 0.42;
            a.x = Math.max(30, Math.min(rect.width - 30, a.x - pushX));
            b.x = Math.max(30, Math.min(rect.width - 30, b.x + pushX));
            a.y = Math.max(20, Math.min(rect.height - 20, a.y - pushY));
            b.y = Math.max(20, Math.min(rect.height - 20, b.y + pushY));
          }
        }
      }
    }

    items.forEach(({ x, y, r }) => {
      const badge = document.createElement("div");
      let cls = "die-badge";
      if (r.isCrit) cls += " crit";
      else if (r.type === "d36" || r.type === "d64") cls += " hyper";
      else if (r.inRune) cls += " rune";
      else if (r.isFumble) cls += " fumble";

      badge.className = cls;
      badge.style.left = `${x}px`;
      badge.style.top = `${y}px`;

      const dimTag = r.type === "d36" ? `<span class="hyper-tag">4D</span>` : r.type === "d64" ? `<span class="hyper-tag">5D</span>` : "";
      const critTag = r.isCrit ? `<span class="crit-tag">КРИТ</span>` : "";
      const runeTag = r.inRune ? `<span class="rune-tag">✦</span>` : "";
      const fxTag = r.fxTag ? `<span class="fx-tag">${r.fxTag}</span>` : "";

      badge.innerHTML = `${dimTag}${critTag}${r.value}${runeTag}${fxTag}`;
      this.labelsLayer.appendChild(badge);
    });
  }

  _collectResults() {
    const activeRuneRadius = BASE_RUNE_RADIUS * this.runeRadiusScale;
    const diceResults = this.diceList.map((d) => {
      const res = readDieValue(d, this.rollNonce);
      const dist = Math.hypot(d.mesh.position.x, d.mesh.position.z);
      return {
        id: d.id,
        type: d.type,
        material: d.matKey,
        value: res.value,
        maxVal: res.maxVal,
        isCrit: res.value === res.maxVal,
        isFumble: res.value === 1,
        inRune: d.matKey === "aether" || d.matKey === "astral" || dist <= activeRuneRadius,
        wallHit: this.wallHitDieIds.has(d.id),
        position: d.mesh.position.clone()
      };
    });
    return {
      dice: diceResults,
      wallHits: this.wallHitCount,
      diceHits: this.diceHitCount
    };
  }

  _animate(now) {
    requestAnimationFrame(this._animate);
    if (document.hidden) return;

    const rawDt = (now - this.lastTime) / 1000;
    const dt = Math.min(rawDt, 0.05);
    this.lastTime = now;

    // Проверяем, есть ли активные искры или 4D/5D кубы
    let hasActiveSparks = false;
    for (let i = 0; i < this.sparkPoolSize; i++) {
      if (this.sparkSlots[i].active) { hasActiveSparks = true; break; }
    }
    let hasHyperDice = false;
    for (let i = 0; i < this.diceList.length; i++) {
      if (this.diceList[i].dynamicMeta) { hasHyperDice = true; break; }
    }

    const activeWork = this.isRolling || hasActiveSparks || this.shakePower > 0.002 || this.runePulse > 0.02;

    if (!activeWork) {
      this.idleSeconds += dt;
      // Термо-защита: в покое с 4D/5D рендерим 18 FPS, с обычными кубами — спим после 1.2 сек!
      const minInterval = hasHyperDice ? 55 : (this.idleSeconds > 1.2 ? 999999 : 66);
      if (now - this.lastRenderTime < minInterval) return;
    } else {
      this.idleSeconds = 0;
    }

    this.lastRenderTime = now;
    sharedShaderUniforms.uTime.value = now * 0.001;

    this.torchLight.intensity = 7.0 + Math.sin(now * 0.006) * 0.65;
    if (this.runePulse > 0) this.runePulse = Math.max(0, this.runePulse - dt * 1.6);
    if (this.floorMat) {
      this.floorMat.emissiveIntensity = 0.18 + Math.sin(now * 0.002) * 0.04 + this.runePulse * 0.92;
    }

    if (this.shakePower > 0.001) {
      this.camera.position.set(
        this.baseCamPos.x + (Math.random() - 0.5) * this.shakePower,
        this.baseCamPos.y + (Math.random() - 0.5) * this.shakePower * 0.6,
        this.baseCamPos.z + (Math.random() - 0.5) * this.shakePower
      );
      this.shakePower *= Math.pow(0.015, dt);
    } else if (this.shakePower > 0) {
      this.shakePower = 0;
      this.camera.position.copy(this.baseCamPos);
    }

    if (activeWork || this.idleSeconds < 1.2) {
      const posAttr = this.dustGeom.attributes.position;
      const t = now * 0.001;
      for (let i = 0; i < this.dustCount; i++) {
        const s = this.dustSeeds[i];
        if (this.dustRiseSpeed > 0) {
          s.by += dt * this.dustRiseSpeed * (0.7 + s.speed);
          if (s.by > 4.6) s.by = 0.35;
        }
        posAttr.setXYZ(
          i,
          s.bx + Math.sin(t * s.speed + s.phase) * 0.25,
          s.by + Math.cos(t * s.speed * 0.8 + s.phase) * 0.14,
          s.bz + Math.sin(t * s.speed * 0.6 + s.phase * 1.7) * 0.25
        );
      }
      posAttr.needsUpdate = true;
    }

    for (let i = 0; i < this.diceList.length; i++) {
      if (this.diceList[i].dynamicMeta) {
        updateDynamicDie(this.diceList[i], dt, now);
      }
    }

    if (this.isRolling && this.diceList.length > 0) {
      this.renderer.shadowMap.needsUpdate = true;

      // Особая физика материалов во время полёта:
      // 1) Эфир и Астрал получают настоящую лёгкость в первые 0.72 сек полёта, но гарантированно садятся!
      // 2) Кварц мягко притягивается к центру Круга Силы!
      for (let i = 0; i < this.diceList.length; i++) {
        const d = this.diceList[i];
        const p = d.prof;
        if (p.airLift > 0 && this.rollElapsed < 0.72 && d.body.position.y > 0.65) {
          d.body.applyForce(new CANNON.Vec3(0, p.airLift * d.body.mass, 0), d.body.position);
        }
        if (p.magnetPull > 0 && this.rollElapsed < 1.2) {
          const dist = Math.hypot(d.body.position.x, d.body.position.z);
          if (dist > 0.4 && dist < 3.4) {
            const fx = (-d.body.position.x / dist) * p.magnetPull * d.body.mass;
            const fz = (-d.body.position.z / dist) * p.magnetPull * d.body.mass;
            d.body.applyForce(new CANNON.Vec3(fx, 0, fz), d.body.position);
          }
        }
      }

      // Прогрессивное мягкое торможение после 1.25 сек — быстрый, сочный и чёткий темп без зависаний!
      if (this.rollElapsed > 1.25) {
        const extraDamp = Math.min(0.75, (this.rollElapsed - 1.25) * 0.42);
        for (let i = 0; i < this.diceList.length; i++) {
          const d = this.diceList[i];
          d.body.linearDamping = Math.min(0.82, d.prof.linearDamping + extraDamp);
          d.body.angularDamping = Math.min(0.85, d.prof.angularDamping + extraDamp);
        }
      }

      this.world.step(1 / 60, dt, 3);
      this.rollElapsed += dt;

      let allSlowAndGrounded = true;
      for (let i = 0; i < this.diceList.length; i++) {
        const d = this.diceList[i];
        if (d.body.position.y < -0.5) {
          d.body.position.set(0, 2.0, 0);
          d.body.velocity.set(0, 0, 0);
        }
        d.mesh.position.copy(d.body.position);
        d.mesh.quaternion.copy(d.body.quaternion);

        const grounded = d.body.position.y < 1.05;
        if (!grounded || d.body.velocity.length() > 0.095 || d.body.angularVelocity.length() > 0.12) {
          allSlowAndGrounded = false;
        }
      }

      const maxTimeout = 3.2;
      if (allSlowAndGrounded || this.rollElapsed > maxTimeout) {
        let nudged = false;
        if (this.rollElapsed < maxTimeout - 0.55) {
          for (let i = 0; i < this.diceList.length; i++) {
            const d = this.diceList[i];
            const res = readDieValue(d, this.rollNonce);
            if (res.alignment < 0.92) {
              d.body.velocity.set((Math.random() - 0.5) * 1.4, 1.3, (Math.random() - 0.5) * 1.4);
              d.body.angularVelocity.set(3, 3, 3);
              nudged = true;
            }
          }
        }

        if (nudged) {
          this.settleTimer = 0;
        } else {
          this.settleTimer += dt;
          if (this.settleTimer > 0.13 || this.rollElapsed > maxTimeout) {
            this.isRolling = false;
            for (let i = 0; i < this.diceList.length; i++) {
              const d = this.diceList[i];
              if (d.body.position.y > 0.92) {
                d.body.position.y = 0.56;
                d.mesh.position.copy(d.body.position);
              }
              d.body.velocity.set(0, 0, 0);
              d.body.angularVelocity.set(0, 0, 0);
            }
            this.renderer.shadowMap.needsUpdate = true;
            const finishedMode = this.rollMode;
            this.rollMode = "IDLE";
            if (finishedMode === "ROLL") {
              this.onRollComplete(this._collectResults());
            }
          }
        }
      } else {
        this.settleTimer = 0;
      }
    }

    let sparksChanged = false;
    for (let i = 0; i < this.sparkPoolSize; i++) {
      const s = this.sparkSlots[i];
      if (!s.active) continue;
      sparksChanged = true;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        this.sparkDummy.scale.setScalar(0);
        this.sparkDummy.updateMatrix();
        this.sparkInstanced.setMatrixAt(i, this.sparkDummy.matrix);
        continue;
      }
      s.vel.y -= 11.5 * dt;
      s.pos.addScaledVector(s.vel, dt);
      const ratio = s.life / s.maxLife;
      this.sparkDummy.position.copy(s.pos);
      this.sparkDummy.rotation.set(now * 0.01 + i, now * 0.012, 0);
      this.sparkDummy.scale.setScalar(0.35 + ratio * 0.95);
      this.sparkDummy.updateMatrix();
      this.sparkInstanced.setMatrixAt(i, this.sparkDummy.matrix);
    }
    if (sparksChanged) {
      this.sparkInstanced.instanceMatrix.needsUpdate = true;
    }

    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }
}
