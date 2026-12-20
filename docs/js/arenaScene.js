import * as THREE from "three";
import * as CANNON from "cannon-es";
import { ACTS, MATERIAL_META, MATERIAL_KEYS } from "./content.js?v=13";
import {
  createDieVisual,
  readDieValue,
  setMaxAnisotropy,
  getPhysicsProfile,
  sharedShaderUniforms,
  updateDynamicDie,
  disposeDynamicDie
} from "./diceFactory.js?v=13";

// Невидимые физические границы каменного пола перед монстром (без деревянного подноса!)
const ARENA_W = 5.6;
const ARENA_D = 4.6;
const WALL_H = 3.2;
export const BASE_RUNE_RADIUS = 1.42;

export class ArenaScene3D {
  constructor({
    container,
    labelsLayer,
    audio,
    canRoll,
    canPickDie,
    onDiePointerDown,
    onSwipeThrow,
    onRollComplete,
    onSingleRerollComplete
  }) {
    this.container = container;
    this.labelsLayer = labelsLayer;
    this.audio = audio;
    this.canRoll = canRoll || (() => true);
    this.canPickDie = canPickDie || (() => false);
    this.onDiePointerDown = onDiePointerDown || (() => {});
    this.onSwipeThrow = onSwipeThrow || (() => {});
    this.onRollComplete = onRollComplete || (() => {});
    this.onSingleRerollComplete = onSingleRerollComplete || (() => {});
    this.selectedDieId = null;
    this.raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();

    this.diceList = [];
    this.isRolling = false;
    this.rollMode = "IDLE"; // "IDLE" | "DROP" | "ROLL" | "SINGLE"
    this.singleRerollDieId = null;
    this.settleTimer = 0;
    this.rollElapsed = 0;
    this.rollNonce = 1;
    this.runePulse = 0;
    this.shakePower = 0;
    this.runeRadiusScale = 1.0;
    this.currentActId = 1;

    this.idleSeconds = 0;
    this.lastRenderTime = 0;
    this.visible = true;

    this.baseCamPos = new THREE.Vector3(0, 7.6, 5.4);
    this.lookTarget = new THREE.Vector3(0, 0, -0.35);
    this._projVec = new THREE.Vector3();

    this._initScene();
    this._initLighting();
    this._buildFloorAndRune();
    this._initSparks();
    this._initPhysics();
    this._bindEvents();

    this.setAct(ACTS[0]);
    this.handleResize();
    this.lastTime = performance.now();
    this._animate = this._animate.bind(this);
    requestAnimationFrame(this._animate);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    // Прозрачный фон — сквозь WebGL видна монолитная готическая арена и её каменные плиты!
    this.scene.background = null;

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.maxAniso = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
    setMaxAnisotropy(this.maxAniso);
    this.container.appendChild(this.renderer.domElement);

    this.scene.environment = this._buildHDREnvMap();
  }

  _buildHDREnvMap() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0d0a12);

    const addHDRPanel = (w, h, rgb, pos) => {
      const col = new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]);
      const mat = new THREE.MeshBasicMaterial({ color: col, toneMapped: false, side: THREE.DoubleSide });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.position.set(pos[0], pos[1], pos[2]);
      m.lookAt(0, 0, 0);
      envScene.add(m);
    };

    addHDRPanel(14, 4.5, [3.8, 3.0, 2.1], [4, 11, 5]);
    addHDRPanel(12, 1.2, [9.5, 8.8, 7.8], [-4, 12, 3]);
    addHDRPanel(6, 3.2, [7.6, 4.2, 1.6], [-9, 5, 5]);
    addHDRPanel(7, 2.8, [2.4, 4.4, 8.0], [8, 6, -6]);
    addHDRPanel(1.3, 1.3, [14.0, 13.0, 11.0], [2, 13, -3]);

    const envRT = pmrem.fromScene(envScene, 0.018);
    pmrem.dispose();
    return envRT.texture;
  }

  _initLighting() {
    this.ambientLight = new THREE.AmbientLight(0xd9c8b4, 0.50);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0xffe7c2, 2.5);
    this.keyLight.position.set(3.2, 12.0, 4.2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 24;
    this.keyLight.shadow.camera.left = -4.2;
    this.keyLight.shadow.camera.right = 4.2;
    this.keyLight.shadow.camera.top = 4.0;
    this.keyLight.shadow.camera.bottom = -4.0;
    this.keyLight.shadow.bias = -0.0006;
    this.keyLight.shadow.normalBias = 0.016;
    this.scene.add(this.keyLight);

    this.torchLight = new THREE.PointLight(0xff9a3d, 6.8, 18, 1.45);
    this.torchLight.position.set(-2.8, 4.2, 2.6);
    this.scene.add(this.torchLight);

    this.rimLight = new THREE.DirectionalLight(0x88b4ff, 1.05);
    this.rimLight.position.set(-4.5, 6.5, -5.0);
    this.scene.add(this.rimLight);
  }

  _createRuneCircleTexture(accentHex = "#e2b258") {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = size; c.height = size;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2, cy = size / 2;
    // Мягкое свечение в центре каменного пола
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 224);
    g.addColorStop(0, `${accentHex}2a`);
    g.addColorStop(0.75, `${accentHex}16`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, 224, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 214, 0, Math.PI * 2); ctx.stroke();

    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 194, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 2); ctx.stroke();

    // Гравюрные деления и 8-лучевая звезда
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI * 2) / 36;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 194, Math.sin(a) * 194);
      ctx.lineTo(Math.cos(a) * 214, Math.sin(a) * 214);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 64, Math.sin(a) * 64);
      ctx.lineTo(Math.cos(a) * 194, Math.sin(a) * 194);
      ctx.stroke();
    }

    // Понятная подпись «+1 ФОКУС»
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = "#fff3d6";
    ctx.font = "700 28px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("+1 ФОКУС", 0, -4);
    ctx.font = "600 15px Inter, sans-serif";
    ctx.globalAlpha = 0.56;
    ctx.fillText("КРУГ СИЛЫ", 0, 24);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAniso;
    return tex;
  }

  _buildFloorAndRune() {
    // 1. Невидимый пол-приёмник настоящих мягких теней от кубиков прямо на 2D-плиты арены!
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.48 });
    const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), shadowMat);
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.receiveShadow = true;
    this.scene.add(shadowFloor);

    // 2. Вписанный на плиты светящийся Рунный Круг Силы
    this.runeMat = new THREE.MeshBasicMaterial({
      map: this._createRuneCircleTexture("#e2b258"),
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.runeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(BASE_RUNE_RADIUS * 2.15, BASE_RUNE_RADIUS * 2.15),
      this.runeMat
    );
    this.runeMesh.rotation.x = -Math.PI / 2;
    this.runeMesh.position.set(0, 0.012, 0.12);
    this.scene.add(this.runeMesh);

    // 3. Светящееся золотое кольцо выделения под выбранным кубиком (0 FPS в покое!)
    this.selectRingMat = new THREE.MeshBasicMaterial({
      map: this._createSelectRingTexture(),
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.selectRingMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.58, 1.58),
      this.selectRingMat
    );
    this.selectRingMesh.rotation.x = -Math.PI / 2;
    this.selectRingMesh.position.set(0, 0.026, 0);
    this.selectRingMesh.visible = false;
    this.scene.add(this.selectRingMesh);
  }

  _createSelectRingTexture() {
    const size = 256;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    const cx = size / 2;

    const glow = ctx.createRadialGradient(cx, cx, 42, cx, cx, 122);
    glow.addColorStop(0, "rgba(255, 224, 102, 0.0)");
    glow.addColorStop(0.45, "rgba(255, 214, 74, 0.34)");
    glow.addColorStop(0.68, "rgba(255, 238, 150, 0.88)");
    glow.addColorStop(0.82, "rgba(255, 196, 48, 0.28)");
    glow.addColorStop(1, "rgba(255, 180, 32, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = "#fff5b8";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cx, 84, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(253, 224, 71, 0.72)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cx, 98, 0, Math.PI * 2);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _initSparks() {
    this.sparkPoolSize = 72;
    const geom = new THREE.OctahedronGeometry(0.042, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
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
      this.sparkSlots.push({ active: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, maxLife: 0.5 });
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
    this.wake();
    this.sparkTmpColor.setHex(colorHex);
    for (let i = 0; i < count; i++) {
      const idx = this.sparkCursor;
      const slot = this.sparkSlots[idx];
      this.sparkCursor = (this.sparkCursor + 1) % this.sparkPoolSize;

      const angle = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 2.6;
      slot.active = true;
      slot.pos.set(pos.x, Math.max(0.08, pos.y), pos.z);
      slot.vel.set(Math.cos(angle) * spd, 1.5 + Math.random() * 2.4, Math.sin(angle) * spd);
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
        new CANNON.ContactMaterial(cm, floorPhysMat, { friction: p.friction, restitution: p.restitution })
      );
      this.world.addContactMaterial(
        new CANNON.ContactMaterial(cm, wallPhysMat, { friction: p.friction * 0.65, restitution: Math.min(0.65, p.restitution + 0.12) })
      );
    });

    for (let i = 0; i < MATERIAL_KEYS.length; i++) {
      for (let j = i; j < MATERIAL_KEYS.length; j++) {
        const ki = MATERIAL_KEYS[i], kj = MATERIAL_KEYS[j];
        const pi = getPhysicsProfile(ki), pj = getPhysicsProfile(kj);
        this.world.addContactMaterial(
          new CANNON.ContactMaterial(this.physMatByKey[ki], this.physMatByKey[kj], {
            friction: (pi.friction + pj.friction) * 0.45,
            restitution: Math.min(0.60, (pi.restitution + pj.restitution) * 0.5 + 0.06)
          })
        );
      }
    }

    const floorBody = new CANNON.Body({ mass: 0, material: floorPhysMat });
    floorBody.addShape(new CANNON.Plane());
    floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(floorBody);

    const ceilBody = new CANNON.Body({ mass: 0, material: wallPhysMat });
    ceilBody.addShape(new CANNON.Plane());
    ceilBody.position.set(0, 5.2, 0);
    ceilBody.quaternion.setFromEuler(Math.PI / 2, 0, 0);
    this.world.addBody(ceilBody);

    const addWall = (x, z, w, d) => {
      const b = new CANNON.Body({ mass: 0, material: wallPhysMat });
      b.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, WALL_H * 2, d / 2)));
      b.position.set(x, WALL_H, z);
      b.isWall = true;
      this.world.addBody(b);
    };
    addWall(0, -ARENA_D / 2 - 0.5, ARENA_W + 2, 1.0);
    addWall(0, ARENA_D / 2 + 0.5, ARENA_W + 2, 1.0);
    addWall(-ARENA_W / 2 - 0.5, 0, 1.0, ARENA_D + 2);
    addWall(ARENA_W / 2 + 0.5, 0, 1.0, ARENA_D + 2);
  }

  setVisible(flag) {
    this.visible = !!flag;
    this.container.style.visibility = this.visible ? "visible" : "hidden";
    if (!this.visible) this.clearBadges();
    else this.wake();
  }

  wake() {
    this.idleSeconds = 0;
    this.renderer.shadowMap.needsUpdate = true;
  }

  setAct(act) {
    if (!act) return;
    this.currentActId = act.id;
    this.world.gravity.set(0, act.gravity || -40, 0);
    this.keyLight.color.setHex(act.lightKey);
    this.torchLight.color.setHex(act.lightTorch);
    this.rimLight.color.setHex(act.lightRim);
    if (this.runeMat.map) this.runeMat.map.dispose();
    this.runeMat.map = this._createRuneCircleTexture(act.accent || "#e2b258");
    this.runeMat.needsUpdate = true;
    this.wake();
  }

  setGravity(g) {
    this.world.gravity.set(0, g, 0);
    this.wake();
  }

  setRuneRadiusScale(scale) {
    this.runeRadiusScale = scale;
    this.runeMesh.scale.setScalar(scale);
    this.wake();
  }

  _bindEvents() {
    window.addEventListener("resize", () => this.handleResize());

    let pointerStart = null;
    this.renderer.domElement.addEventListener("pointerdown", (e) => {
      if (e.isPrimary === false || !this.visible) return;
      this.audio.unlock();
      if (this.canRoll()) {
        pointerStart = { x: e.clientX, y: e.clientY, t: performance.now() };
        return;
      }
      if (this.canPickDie()) {
        const hitDieId = this.pickDieAtClientPoint(e.clientX, e.clientY);
        if (hitDieId !== null) {
          this.onDiePointerDown(hitDieId, e);
        }
      }
    });

    this.renderer.domElement.addEventListener("pointerup", (e) => {
      if (!pointerStart) return;
      const start = pointerStart;
      pointerStart = null;
      if (!this.canRoll()) return;

      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const dt = Math.max(30, performance.now() - start.t);
      const dist = Math.hypot(dx, dy);

      if (dist < 18) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
        this.onSwipeThrow(Math.cos(a), Math.sin(a), 0.95);
      } else {
        const speed = Math.min(1.3, (dist / dt) * 1.2);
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

    // Перспективный ракурс ~48°, чтобы кубики лежали прямо на каменном полу перед врагом!
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const needW = ARENA_W + 1.0;
    const needH = (ARENA_D + 0.8) * 0.80;
    const distW = needW / (2 * Math.tan(vFovRad / 2) * this.camera.aspect);
    const distH = needH / (2 * Math.tan(vFovRad / 2));
    const dist = Math.max(7.4, distW, distH);

    this.baseCamPos.set(0, dist * 0.78, dist * 0.62);
    this.lookTarget.set(0, -0.05, -0.15);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.lookTarget);
    this.wake();
  }

  clearBadges() {
    this.labelsLayer.innerHTML = "";
  }

  pickDieAtClientPoint(clientX, clientY) {
    if (!this.visible || this.isRolling || this.diceList.length === 0) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    this._ndc.set((lx / rect.width) * 2 - 1, -(ly / rect.height) * 2 + 1);

    const activeDice = this.diceList.filter((d) => !d.used && d.mesh.visible);
    if (activeDice.length === 0) return null;

    // 1. Точный 3D Raycast по самим граням кубика
    this.raycaster.setFromCamera(this._ndc, this.camera);
    const hits = this.raycaster.intersectObjects(activeDice.map((d) => d.mesh), true);
    if (hits.length > 0) {
      let obj = hits[0].object;
      while (obj) {
        const matched = activeDice.find((d) => d.mesh === obj);
        if (matched) return matched.id;
        obj = obj.parent;
      }
    }

    // 2. Комфортный экранный запас для пальца (учитывает и сам куб, и его цифру над ним)
    let bestId = null;
    let bestDist = 48;
    for (const d of activeDice) {
      this._projVec.copy(d.mesh.position);
      this._projVec.project(this.camera);
      const sx = (this._projVec.x * 0.5 + 0.5) * rect.width;
      const sy = (-this._projVec.y * 0.5 + 0.5) * rect.height;

      this._projVec.copy(d.mesh.position);
      this._projVec.y += 0.65;
      this._projVec.project(this.camera);
      const bx = Math.max(28, Math.min(rect.width - 28, (this._projVec.x * 0.5 + 0.5) * rect.width));
      const by = Math.max(18, Math.min(rect.height - 18, (-this._projVec.y * 0.5 + 0.5) * rect.height - 22));

      const dist = Math.min(Math.hypot(lx - sx, ly - sy), Math.hypot(lx - bx, ly - by));
      if (dist < bestDist) {
        bestDist = dist;
        bestId = d.id;
      }
    }
    return bestId;
  }

  setSelectedDie(dieId) {
    this.selectedDieId = dieId;
    const d = dieId !== null && dieId !== undefined
      ? this.diceList.find((x) => x.id === dieId && !x.used && x.mesh.visible)
      : null;

    if (this.selectRingMesh) {
      if (d && !this.isRolling) {
        this.selectRingMesh.position.set(d.mesh.position.x, 0.026, d.mesh.position.z);
        const s = d.type === "d36" ? 1.24 : d.type === "d20" ? 1.12 : 1.0;
        this.selectRingMesh.scale.set(s, s, 1);
        this.selectRingMesh.visible = true;
      } else {
        this.selectRingMesh.visible = false;
      }
    }

    const badges = this.labelsLayer.querySelectorAll(".die-badge");
    badges.forEach((b) => {
      b.classList.toggle("selected", dieId !== null && Number(b.dataset.dieId) === dieId);
    });
    this.wake();
  }

  pulseRune(amount = 1.0) {
    this.runePulse = Math.max(this.runePulse, amount);
    this.wake();
  }

  addShake(power = 0.14) {
    this.shakePower = Math.max(this.shakePower, power);
    this.wake();
  }

  celebrateBurst() {
    this.pulseRune(1.5);
    this.addShake(0.12);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.random() * 0.4;
      this.spawnSparks(new THREE.Vector3(Math.cos(a) * 1.1, 0.5, Math.sin(a) * 1.1), 0xffe074, 10);
    }
  }

  setDicePool(pool) {
    this.wake();
    this.clearBadges();
    this.setSelectedDie(null);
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
      const sizeMassMul = cfg.type === "d20" ? 1.15 : cfg.type === "d36" ? 1.25 : 1.0;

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
      const px = (col - (cols - 1) / 2) * 1.25;
      const pz = (row - 0.3) * 1.15;

      body.position.set(px, 1.35 + idx * 0.18, pz);
      body.quaternion.setFromEuler(Math.random() * 6, Math.random() * 6, Math.random() * 6);

      const die = {
        id: cfg.id,
        type: cfg.type,
        matKey: cfg.material,
        prof,
        mesh: group,
        body,
        data,
        dynamicMeta,
        used: false
      };

      body.addEventListener("collide", (e) => {
        const impact = Math.abs(e.contact.getImpactVelocityAlongNormal());
        if (impact < 1.2) return;
        const isWall = !!(e.body && e.body.isWall);
        this.audio.playImpact(impact, die.matKey, isWall, die.prof.thudWeight);
        if (die.prof.thudWeight >= 0.7 && impact > 5.8) {
          this.addShake(Math.min(0.08, (impact - 4.5) * 0.01 * die.prof.thudWeight));
        }
        if (impact > 3.2) {
          const contactPt = e.contact.bi.position.vadd(e.contact.ri);
          this.spawnSparks(contactPt, (MATERIAL_META[die.matKey] || MATERIAL_META.wood).sparkColor, impact > 6.5 ? 8 : 4);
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

  markDieUsed(dieId, isUsed) {
    const d = this.diceList.find((x) => x.id === dieId);
    if (!d) return;
    d.used = isUsed;
    d.mesh.visible = !isUsed;
    this.wake();
  }

  resetAllUsed() {
    this.diceList.forEach((d) => {
      d.used = false;
      d.mesh.visible = true;
    });
    this.wake();
  }

  throwAll(dirX = 0, dirZ = -1, power = 1.0) {
    if (this.diceList.length === 0) return;
    this.wake();
    this.audio.unlock();
    this.audio.playThrow();
    this.clearBadges();
    this.setSelectedDie(null);
    this.resetAllUsed();
    this.pulseRune(0.85);
    this.rollNonce += 1;

    const clampedPower = Math.max(0.65, Math.min(1.25, power));
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    const perpX = -nz;
    const perpZ = nx;

    this.diceList.forEach((d, idx) => {
      const p = d.prof;
      d.body.linearDamping = p.linearDamping;
      d.body.angularDamping = p.angularDamping;

      const lane = ((idx % 3) - 1) * 1.15;
      const row = Math.floor(idx / 3) * 0.85;
      // Бросаем снизу экрана вперёд — прямо к ногам монстра!
      const sx = Math.max(-ARENA_W / 2 + 0.85, Math.min(ARENA_W / 2 - 0.85, lane + (Math.random() - 0.5) * 0.25));
      const sz = Math.max(-ARENA_D / 2 + 0.85, Math.min(ARENA_D / 2 - 0.7, 1.45 - row * 0.4));

      d.body.position.set(sx, 1.45 + idx * 0.20, sz);
      d.body.velocity.set(
        (nx * 2.8 - sx * 0.8) * clampedPower * p.throwSpeedMul + (Math.random() - 0.5) * 2.0,
        (2.2 + Math.random() * 1.2) * p.throwLiftMul,
        (nz * 3.8 - 1.2) * clampedPower * p.throwSpeedMul + (Math.random() - 0.5) * 1.6
      );
      d.body.angularVelocity.set(
        (Math.random() - 0.5) * 24 * p.spinMul,
        (Math.random() - 0.5) * 24 * p.spinMul,
        (Math.random() - 0.5) * 24 * p.spinMul
      );
    });

    this.isRolling = true;
    this.rollMode = "ROLL";
    this.singleRerollDieId = null;
    this.settleTimer = 0;
    this.rollElapsed = 0;
  }

  rerollSingleDie(dieId) {
    const d = this.diceList.find((x) => x.id === dieId);
    if (!d) return false;
    this.wake();
    this.audio.playThrow();
    this.setSelectedDie(null);
    d.mesh.visible = true;
    d.used = false;
    this.rollNonce += 1;

    const p = d.prof;
    d.body.linearDamping = p.linearDamping;
    d.body.angularDamping = p.angularDamping;
    d.body.position.set(d.body.position.x * 0.6, 1.85, d.body.position.z * 0.6);
    d.body.velocity.set((Math.random() - 0.5) * 3.2, 2.8 * p.throwLiftMul, (Math.random() - 0.5) * 3.2);
    d.body.angularVelocity.set((Math.random() - 0.5) * 26, (Math.random() - 0.5) * 26, (Math.random() - 0.5) * 26);

    this.isRolling = true;
    this.rollMode = "SINGLE";
    this.singleRerollDieId = dieId;
    this.settleTimer = 0;
    this.rollElapsed = 0;
    return true;
  }

  showBadges(handDice, selectedDieId = undefined) {
    this.wake();
    this.clearBadges();
    if (selectedDieId !== undefined) this.selectedDieId = selectedDieId;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const items = [];

    handDice.forEach((hd) => {
      if (hd.used || hd.isPhantom) return;
      const d = this.diceList.find((x) => x.id === hd.dieId);
      if (!d || !d.mesh.visible) return;

      this._projVec.copy(d.mesh.position);
      this._projVec.y += 0.65;
      this._projVec.project(this.camera);

      const sx = Math.max(28, Math.min(rect.width - 28, (this._projVec.x * 0.5 + 0.5) * rect.width));
      const sy = Math.max(18, Math.min(rect.height - 18, (-this._projVec.y * 0.5 + 0.5) * rect.height - 22));
      items.push({ x: sx, y: sy, hd });
    });

    items.forEach(({ x, y, hd }) => {
      const badge = document.createElement("div");
      let cls = "die-badge";
      if (hd.inRune) cls += " rune";
      if (hd.value === hd.maxVal) cls += " crit";
      else if (hd.value === 1) cls += " fumble";
      if (this.selectedDieId !== null && hd.dieId === this.selectedDieId) cls += " selected";
      badge.className = cls;
      badge.dataset.dieId = String(hd.dieId);
      badge.style.left = `${x}px`;
      badge.style.top = `${y}px`;
      const runeTag = hd.inRune ? `<span class="rune-tag">✦</span>` : "";
      badge.innerHTML = `${hd.value}${runeTag}`;
      this.labelsLayer.appendChild(badge);
    });

    this.setSelectedDie(this.selectedDieId);
  }

  _readDieOutcome(d) {
    const res = readDieValue(d, this.rollNonce);
    const activeRadius = BASE_RUNE_RADIUS * this.runeRadiusScale;
    const dist = Math.hypot(d.mesh.position.x, d.mesh.position.z - 0.12);
    const inRune = d.matKey === "aether" || d.matKey === "astral" || dist <= activeRadius;
    return {
      dieId: d.id,
      type: d.type,
      material: d.matKey,
      value: res.value,
      maxVal: res.maxVal,
      inRune,
      position: d.mesh.position.clone()
    };
  }

  _animate(now) {
    requestAnimationFrame(this._animate);
    if (document.hidden || !this.visible) return;

    const rawDt = (now - this.lastTime) / 1000;
    const dt = Math.min(rawDt, 0.05);
    this.lastTime = now;

    let hasActiveSparks = false;
    for (let i = 0; i < this.sparkPoolSize; i++) {
      if (this.sparkSlots[i].active) { hasActiveSparks = true; break; }
    }
    let hasHyperDice = false;
    for (let i = 0; i < this.diceList.length; i++) {
      if (this.diceList[i].dynamicMeta && this.diceList[i].mesh.visible) { hasHyperDice = true; break; }
    }

    const activeWork = this.isRolling || hasActiveSparks || this.shakePower > 0.002 || this.runePulse > 0.02;

    if (!activeWork) {
      this.idleSeconds += dt;
      // Термо-сон: когда кости лежат — 0 FPS (полный покой GPU), с 4D — 16 FPS!
      const minInterval = hasHyperDice ? 62 : (this.idleSeconds > 0.8 ? 999999 : 50);
      if (now - this.lastRenderTime < minInterval) return;
    } else {
      this.idleSeconds = 0;
    }

    this.lastRenderTime = now;
    sharedShaderUniforms.uTime.value = now * 0.001;

    if (this.runePulse > 0) this.runePulse = Math.max(0, this.runePulse - dt * 1.8);
    this.runeMat.opacity = 0.65 + this.runePulse * 0.35;

    if (this.shakePower > 0.001) {
      this.camera.position.set(
        this.baseCamPos.x + (Math.random() - 0.5) * this.shakePower,
        this.baseCamPos.y + (Math.random() - 0.5) * this.shakePower * 0.6,
        this.baseCamPos.z + (Math.random() - 0.5) * this.shakePower
      );
      this.camera.lookAt(this.lookTarget);
      this.shakePower *= Math.pow(0.015, dt);
    } else if (this.shakePower > 0) {
      this.shakePower = 0;
      this.camera.position.copy(this.baseCamPos);
      this.camera.lookAt(this.lookTarget);
    }

    for (let i = 0; i < this.diceList.length; i++) {
      if (this.diceList[i].dynamicMeta) updateDynamicDie(this.diceList[i], dt, now);
    }

    if (this.isRolling && this.diceList.length > 0) {
      this.renderer.shadowMap.needsUpdate = true;

      for (let i = 0; i < this.diceList.length; i++) {
        const d = this.diceList[i];
        const p = d.prof;
        if (p.airLift > 0 && this.rollElapsed < 0.68 && d.body.position.y > 0.62) {
          d.body.applyForce(new CANNON.Vec3(0, p.airLift * d.body.mass, 0), d.body.position);
        }
        if (p.magnetPull > 0 && this.rollElapsed < 1.15) {
          const dx = -d.body.position.x;
          const dz = 0.12 - d.body.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.35 && dist < 3.4) {
            d.body.applyForce(
              new CANNON.Vec3((dx / dist) * p.magnetPull * d.body.mass, 0, (dz / dist) * p.magnetPull * d.body.mass),
              d.body.position
            );
          }
        }
      }

      if (this.rollElapsed > 1.15) {
        const extraDamp = Math.min(0.78, (this.rollElapsed - 1.15) * 0.45);
        for (let i = 0; i < this.diceList.length; i++) {
          const d = this.diceList[i];
          d.body.linearDamping = Math.min(0.84, d.prof.linearDamping + extraDamp);
          d.body.angularDamping = Math.min(0.86, d.prof.angularDamping + extraDamp);
        }
      }

      this.world.step(1 / 60, dt, 3);
      this.rollElapsed += dt;

      let allSettled = true;
      for (let i = 0; i < this.diceList.length; i++) {
        const d = this.diceList[i];
        if (d.body.position.y < -0.5) {
          d.body.position.set(0, 1.8, 0);
          d.body.velocity.set(0, 0, 0);
        }
        d.mesh.position.copy(d.body.position);
        d.mesh.quaternion.copy(d.body.quaternion);

        if (d.body.position.y > 1.05 || d.body.velocity.length() > 0.095 || d.body.angularVelocity.length() > 0.12) {
          allSettled = false;
        }
      }

      const maxTimeout = 2.9;
      if (allSettled || this.rollElapsed > maxTimeout) {
        let nudged = false;
        if (this.rollElapsed < maxTimeout - 0.5) {
          for (let i = 0; i < this.diceList.length; i++) {
            const d = this.diceList[i];
            const res = readDieValue(d, this.rollNonce);
            if (res.alignment < 0.92) {
              d.body.velocity.set((Math.random() - 0.5) * 1.3, 1.2, (Math.random() - 0.5) * 1.3);
              d.body.angularVelocity.set(3, 3, 3);
              nudged = true;
            }
          }
        }

        if (nudged) {
          this.settleTimer = 0;
        } else {
          this.settleTimer += dt;
          if (this.settleTimer > 0.12 || this.rollElapsed > maxTimeout) {
            this.isRolling = false;
            for (let i = 0; i < this.diceList.length; i++) {
              const d = this.diceList[i];
              if (d.body.position.y > 0.92) {
                d.body.position.y = 0.54;
                d.mesh.position.copy(d.body.position);
              }
              d.body.velocity.set(0, 0, 0);
              d.body.angularVelocity.set(0, 0, 0);
            }
            this.renderer.shadowMap.needsUpdate = true;
            const mode = this.rollMode;
            const singleId = this.singleRerollDieId;
            this.rollMode = "IDLE";
            this.singleRerollDieId = null;

            if (mode === "ROLL") {
              this.onRollComplete(this.diceList.map((d) => this._readDieOutcome(d)));
            } else if (mode === "SINGLE") {
              const target = this.diceList.find((x) => x.id === singleId);
              if (target) this.onSingleRerollComplete(this._readDieOutcome(target));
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
    if (sparksChanged) this.sparkInstanced.instanceMatrix.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);
  }
}
