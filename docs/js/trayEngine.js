import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import * as CANNON from "cannon-es";
import { REALMS, MATERIAL_META, MATERIAL_ORDER } from "./content.js?v=6";
import {
  createDieVisual,
  readDieValue,
  setMaxAnisotropy,
  getPhysicsProfile,
  sharedShaderUniforms,
  updateDynamicDie,
  disposeDynamicDie
} from "./diceFactory.js?v=6";

const TRAY_W = 5.4;
const TRAY_D = 7.4;
const WALL_H = 1.4;
export const BASE_RUNE_RADIUS = 1.6;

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
    this.runePulse = 0;
    this.shakePower = 0;
    this.currentRealmId = 1;
    this.runeRadiusScale = 1.0;

    // Реальные счётчики физических столкновений за текущий бросок
    this.wallHitCount = 0;
    this.diceHitCount = 0;
    this.wallHitDieIds = new Set();

    this.realmMapsCache = new Map();
    this.baseCamPos = new THREE.Vector3(0, 12, 3.6);
    this._projVec = new THREE.Vector3();

    this._initScene();
    this._initPostProcessing();
    this._initLighting();
    this._buildTray();
    this._initDust();
    this._initSparks();
    this._initPhysics();
    this._bindEvents();

    this.setRealm(REALMS[0]);
    this.handleResize();
    this.lastTime = performance.now();
    this._animate = this._animate.bind(this);
    requestAnimationFrame(this._animate);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x09080c);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance"
    });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
      const rt = new THREE.WebGLRenderTarget(
        Math.max(1, this.container.clientWidth),
        Math.max(1, this.container.clientHeight),
        {
          type: hasHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
          samples: isWebGL2 && hasHalfFloat ? 4 : 0
        }
      );
      this.composer = new EffectComposer(this.renderer, rt);
      this.composer.setPixelRatio(this.pixelRatio);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, this.container.clientWidth), Math.max(1, this.container.clientHeight)),
        0.48,
        0.42,
        1.04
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
    addHDRPanel(12, 1.1, [10.0, 9.2, 8.0], [-4, 12, 3]);
    addHDRPanel(6, 3.0, [7.8, 4.1, 1.5], [-9, 5, 5]);
    addHDRPanel(7, 2.8, [2.5, 4.5, 8.2], [8, 6, -6]);
    addHDRPanel(1.3, 1.3, [15.0, 14.0, 12.0], [2, 13, -3]);
    addHDRPanel(1.1, 1.1, [13.0, 10.5, 8.5], [-5, 10, -4]);

    const envRT = pmrem.fromScene(envScene, 0.016);
    pmrem.dispose();
    return envRT.texture;
  }

  _initLighting() {
    this.ambientLight = new THREE.AmbientLight(0xd9c8b4, 0.34);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0xffe7c2, 2.45);
    this.keyLight.position.set(3.6, 12.8, 4.0);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 26;
    this.keyLight.shadow.camera.left = -4.2;
    this.keyLight.shadow.camera.right = 4.2;
    this.keyLight.shadow.camera.top = 5.2;
    this.keyLight.shadow.camera.bottom = -5.2;
    this.keyLight.shadow.bias = -0.00055;
    this.keyLight.shadow.normalBias = 0.014;
    this.scene.add(this.keyLight);

    this.torchLight = new THREE.PointLight(0xff9a3d, 7.8, 17, 1.45);
    this.torchLight.position.set(-2.9, 4.5, 3.3);
    this.scene.add(this.torchLight);

    this.rimLight = new THREE.DirectionalLight(0x88b4ff, 1.05);
    this.rimLight.position.set(-5.0, 6.5, -5.0);
    this.scene.add(this.rimLight);
  }

  _getRealmFeltMaps(realmId) {
    if (this.realmMapsCache.has(realmId)) return this.realmMapsCache.get(realmId);

    const w = 512;
    const h = 704;
    const colC = document.createElement("canvas"); colC.width = w; colC.height = h;
    const ctx = colC.getContext("2d");
    const metC = document.createElement("canvas"); metC.width = w; metC.height = h;
    const mctx = metC.getContext("2d");
    const rghC = document.createElement("canvas"); rghC.width = w; rghC.height = h;
    const rctx = rghC.getContext("2d");
    const emC = document.createElement("canvas"); emC.width = w; emC.height = h;
    const ectx = emC.getContext("2d");

    const palettes = {
      1: { c0: "#232f40", c1: "#131922", c2: "#090c12", inlay: "rgba(232,190,96,0.55)", em: "#e0a93e", zone: "rgba(230,180,74,0.09)" },
      2: { c0: "#2e1b18", c1: "#1a1110", c2: "#0c0808", inlay: "rgba(255,148,66,0.62)", em: "#ff6e24", zone: "rgba(255,112,48,0.11)" },
      3: { c0: "#142936", c1: "#0c1824", c2: "#060b12", inlay: "rgba(104,230,255,0.58)", em: "#38bdf8", zone: "rgba(72,220,255,0.12)" },
      4: { c0: "#221438", c1: "#110a20", c2: "#070410", inlay: "rgba(208,144,255,0.68)", em: "#c084fc", zone: "rgba(192,132,252,0.14)" }
    };
    const pal = palettes[realmId] || palettes[1];

    const bg = ctx.createRadialGradient(w / 2, h / 2, 24, w / 2, h / 2, h * 0.62);
    bg.addColorStop(0, pal.c0);
    bg.addColorStop(0.55, pal.c1);
    bg.addColorStop(1, pal.c2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Внутренняя зона Рунного круга
    const zoneGlow = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 152);
    zoneGlow.addColorStop(0, pal.zone);
    zoneGlow.addColorStop(0.85, pal.zone);
    zoneGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = zoneGlow;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 152, 0, Math.PI * 2);
    ctx.fill();

    mctx.fillStyle = "#060606"; mctx.fillRect(0, 0, w, h);
    rctx.fillStyle = "#efefef"; rctx.fillRect(0, 0, w, h);
    ectx.fillStyle = "#000000"; ectx.fillRect(0, 0, w, h);

    // Зерно ткани/камня/звёзд
    for (let i = 0; i < 5500; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.09)";
      ctx.fillRect(x, y, 2, 2);
    }

    // В Астральном Разломе — тонкая перспективная сетка пространства
    if (realmId === 4) {
      ctx.strokeStyle = "rgba(168, 120, 255, 0.11)";
      ctx.lineWidth = 1;
      for (let gx = 44; gx < w - 40; gx += 36) {
        ctx.beginPath(); ctx.moveTo(gx, 32); ctx.lineTo(gx, h - 32); ctx.stroke();
      }
      for (let gy = 44; gy < h - 40; gy += 36) {
        ctx.beginPath(); ctx.moveTo(32, gy); ctx.lineTo(w - 32, gy); ctx.stroke();
      }
    }

    const drawInlay = (drawFn) => {
      ctx.save(); ctx.strokeStyle = pal.inlay; drawFn(ctx, 1); ctx.restore();
      mctx.save(); mctx.strokeStyle = "#f2f2f2"; drawFn(mctx, 1.1); mctx.restore();
      rctx.save(); rctx.strokeStyle = "#3c3c3c"; drawFn(rctx, 1.1); rctx.restore();
      ectx.save(); ectx.strokeStyle = pal.em; drawFn(ectx, 1.0); ectx.restore();
    };

    drawInlay((c, lwMul) => {
      c.lineWidth = (realmId === 2 ? 4.2 : 3.0) * lwMul;
      c.strokeRect(22, 22, w - 44, h - 44);
      c.lineWidth = 1.5 * lwMul;
      c.strokeRect(32, 32, w - 64, h - 64);

      c.translate(w / 2, h / 2);
      c.lineWidth = 2.4 * lwMul;
      [152, 136, 86].forEach((r) => {
        c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
      });

      const rays = realmId === 4 ? 12 : realmId === 3 ? 6 : 8;
      c.lineWidth = 1.6 * lwMul;
      for (let i = 0; i < rays; i++) {
        const a = (i * Math.PI * 2) / rays;
        c.beginPath();
        c.moveTo(Math.cos(a) * 28, Math.sin(a) * 28);
        c.lineTo(Math.cos(a) * 152, Math.sin(a) * 152);
        c.stroke();
      }

      c.beginPath();
      for (let i = 0; i <= rays; i++) {
        const a = (i * Math.PI * 2) / rays + Math.PI / rays;
        const x = Math.cos(a) * 136;
        const y = Math.sin(a) * 136;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();

      // Понятная надпись прямо в центре рунного круга
      c.save();
      c.fillStyle = "rgba(255, 240, 200, 0.42)";
      c.font = "700 22px Inter, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("×1.5+", 0, -6);
      c.font = "600 11px Inter, sans-serif";
      c.fillText("УРОН", 0, 14);
      c.restore();

      for (let i = 0; i < 36; i++) {
        const a = (i * Math.PI * 2) / 36;
        c.beginPath();
        c.moveTo(Math.cos(a) * 136, Math.sin(a) * 136);
        c.lineTo(Math.cos(a) * 152, Math.sin(a) * 152);
        c.stroke();
      }
    });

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
    this.realmMapsCache.set(realmId, pack);
    return pack;
  }

  _buildTray() {
    const trayGroup = new THREE.Group();
    const initMaps = this._getRealmFeltMaps(1);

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

    // Дополнительное тонкое светящееся кольцо (показывается, если активен Магнит Рун)
    const ringGeom = new THREE.RingGeometry(BASE_RUNE_RADIUS * 1.22, BASE_RUNE_RADIUS * 1.27, 64);
    this.expandedRuneRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.5, 1.5, 2.2),
      toneMapped: false,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    });
    this.expandedRuneRing = new THREE.Mesh(ringGeom, this.expandedRuneRingMat);
    this.expandedRuneRing.rotation.x = -Math.PI / 2;
    this.expandedRuneRing.position.y = 0.008;
    trayGroup.add(this.expandedRuneRing);

    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#3a2113";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 85; i++) {
      ctx.strokeStyle = i % 2 ? "rgba(18,9,4,0.45)" : "rgba(96,58,34,0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, i * 3.0);
      ctx.lineTo(256, i * 3.0 + Math.sin(i) * 5);
      ctx.stroke();
    }
    const wTex = new THREE.CanvasTexture(c);
    wTex.colorSpace = THREE.SRGBColorSpace;
    wTex.wrapS = wTex.wrapT = THREE.RepeatWrapping;
    wTex.anisotropy = this.maxAniso;
    this.woodFrameMat = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.48, metalness: 0.12 });

    const wallThick = 0.44;
    const wallH = 0.84;
    const topWall = new THREE.Mesh(new THREE.BoxGeometry(TRAY_W + wallThick * 2, wallH, wallThick), this.woodFrameMat);
    topWall.position.set(0, wallH / 2 - 0.05, -TRAY_D / 2 - wallThick / 2);
    topWall.castShadow = true;
    topWall.receiveShadow = true;

    const botWall = topWall.clone();
    botWall.position.z = TRAY_D / 2 + wallThick / 2;

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, TRAY_D), this.woodFrameMat);
    leftWall.position.set(-TRAY_W / 2 - wallThick / 2, wallH / 2 - 0.05, 0);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;

    const rightWall = leftWall.clone();
    rightWall.position.x = TRAY_W / 2 + wallThick / 2;
    trayGroup.add(topWall, botWall, leftWall, rightWall);

    this.brassMat = new THREE.MeshStandardMaterial({
      color: 0xe0b258,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.22,
      metalness: 0.96,
      envMapIntensity: 1.35
    });
    const cornerGeom = new THREE.BoxGeometry(0.58, wallH + 0.04, 0.58);
    const studGeom = new THREE.SphereGeometry(0.068, 12, 12);
    [
      [-TRAY_W / 2 - wallThick / 2, -TRAY_D / 2 - wallThick / 2],
      [TRAY_W / 2 + wallThick / 2, -TRAY_D / 2 - wallThick / 2],
      [-TRAY_W / 2 - wallThick / 2, TRAY_D / 2 + wallThick / 2],
      [TRAY_W / 2 + wallThick / 2, TRAY_D / 2 + wallThick / 2]
    ].forEach(([cx, cz]) => {
      const cap = new THREE.Mesh(cornerGeom, this.brassMat);
      cap.position.set(cx, wallH / 2 - 0.04, cz);
      cap.castShadow = true;
      trayGroup.add(cap);

      const stud = new THREE.Mesh(studGeom, this.brassMat);
      stud.position.set(cx, wallH - 0.005, cz);
      trayGroup.add(stud);
    });

    const trimGeomH = new THREE.BoxGeometry(TRAY_W + 0.08, 0.045, 0.055);
    const trimGeomV = new THREE.BoxGeometry(0.055, 0.045, TRAY_D + 0.08);
    const tTop = new THREE.Mesh(trimGeomH, this.brassMat);
    tTop.position.set(0, wallH - 0.04, -TRAY_D / 2 - 0.02);
    const tBot = tTop.clone();
    tBot.position.z = TRAY_D / 2 + 0.02;
    const tLeft = new THREE.Mesh(trimGeomV, this.brassMat);
    tLeft.position.set(-TRAY_W / 2 - 0.02, wallH - 0.04, 0);
    const tRight = tLeft.clone();
    tRight.position.x = TRAY_W / 2 + 0.02;
    trayGroup.add(tTop, tBot, tLeft, tRight);

    this.scene.add(trayGroup);
  }

  _initDust() {
    this.dustCount = 36;
    const positions = new Float32Array(this.dustCount * 3);
    this.dustSeeds = [];
    for (let i = 0; i < this.dustCount; i++) {
      const x = (Math.random() - 0.5) * (TRAY_W + 0.6);
      const y = 0.6 + Math.random() * 4.2;
      const z = (Math.random() - 0.5) * (TRAY_D + 0.6);
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.dustSeeds.push({
        bx: x,
        by: y,
        bz: z,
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
      size: 0.14,
      transparent: true,
      opacity: 0.65,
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
    this.sparkTmpColor.setHex(colorHex).multiplyScalar(2.2);
    for (let i = 0; i < count; i++) {
      const idx = this.sparkCursor;
      const slot = this.sparkSlots[idx];
      this.sparkCursor = (this.sparkCursor + 1) % this.sparkPoolSize;

      const angle = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 2.8;
      slot.active = true;
      slot.pos.set(pos.x, Math.max(0.08, pos.y), pos.z);
      slot.vel.set(Math.cos(angle) * spd, 1.6 + Math.random() * 2.6, Math.sin(angle) * spd);
      slot.maxLife = 0.36 + Math.random() * 0.26;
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

    // Индивидуальные физические материалы для каждого материала кости (вес, отскок, трение!)
    MATERIAL_ORDER.forEach((key) => {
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
          restitution: Math.min(0.76, p.restitution + 0.16)
        })
      );
    });

    // Парные контакты между разными материалами костей
    for (let i = 0; i < MATERIAL_ORDER.length; i++) {
      for (let j = i; j < MATERIAL_ORDER.length; j++) {
        const ki = MATERIAL_ORDER[i];
        const kj = MATERIAL_ORDER[j];
        const pi = getPhysicsProfile(ki);
        const pj = getPhysicsProfile(kj);
        this.world.addContactMaterial(
          new CANNON.ContactMaterial(this.physMatByKey[ki], this.physMatByKey[kj], {
            friction: (pi.friction + pj.friction) * 0.45,
            restitution: Math.min(0.7, (pi.restitution + pj.restitution) * 0.55 + 0.08)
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
    ceilBody.position.set(0, 6.2, 0);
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

  setRealm(realm) {
    if (!realm) return;
    this.currentRealmId = realm.id;
    const maps = this._getRealmFeltMaps(realm.id);

    this.scene.background.setHex(realm.bgHex);
    this.world.gravity.set(0, realm.gravity, 0);

    this.floorMat.map = maps.map;
    this.floorMat.metalnessMap = maps.metalnessMap;
    this.floorMat.roughnessMap = maps.roughnessMap;
    this.floorMat.emissiveMap = maps.emissiveMap;
    this.floorMat.emissive.set(maps.emHex);
    this.floorMat.needsUpdate = true;

    this.keyLight.color.setHex(realm.lightKey);
    this.torchLight.color.setHex(realm.lightTorch);
    this.rimLight.color.setHex(realm.lightRim);

    const [dr, dg, db] = realm.dustColor;
    this.dustMat.color.setRGB(dr / 255, dg / 255, db / 255);
    this.dustRiseSpeed = realm.dustRise || 0;

    // В Гномьей Кузне латунные бортики мягко тлеют жаром
    if (realm.id === 2) {
      this.brassMat.emissive.setHex(0xff5212);
      this.brassMat.emissiveIntensity = 0.55;
    } else if (realm.id === 4) {
      this.brassMat.emissive.setHex(0x7c3aed);
      this.brassMat.emissiveIntensity = 0.45;
    } else {
      this.brassMat.emissive.setHex(0x000000);
      this.brassMat.emissiveIntensity = 0;
    }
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
      if (this.bloomPass) this.bloomPass.resolution.set(w, h);
    }

    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const needH = TRAY_D + 1.3;
    const needW = TRAY_W + 1.2;
    const distForH = needH / (2 * Math.tan(vFovRad / 2));
    const distForW = needW / (2 * Math.tan(vFovRad / 2) * this.camera.aspect);
    const dist = Math.max(distForH, distForW);

    this.baseCamPos.set(0, dist * 0.94, dist * 0.27);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0, 0, 0.12);
  }

  clearBadges() {
    this.labelsLayer.innerHTML = "";
  }

  pulseRune(amount = 1.1) {
    this.runePulse = Math.max(this.runePulse, amount);
  }

  addShake(power = 0.14) {
    this.shakePower = Math.max(this.shakePower, power);
  }

  celebrateBurst() {
    this.pulseRune(1.65);
    this.addShake(0.14);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 + Math.random() * 0.4;
      this.spawnSparks(new THREE.Vector3(Math.cos(a) * 1.25, 0.55, Math.sin(a) * 1.25), 0xffe074, 12);
    }
  }

  setDicePool(pool) {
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
      const px = (col - (cols - 1) / 2) * 1.25 + (Math.random() - 0.5) * 0.2;
      const pz = (row - 0.5) * 1.25 + (Math.random() - 0.5) * 0.2;

      body.position.set(px, 1.8 + idx * 0.26, pz);
      body.quaternion.setFromEuler(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2
      );
      body.angularVelocity.set(
        (Math.random() - 0.5) * 8 * prof.spinMul,
        (Math.random() - 0.5) * 8 * prof.spinMul,
        (Math.random() - 0.5) * 8 * prof.spinMul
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

        // Регистрация физических событий для игровых механик (только при боевом броске)
        if (this.rollMode === "ROLL") {
          if (isWall && impact > 2.2) {
            this.wallHitCount++;
            this.wallHitDieIds.add(die.id);
          } else if (isDieHit && impact > 2.4 && die.id < other.dieId) {
            this.diceHitCount++;
          }
        }

        this.audio.playImpact(impact, die.matKey, isWall, die.prof.thudWeight);

        // Лёгкая микро-отдача камеры, когда тяжёлая Бронза или Обсидиан с размаху бьётся о стол
        if (die.prof.thudWeight >= 0.7 && impact > 5.8) {
          this.addShake(Math.min(0.095, (impact - 4.5) * 0.011 * die.prof.thudWeight));
        }

        if (impact > 3.2) {
          const contactPt = e.contact.bi.position.vadd(e.contact.ri);
          const sparkHex =
            isWall && this.currentRealmId === 2
              ? 0xff7028
              : (MATERIAL_META[die.matKey] || MATERIAL_META.wood).sparkColor;
          this.spawnSparks(contactPt, sparkHex, impact > 6.8 ? 10 : 4);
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
    if (this.diceList.length === 0) return;
    this.audio.unlock();
    this.audio.playThrow(isAuto);
    this.clearBadges();
    this.pulseRune(0.8);

    this.wallHitCount = 0;
    this.diceHitCount = 0;
    this.wallHitDieIds.clear();
    this.rollNonce += 1;

    const clampedPower = Math.max(0.65, Math.min(1.35, power));
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    const perpX = -nz;
    const perpZ = nx;

    // В Астральном Разломе чуть мягче вертикальный импульс из-за низкой гравитации
    const gravScale = this.currentRealmId === 4 ? 0.72 : 1.0;

    this.diceList.forEach((d, idx) => {
      const p = d.prof;
      const lane = ((idx % 4) - 1.5) * 0.92;
      const row = Math.floor(idx / 4) * 0.95;

      const sx = -nx * (1.85 + row * 0.45) + perpX * lane + (Math.random() - 0.5) * 0.24;
      const sz = -nz * (2.35 + row * 0.45) + perpZ * lane + (Math.random() - 0.5) * 0.24;

      d.body.position.set(
        Math.max(-TRAY_W / 2 + 0.9, Math.min(TRAY_W / 2 - 0.9, sx)),
        1.75 + idx * 0.26 * p.throwLiftMul,
        Math.max(-TRAY_D / 2 + 1.0, Math.min(TRAY_D / 2 - 1.0, sz))
      );

      const toCenterX = -d.body.position.x * 1.25;
      const toCenterZ = -d.body.position.z * 1.25;

      // Разный вес даёт разную дугу, инерцию и скорость вращения!
      d.body.velocity.set(
        (nx * 4.4 + toCenterX) * clampedPower * p.throwSpeedMul + (Math.random() - 0.5) * 2.5 * p.throwSpeedMul,
        (2.7 + Math.random() * 1.7) * p.throwLiftMul * gravScale,
        (nz * 4.4 + toCenterZ) * clampedPower * p.throwSpeedMul + (Math.random() - 0.5) * 2.5 * p.throwSpeedMul
      );
      d.body.angularVelocity.set(
        (Math.random() - 0.5) * 26 * p.spinMul,
        (Math.random() - 0.5) * 26 * p.spinMul,
        (Math.random() - 0.5) * 26 * p.spinMul
      );
    });

    this.isRolling = true;
    this.rollMode = "ROLL";
    this.settleTimer = 0;
    this.rollElapsed = 0;
  }

  showBadges(results) {
    this.clearBadges();
    const rect = this.renderer.domElement.getBoundingClientRect();
    const items = [];

    results.forEach((r) => {
      this._projVec.copy(r.position);
      this._projVec.y += 0.68;
      this._projVec.project(this.camera);

      const sx = Math.max(30, Math.min(rect.width - 30, (this._projVec.x * 0.5 + 0.5) * rect.width));
      const sy = Math.max(24, Math.min(rect.height - 24, (-this._projVec.y * 0.5 + 0.5) * rect.height - 34));

      items.push({ x: sx, y: sy, r });
      if (r.isCrit) {
        this.spawnSparks(r.position, 0xffe478, 15);
      } else if (r.type === "d36" || r.type === "d64") {
        this.spawnSparks(r.position, 0xc084fc, 12);
      } else if (r.inRune) {
        this.spawnSparks(r.position, 0x8be2ff, 8);
      }
    });

    for (let iter = 0; iter < 5; iter++) {
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i];
          const b = items[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const wide = a.r.isCrit || b.r.isCrit || a.r.inRune || b.r.inRune || a.r.type === "d36" || a.r.type === "d64";
          const minX = wide ? 60 : 38;
          const minY = 26;
          if (Math.abs(dx) < minX && Math.abs(dy) < minY) {
            const pushX = (dx >= 0 ? 1 : -1) * (minX - Math.abs(dx)) * 0.42;
            const pushY = (dy >= 0 ? 1 : -1) * (minY - Math.abs(dy)) * 0.42;
            a.x = Math.max(30, Math.min(rect.width - 30, a.x - pushX));
            b.x = Math.max(30, Math.min(rect.width - 30, b.x + pushX));
            a.y = Math.max(22, Math.min(rect.height - 22, a.y - pushY));
            b.y = Math.max(22, Math.min(rect.height - 22, b.y + pushY));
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
      else if (r.isFumble && !r.blessedOne) cls += " fumble";

      badge.className = cls;
      badge.style.left = `${x}px`;
      badge.style.top = `${y}px`;

      const dimTag = r.type === "d36" ? `<span class="hyper-tag">4D</span>` : r.type === "d64" ? `<span class="hyper-tag">5D</span>` : "";
      const critTag = r.isCrit ? `<span class="crit-tag">КРИТ</span>` : "";
      const runeTag = r.inRune ? `<span class="rune-tag">✦</span>` : "";
      const heatTag = r.wallHeated ? `<span class="heat-tag">🔥</span>` : "";

      badge.innerHTML = `${dimTag}${critTag}${r.value}${runeTag}${heatTag}`;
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
        inRune: d.matKey === "aether" || dist <= activeRuneRadius,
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
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    sharedShaderUniforms.uTime.value = now * 0.001;

    this.torchLight.intensity = 7.4 + Math.sin(now * 0.007) * 0.75 + Math.sin(now * 0.019) * 0.35;
    if (this.runePulse > 0) this.runePulse = Math.max(0, this.runePulse - dt * 1.4);
    if (this.floorMat) {
      this.floorMat.emissiveIntensity = 0.18 + Math.sin(now * 0.002) * 0.05 + this.runePulse * 0.92;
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

    // Анимация пылинок / искр кузни / звёзд разлома
    const posAttr = this.dustGeom.attributes.position;
    const t = now * 0.001;
    for (let i = 0; i < this.dustCount; i++) {
      const s = this.dustSeeds[i];
      if (this.dustRiseSpeed > 0) {
        s.by += dt * this.dustRiseSpeed * (0.7 + s.speed);
        if (s.by > 4.9) s.by = 0.35;
      }
      posAttr.setXYZ(
        i,
        s.bx + Math.sin(t * s.speed + s.phase) * 0.25,
        s.by + Math.cos(t * s.speed * 0.8 + s.phase) * 0.14,
        s.bz + Math.sin(t * s.speed * 0.6 + s.phase * 1.7) * 0.25
      );
    }
    posAttr.needsUpdate = true;

    // Обновление 4D/5D проекций даже в покое
    for (let i = 0; i < this.diceList.length; i++) {
      if (this.diceList[i].dynamicMeta) {
        updateDynamicDie(this.diceList[i], dt, now);
      }
    }

    // Физика
    if (this.isRolling && this.diceList.length > 0) {
      // Эфирные кости ощущаются невесомо-парящими за счёт лёгкой подъёмной силы в воздухе
      for (let i = 0; i < this.diceList.length; i++) {
        const d = this.diceList[i];
        if (d.prof.buoyancy > 0 && d.body.position.y > 0.62) {
          d.body.applyForce(new CANNON.Vec3(0, d.prof.buoyancy * d.body.mass, 0), d.body.position);
        }
      }

      this.world.step(1 / 60, dt, 3);
      this.rollElapsed += dt;

      let allSlow = true;
      for (let i = 0; i < this.diceList.length; i++) {
        const d = this.diceList[i];
        if (d.body.position.y < -1) {
          d.body.position.set(0, 3.0, 0);
          d.body.velocity.set(0, 0, 0);
        }
        d.mesh.position.copy(d.body.position);
        d.mesh.quaternion.copy(d.body.quaternion);

        if (d.body.velocity.length() > 0.08 || d.body.angularVelocity.length() > 0.11) {
          allSlow = false;
        }
      }

      const maxTimeout = this.currentRealmId === 4 ? 5.2 : 4.2;
      if (allSlow || this.rollElapsed > maxTimeout) {
        let nudged = false;
        if (this.rollElapsed < maxTimeout - 0.6) {
          for (let i = 0; i < this.diceList.length; i++) {
            const d = this.diceList[i];
            const res = readDieValue(d, this.rollNonce);
            if (res.alignment < 0.92) {
              d.body.velocity.set((Math.random() - 0.5) * 1.4, 1.5, (Math.random() - 0.5) * 1.4);
              d.body.angularVelocity.set(3, 3, 3);
              nudged = true;
            }
          }
        }

        if (nudged) {
          this.settleTimer = 0;
        } else {
          this.settleTimer += dt;
          if (this.settleTimer > 0.16 || this.rollElapsed > maxTimeout) {
            this.isRolling = false;
            for (let i = 0; i < this.diceList.length; i++) {
              this.diceList[i].body.velocity.set(0, 0, 0);
              this.diceList[i].body.angularVelocity.set(0, 0, 0);
            }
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

    // Пул искр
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
