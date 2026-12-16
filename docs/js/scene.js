import * as THREE from "three";
import * as CANNON from "cannon-es";
import { AudioEngine } from "./audio.js";
import { DICE_TYPES, MATERIALS, createDieVisual, readDieValue } from "./diceFactory.js";

const TRAY_W = 5.4;
const TRAY_D = 7.4;
const WALL_H = 1.4;
const MAX_DICE = 8;

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
  if (tg.setHeaderColor) tg.setHeaderColor("#0c0a0e");
  if (tg.setBackgroundColor) tg.setBackgroundColor("#0c0a0e");
}

const audio = new AudioEngine();
const container = document.getElementById("canvas-wrap");
const labelsLayer = document.getElementById("labels-layer");
const totalEl = document.getElementById("total-value");
const diceCountEl = document.getElementById("dice-count");
const hintEl = document.getElementById("swipe-hint");

// --- THREE.JS СЦЕНА ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c0a0e);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
container.appendChild(renderer.domElement);

// Процедурная карта отражений (тёплая таверна + холодный лунный акцент)
function buildEnvMap() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x16121c);

  const warmPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd28e, side: THREE.DoubleSide })
  );
  warmPanel.position.set(6, 9, 5);
  warmPanel.lookAt(0, 0, 0);
  envScene.add(warmPanel);

  const coolPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshBasicMaterial({ color: 0x5c8cff, side: THREE.DoubleSide })
  );
  coolPanel.position.set(-7, 6, -5);
  coolPanel.lookAt(0, 0, 0);
  envScene.add(coolPanel);

  const goldRing = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 3.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xffb347, side: THREE.DoubleSide })
  );
  goldRing.position.set(0, 11, 0);
  goldRing.rotation.x = Math.PI / 2;
  envScene.add(goldRing);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT.texture;
}
scene.environment = buildEnvMap();

// Освещение
const ambient = new THREE.AmbientLight(0xd9c8b4, 0.45);
scene.add(ambient);

const keyLight = new THREE.DirectionalLight(0xffdfb0, 2.2);
keyLight.position.set(3.8, 12.5, 4.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.width = 1024;
keyLight.shadow.mapSize.height = 1024;
keyLight.shadow.camera.near = 2;
keyLight.shadow.camera.far = 26;
keyLight.shadow.camera.left = -4.6;
keyLight.shadow.camera.right = 4.6;
keyLight.shadow.camera.top = 5.6;
keyLight.shadow.camera.bottom = -5.6;
keyLight.shadow.bias = -0.0008;
scene.add(keyLight);

const torchLight = new THREE.PointLight(0xff9c42, 6.5, 16, 1.5);
torchLight.position.set(-2.8, 4.2, 3.2);
scene.add(torchLight);

const rimLight = new THREE.DirectionalLight(0x7ca6ff, 0.85);
rimLight.position.set(-5.0, 6.5, -5.0);
scene.add(rimLight);

// --- ПРОЦЕДУРНЫЙ ПОДИУМ / ПОДНОС ---
function createFeltTexture() {
  const w = 512;
  const h = 704;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const bg = ctx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, h * 0.62);
  bg.addColorStop(0, "#1d2630");
  bg.addColorStop(0.55, "#131921");
  bg.addColorStop(1, "#0b0e14");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Зерно тёмной кожи/сукна
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.08)";
    ctx.fillRect(x, y, 2, 2);
  }

  // Тонкая золотая рамка
  ctx.strokeStyle = "rgba(214, 174, 88, 0.28)";
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, w - 44, h - 44);
  ctx.strokeStyle = "rgba(214, 174, 88, 0.14)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(32, 32, w - 64, h - 64);

  // Алхимический рунный круг в центре
  const cx = w / 2;
  const cy = h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "rgba(222, 182, 92, 0.24)";
  ctx.lineWidth = 2;
  [145, 132, 82].forEach((r) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 8-лучевая звезда-компас
  ctx.strokeStyle = "rgba(222, 182, 92, 0.18)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
    ctx.lineTo(Math.cos(a) * 145, Math.sin(a) * 145);
    ctx.stroke();
  }

  // Вписанный октагон
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x = Math.cos(a) * 132;
    const y = Math.sin(a) * 132;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Декоративные деления на внешнем кольце
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI * 2) / 36;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 132, Math.sin(a) * 132);
    ctx.lineTo(Math.cos(a) * 145, Math.sin(a) * 145);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createWoodFrameMaterial() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#362013";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 80; i++) {
    ctx.strokeStyle = i % 2 ? "rgba(18,9,4,0.42)" : "rgba(86,52,30,0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, i * 3.2);
    ctx.lineTo(256, i * 3.2 + Math.sin(i) * 5);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.62,
    metalness: 0.1
  });
}

function buildTray() {
  const trayGroup = new THREE.Group();

  // Пол подноса
  const floorMat = new THREE.MeshStandardMaterial({
    map: createFeltTexture(),
    roughness: 0.88,
    metalness: 0.08
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(TRAY_W, TRAY_D), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  trayGroup.add(floor);

  // Деревянные борта
  const woodMat = createWoodFrameMaterial();
  const wallThick = 0.42;
  const wallH = 0.82;

  const topWall = new THREE.Mesh(new THREE.BoxGeometry(TRAY_W + wallThick * 2, wallH, wallThick), woodMat);
  topWall.position.set(0, wallH / 2 - 0.05, -TRAY_D / 2 - wallThick / 2);
  topWall.castShadow = true;
  topWall.receiveShadow = true;

  const botWall = topWall.clone();
  botWall.position.z = TRAY_D / 2 + wallThick / 2;

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, TRAY_D), woodMat);
  leftWall.position.set(-TRAY_W / 2 - wallThick / 2, wallH / 2 - 0.05, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;

  const rightWall = leftWall.clone();
  rightWall.position.x = TRAY_W / 2 + wallThick / 2;

  trayGroup.add(topWall, botWall, leftWall, rightWall);

  // Латунные уголки и заклёпки
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a44b,
    roughness: 0.28,
    metalness: 0.9
  });
  const cornerGeom = new THREE.BoxGeometry(0.56, wallH + 0.04, 0.56);
  const studGeom = new THREE.SphereGeometry(0.065, 10, 10);
  const corners = [
    [-TRAY_W / 2 - wallThick / 2, -TRAY_D / 2 - wallThick / 2],
    [TRAY_W / 2 + wallThick / 2, -TRAY_D / 2 - wallThick / 2],
    [-TRAY_W / 2 - wallThick / 2, TRAY_D / 2 + wallThick / 2],
    [TRAY_W / 2 + wallThick / 2, TRAY_D / 2 + wallThick / 2]
  ];
  corners.forEach(([cx, cz]) => {
    const cap = new THREE.Mesh(cornerGeom, brassMat);
    cap.position.set(cx, wallH / 2 - 0.04, cz);
    cap.castShadow = true;
    trayGroup.add(cap);

    const stud = new THREE.Mesh(studGeom, brassMat);
    stud.position.set(cx, wallH - 0.01, cz);
    trayGroup.add(stud);
  });

  // Внутренняя золотая кайма по верхнему краю борта
  const trimGeomH = new THREE.BoxGeometry(TRAY_W + 0.08, 0.04, 0.05);
  const trimGeomV = new THREE.BoxGeometry(0.05, 0.04, TRAY_D + 0.08);
  const tTop = new THREE.Mesh(trimGeomH, brassMat);
  tTop.position.set(0, wallH - 0.04, -TRAY_D / 2 - 0.02);
  const tBot = tTop.clone();
  tBot.position.z = TRAY_D / 2 + 0.02;
  const tLeft = new THREE.Mesh(trimGeomV, brassMat);
  tLeft.position.set(-TRAY_W / 2 - 0.02, wallH - 0.04, 0);
  const tRight = tLeft.clone();
  tRight.position.x = TRAY_W / 2 + 0.02;
  trayGroup.add(tTop, tBot, tLeft, tRight);

  scene.add(trayGroup);
}
buildTray();

// --- ИСКРЫ ПРИ СТОЛКНОВЕНИЯХ ---
const sparks = [];
const sparkGeom = new THREE.SphereGeometry(0.042, 6, 6);
function spawnSparks(pos, colorHex, count = 6) {
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95
    });
    const m = new THREE.Mesh(sparkGeom, mat);
    m.position.set(pos.x, Math.max(0.08, pos.y), pos.z);
    scene.add(m);
    const angle = Math.random() * Math.PI * 2;
    const spd = 1.2 + Math.random() * 2.6;
    sparks.push({
      mesh: m,
      vel: new THREE.Vector3(Math.cos(angle) * spd, 1.4 + Math.random() * 2.4, Math.sin(angle) * spd),
      life: 0.35 + Math.random() * 0.25,
      maxLife: 0.55
    });
  }
}

// --- ФИЗИЧЕСКИЙ МИР CANNON-ES ---
const world = new CANNON.World({
  gravity: new CANNON.Vec3(0, -24, 0)
});
world.broadphase = new CANNON.SAPBroadphase(world);
world.allowSleep = false;

const dicePhysMat = new CANNON.Material("dice");
const floorPhysMat = new CANNON.Material("floor");
const wallPhysMat = new CANNON.Material("wall");

world.addContactMaterial(
  new CANNON.ContactMaterial(dicePhysMat, floorPhysMat, {
    friction: 0.36,
    restitution: 0.38
  })
);
world.addContactMaterial(
  new CANNON.ContactMaterial(dicePhysMat, wallPhysMat, {
    friction: 0.22,
    restitution: 0.56
  })
);
world.addContactMaterial(
  new CANNON.ContactMaterial(dicePhysMat, dicePhysMat, {
    friction: 0.26,
    restitution: 0.45
  })
);

// Пол
const floorBody = new CANNON.Body({ mass: 0, material: floorPhysMat });
floorBody.addShape(new CANNON.Plane());
floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
world.addBody(floorBody);

// Потолок (чтобы кубики никогда не вылетели из кадра)
const ceilBody = new CANNON.Body({ mass: 0, material: wallPhysMat });
ceilBody.addShape(new CANNON.Plane());
ceilBody.position.set(0, 6.2, 0);
ceilBody.quaternion.setFromEuler(Math.PI / 2, 0, 0);
world.addBody(ceilBody);

// 4 стены
function addWall(x, z, w, d) {
  const b = new CANNON.Body({ mass: 0, material: wallPhysMat });
  b.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, WALL_H * 4, d / 2)));
  b.position.set(x, WALL_H * 2, z);
  b.isWall = true;
  world.addBody(b);
}
addWall(0, -TRAY_D / 2 - 0.5, TRAY_W + 2, 1.0);
addWall(0, TRAY_D / 2 + 0.5, TRAY_W + 2, 1.0);
addWall(-TRAY_W / 2 - 0.5, 0, 1.0, TRAY_D + 2);
addWall(TRAY_W / 2 + 0.5, 0, 1.0, TRAY_D + 2);

// --- УПРАВЛЕНИЕ КУБИКАМИ ---
let currentMaterial = "obsidian";
const diceList = [];
let isRolling = false;
let settleTimer = 0;
let rollElapsed = 0;

function clearLabels() {
  labelsLayer.innerHTML = "";
}

function updateCounterUI() {
  diceCountEl.textContent = `${diceList.length}/${MAX_DICE}`;
}

function spawnDie(type, matKey = currentMaterial, dropPos = null) {
  if (diceList.length >= MAX_DICE) {
    audio.haptic("light");
    return null;
  }

  const { group, data } = createDieVisual(type, matKey);
  scene.add(group);

  const body = new CANNON.Body({
    mass: type === "d20" ? 1.25 : 1.0,
    shape: data.cannonShape,
    material: dicePhysMat,
    linearDamping: 0.16,
    angularDamping: 0.18
  });

  const px = dropPos ? dropPos.x : (Math.random() - 0.5) * (TRAY_W - 2.2);
  const py = dropPos ? dropPos.y : 2.6 + Math.random() * 1.2;
  const pz = dropPos ? dropPos.z : (Math.random() - 0.5) * (TRAY_D - 2.4);
  body.position.set(px, py, pz);
  body.quaternion.setFromEuler(
    Math.random() * Math.PI * 2,
    Math.random() * Math.PI * 2,
    Math.random() * Math.PI * 2
  );
  body.angularVelocity.set(
    (Math.random() - 0.5) * 14,
    (Math.random() - 0.5) * 14,
    (Math.random() - 0.5) * 14
  );

  const die = { type, matKey, mesh: group, body, data };

  body.addEventListener("collide", (e) => {
    const impact = Math.abs(e.contact.getImpactVelocityAlongNormal());
    if (impact > 1.2) {
      const isWall = !!(e.body && e.body.isWall);
      audio.playImpact(impact, die.matKey, isWall);
      if (impact > 3.6) {
        const contactPt = e.contact.ri.vadd(body.position);
        spawnSparks(
          contactPt,
          (MATERIALS[die.matKey] || MATERIALS.wood).sparkColor,
          impact > 6.5 ? 8 : 4
        );
      }
    }
  });

  world.addBody(body);
  diceList.push(die);
  startRollState();
  updateCounterUI();
  return die;
}

function removeAllDice() {
  diceList.forEach((d) => {
    scene.remove(d.mesh);
    world.removeBody(d.body);
  });
  diceList.length = 0;
  clearLabels();
  totalEl.textContent = "—";
  updateCounterUI();
}

function switchAllMaterials(matKey) {
  currentMaterial = matKey;
  diceList.forEach((d) => {
    const pos = d.body.position.clone();
    const quat = d.body.quaternion.clone();
    scene.remove(d.mesh);
    const { group } = createDieVisual(d.type, matKey);
    group.position.set(pos.x, pos.y, pos.z);
    group.quaternion.set(quat.x, quat.y, quat.z, quat.w);
    scene.add(group);
    d.mesh = group;
    d.matKey = matKey;
  });
  audio.haptic("light");
}

function startRollState() {
  isRolling = true;
  settleTimer = 0;
  rollElapsed = 0;
  clearLabels();
  totalEl.textContent = "...";
}

function throwAllDice(dirX = 0, dirZ = -1, power = 1.0) {
  audio.unlock();
  if (diceList.length === 0) {
    spawnDie("d20");
    return;
  }
  audio.playThrow();
  if (hintEl) hintEl.style.opacity = "0";

  const clampedPower = Math.max(0.65, Math.min(1.55, power));
  diceList.forEach((d, idx) => {
    const spreadX = ((idx % 3) - 1) * 1.15 + (Math.random() - 0.5) * 0.4;
    const spreadZ = (Math.floor(idx / 3) - 0.5) * 1.15 + (Math.random() - 0.5) * 0.4;

    d.body.position.set(
      Math.max(-TRAY_W / 2 + 0.9, Math.min(TRAY_W / 2 - 0.9, spreadX - dirX * 1.1)),
      2.2 + idx * 0.32,
      Math.max(-TRAY_D / 2 + 1.0, Math.min(TRAY_D / 2 - 1.0, spreadZ - dirZ * 1.1))
    );
    d.body.velocity.set(
      dirX * 8.2 * clampedPower + (Math.random() - 0.5) * 3.5,
      3.0 + Math.random() * 2.2,
      dirZ * 8.2 * clampedPower + (Math.random() - 0.5) * 3.5
    );
    d.body.angularVelocity.set(
      (Math.random() - 0.5) * 26,
      (Math.random() - 0.5) * 26,
      (Math.random() - 0.5) * 26
    );
  });

  startRollState();
}

function showSettledResults() {
  clearLabels();
  let sum = 0;
  let hasCrit = false;

  const rect = renderer.domElement.getBoundingClientRect();

  diceList.forEach((d) => {
    const res = readDieValue(d);
    sum += res.value;
    const isCrit = res.value === res.maxVal;
    const isFumble = res.value === 1;
    if (isCrit) hasCrit = true;

    // Проецируем 3D-позицию кубика на экран
    const proj = d.mesh.position.clone();
    proj.y += 0.72;
    proj.project(camera);

    const sx = (proj.x * 0.5 + 0.5) * rect.width;
    const sy = (-proj.y * 0.5 + 0.5) * rect.height;

    const badge = document.createElement("div");
    badge.className = "die-badge" + (isCrit ? " crit" : isFumble ? " fumble" : "");
    badge.style.left = `${sx}px`;
    badge.style.top = `${sy}px`;
    badge.innerHTML = isCrit
      ? `<span class="crit-tag">КРИТ</span>${res.value}`
      : `${res.value}`;
    labelsLayer.appendChild(badge);

    if (isCrit) {
      spawnSparks(d.mesh.position, 0xffe478, 12);
    }
  });

  totalEl.textContent = String(sum);
  audio.playSettle(hasCrit);
}

// --- СВАЙП ПО СТОЛУ ДЛЯ БРОСКА ---
let pointerStart = null;
renderer.domElement.addEventListener("pointerdown", (e) => {
  audio.unlock();
  pointerStart = { x: e.clientX, y: e.clientY, t: performance.now() };
});

renderer.domElement.addEventListener("pointerup", (e) => {
  if (!pointerStart) return;
  const dx = e.clientX - pointerStart.x;
  const dy = e.clientY - pointerStart.y;
  const dt = Math.max(30, performance.now() - pointerStart.t);
  const dist = Math.hypot(dx, dy);
  pointerStart = null;

  if (dist < 18) {
    // Короткий тап — лёгкий случайный переброс
    const a = Math.random() * Math.PI * 2;
    throwAllDice(Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.85);
  } else {
    const nx = dx / dist;
    const ny = dy / dist;
    const speed = Math.min(1.5, dist / dt * 1.4);
    throwAllDice(nx, ny, speed);
  }
});

// --- АДАПТАЦИЯ КАМЕРЫ ПОД ЛЮБОЙ ЭКРАН ---
function handleResize() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  if (!w || !h) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);

  // Подбираем высоту камеры так, чтобы весь поднос с бортами красиво влез в экран
  const vFovRad = THREE.MathUtils.degToRad(camera.fov);
  const needH = TRAY_D + 1.45;
  const needW = TRAY_W + 1.35;
  const distForH = needH / (2 * Math.tan(vFovRad / 2));
  const distForW = needW / (2 * Math.tan(vFovRad / 2) * camera.aspect);
  const dist = Math.max(distForH, distForW);

  camera.position.set(0, dist * 0.94, dist * 0.28);
  camera.lookAt(0, 0, 0.12);
}
window.addEventListener("resize", handleResize);
handleResize();

// --- ИНТЕРФЕЙС ТЕСТОВОГО СТЕНДА ЭТАПА 1 ---
const diceBar = document.getElementById("dice-bar");
DICE_TYPES.forEach((type) => {
  const btn = document.createElement("button");
  btn.className = "chip-btn";
  btn.textContent = `+${type}`;
  btn.addEventListener("click", () => {
    audio.unlock();
    spawnDie(type, currentMaterial);
  });
  diceBar.appendChild(btn);
});

const matBar = document.getElementById("mat-bar");
Object.entries(MATERIALS).forEach(([key, cfg]) => {
  const btn = document.createElement("button");
  btn.className = "mat-btn" + (key === currentMaterial ? " active" : "");
  btn.innerHTML = `<span class="swatch" style="background:${cfg.swatch}"></span>${cfg.name}`;
  btn.addEventListener("click", () => {
    audio.unlock();
    document.querySelectorAll(".mat-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    switchAllMaterials(key);
  });
  matBar.appendChild(btn);
});

document.getElementById("roll-btn").addEventListener("click", () => {
  const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.2;
  throwAllDice(Math.cos(a), Math.sin(a), 1.05);
});

document.getElementById("clear-btn").addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  removeAllDice();
  spawnDie("d6", currentMaterial);
  spawnDie("d20", currentMaterial);
});

const muteBtn = document.getElementById("mute-btn");
muteBtn.addEventListener("click", () => {
  audio.unlock();
  const muted = audio.toggleMute();
  muteBtn.textContent = muted ? "🔇" : "🔊";
});

// Стартовый красивый набор при открытии
spawnDie("d6", currentMaterial, { x: -0.9, y: 2.5, z: 0.3 });
spawnDie("d12", currentMaterial, { x: 0.9, y: 3.1, z: -0.4 });
spawnDie("d20", currentMaterial, { x: 0.0, y: 3.8, z: 0.5 });

// --- ГЛАВНЫЙ ЦИКЛ ---
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  // Лёгкое живое мерцание факела
  torchLight.intensity = 6.2 + Math.sin(now * 0.007) * 0.55 + Math.sin(now * 0.019) * 0.3;

  if (isRolling && diceList.length > 0) {
    world.step(1 / 60, dt, 3);
    rollElapsed += dt;

    let allSlow = true;
    diceList.forEach((d) => {
      d.mesh.position.copy(d.body.position);
      d.mesh.quaternion.copy(d.body.quaternion);

      const lin = d.body.velocity.length();
      const ang = d.body.angularVelocity.length();
      if (lin > 0.07 || ang > 0.1) {
        allSlow = false;
      }
    });

    if (allSlow || rollElapsed > 4.2) {
      // Проверка на «застрявший ребром» кубик
      let nudged = false;
      if (rollElapsed < 3.6) {
        diceList.forEach((d) => {
          const res = readDieValue(d);
          if (res.alignment < 0.92) {
            d.body.velocity.set((Math.random() - 0.5) * 1.4, 1.5, (Math.random() - 0.5) * 1.4);
            d.body.angularVelocity.set(3, 3, 3);
            nudged = true;
          }
        });
      }

      if (nudged) {
        settleTimer = 0;
      } else {
        settleTimer += dt;
        if (settleTimer > 0.24 || rollElapsed > 4.2) {
          isRolling = false;
          diceList.forEach((d) => {
            d.body.velocity.set(0, 0, 0);
            d.body.angularVelocity.set(0, 0, 0);
          });
          showSettledResults();
        }
      }
    } else {
      settleTimer = 0;
    }
  }

  // Обновление частиц искр
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.life -= dt;
    if (s.life <= 0) {
      scene.remove(s.mesh);
      s.mesh.material.dispose();
      sparks.splice(i, 1);
      continue;
    }
    s.vel.y -= 9.8 * dt;
    s.mesh.position.addScaledVector(s.vel, dt);
    const ratio = s.life / s.maxLife;
    s.mesh.material.opacity = ratio;
    s.mesh.scale.setScalar(0.4 + ratio * 0.8);
  }

  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
