import * as THREE from "three";
import * as CANNON from "cannon-es";
import { AudioEngine } from "./audio.js?v=2";
import { DICE_TYPES, MATERIALS, createDieVisual, readDieValue, setMaxAnisotropy } from "./diceFactory.js?v=2";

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
renderer.toneMappingExposure = 1.15;

const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
setMaxAnisotropy(maxAniso);
container.appendChild(renderer.domElement);

// Студийная контрастная карта отражений для острых бликов на гранях и металле
function buildEnvMap() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x100d17);

  const addPanel = (w, h, color, pos) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };

  addPanel(14, 2.2, 0xfff4d8, [6, 10, 6]);
  addPanel(10, 1.8, 0xffffff, [-5, 11, 4]);
  addPanel(9, 2.5, 0xffbd66, [8, 5, -4]);
  addPanel(8, 2.2, 0x7cb4ff, [-8, 7, -6]);
  addPanel(4, 4, 0xffe49c, [0, 13, -1]);

  const envRT = pmrem.fromScene(envScene, 0.024);
  pmrem.dispose();
  return envRT.texture;
}
scene.environment = buildEnvMap();

// Свет и тени 2048x2048
const ambient = new THREE.AmbientLight(0xd9c8b4, 0.42);
scene.add(ambient);

const keyLight = new THREE.DirectionalLight(0xffe6bd, 2.35);
keyLight.position.set(3.6, 12.8, 4.0);
keyLight.castShadow = true;
keyLight.shadow.mapSize.width = 2048;
keyLight.shadow.mapSize.height = 2048;
keyLight.shadow.camera.near = 2;
keyLight.shadow.camera.far = 26;
keyLight.shadow.camera.left = -4.2;
keyLight.shadow.camera.right = 4.2;
keyLight.shadow.camera.top = 5.2;
keyLight.shadow.camera.bottom = -5.2;
keyLight.shadow.bias = -0.0006;
keyLight.shadow.normalBias = 0.015;
scene.add(keyLight);

const torchLight = new THREE.PointLight(0xff9f45, 7.2, 17, 1.45);
torchLight.position.set(-2.9, 4.5, 3.3);
scene.add(torchLight);

const rimLight = new THREE.DirectionalLight(0x88b4ff, 1.0);
rimLight.position.set(-5.0, 6.5, -5.0);
scene.add(rimLight);

// --- ПОДИУМ С МЕТАЛЛИЧЕСКОЙ ЗОЛОТОЙ ИНТАРСИЕЙ НА БАРХАТЕ ---
function createFeltMaps() {
  const w = 512;
  const h = 704;

  const colC = document.createElement("canvas");
  colC.width = w;
  colC.height = h;
  const ctx = colC.getContext("2d");

  const metC = document.createElement("canvas");
  metC.width = w;
  metC.height = h;
  const mctx = metC.getContext("2d");

  const rghC = document.createElement("canvas");
  rghC.width = w;
  rghC.height = h;
  const rctx = rghC.getContext("2d");

  // Матовый глубокий сине-графитовый бархат
  const bg = ctx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, h * 0.62);
  bg.addColorStop(0, "#1f2936");
  bg.addColorStop(0.55, "#131922");
  bg.addColorStop(1, "#0a0d13");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  mctx.fillStyle = "#080808";
  mctx.fillRect(0, 0, w, h);
  rctx.fillStyle = "#ebebeb";
  rctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.022)" : "rgba(0,0,0,0.09)";
    ctx.fillRect(x, y, 2, 2);
  }

  // Рисуем одинаковый золотой узор сразу на 3 карты (цвет + блеск металла + гладкость)
  const drawInlay = (drawFn) => {
    ctx.save();
    ctx.strokeStyle = "rgba(226, 186, 94, 0.44)";
    drawFn(ctx, 1);
    ctx.restore();

    mctx.save();
    mctx.strokeStyle = "#e8e8e8";
    drawFn(mctx, 1.1);
    mctx.restore();

    rctx.save();
    rctx.strokeStyle = "#484848";
    drawFn(rctx, 1.1);
    rctx.restore();
  };

  drawInlay((c, lwMul) => {
    c.lineWidth = 3 * lwMul;
    c.strokeRect(22, 22, w - 44, h - 44);
    c.lineWidth = 1.5 * lwMul;
    c.strokeRect(32, 32, w - 64, h - 64);

    c.translate(w / 2, h / 2);
    c.lineWidth = 2.2 * lwMul;
    [152, 136, 86].forEach((r) => {
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    });

    c.lineWidth = 1.6 * lwMul;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.beginPath();
      c.moveTo(Math.cos(a) * 28, Math.sin(a) * 28);
      c.lineTo(Math.cos(a) * 152, Math.sin(a) * 152);
      c.stroke();
    }

    c.beginPath();
    for (let i = 0; i <= 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const x = Math.cos(a) * 136;
      const y = Math.sin(a) * 136;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();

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
  map.anisotropy = maxAniso;

  const metalnessMap = new THREE.CanvasTexture(metC);
  metalnessMap.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(rghC);
  roughnessMap.anisotropy = maxAniso;

  return { map, metalnessMap, roughnessMap };
}

function createWoodFrameMaterial() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#3b2214";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 85; i++) {
    ctx.strokeStyle = i % 2 ? "rgba(18,9,4,0.45)" : "rgba(96,58,34,0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, i * 3.0);
    ctx.lineTo(256, i * 3.0 + Math.sin(i) * 5);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.52,
    metalness: 0.1
  });
}

function buildTray() {
  const trayGroup = new THREE.Group();

  const { map, metalnessMap, roughnessMap } = createFeltMaps();
  const floorMat = new THREE.MeshStandardMaterial({
    map,
    metalnessMap,
    roughnessMap,
    metalness: 1.0,
    roughness: 1.0,
    envMapIntensity: 1.4
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(TRAY_W, TRAY_D), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  trayGroup.add(floor);

  const woodMat = createWoodFrameMaterial();
  const wallThick = 0.44;
  const wallH = 0.84;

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

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9aa50,
    roughness: 0.24,
    metalness: 0.94,
    envMapIntensity: 1.6
  });
  const cornerGeom = new THREE.BoxGeometry(0.58, wallH + 0.04, 0.58);
  const studGeom = new THREE.SphereGeometry(0.068, 12, 12);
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
    stud.position.set(cx, wallH - 0.005, cz);
    trayGroup.add(stud);
  });

  // Внутренняя латунная окантовка по верхнему и нижнему краю борта
  const trimGeomH = new THREE.BoxGeometry(TRAY_W + 0.08, 0.045, 0.055);
  const trimGeomV = new THREE.BoxGeometry(0.055, 0.045, TRAY_D + 0.08);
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

// --- ОПТИМИЗИРОВАННЫЙ ПУЛ ИСКР (1 DRAW CALL, 0 АЛЛОКАЦИЙ) ---
const SPARK_POOL = 72;
const sparkGeom = new THREE.OctahedronGeometry(0.046, 0);
const sparkMat = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.95,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
const sparkInstanced = new THREE.InstancedMesh(sparkGeom, sparkMat, SPARK_POOL);
sparkInstanced.frustumCulled = false;

const sparkDummy = new THREE.Object3D();
const sparkTmpColor = new THREE.Color();
const sparkSlots = [];
for (let i = 0; i < SPARK_POOL; i++) {
  sparkSlots.push({
    active: false,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    life: 0,
    maxLife: 0.5
  });
  sparkDummy.scale.setScalar(0);
  sparkDummy.updateMatrix();
  sparkInstanced.setMatrixAt(i, sparkDummy.matrix);
  sparkInstanced.setColorAt(i, sparkTmpColor.setHex(0xffffff));
}
sparkInstanced.instanceMatrix.needsUpdate = true;
if (sparkInstanced.instanceColor) sparkInstanced.instanceColor.needsUpdate = true;
scene.add(sparkInstanced);

let sparkCursor = 0;
function spawnSparks(pos, colorHex, count = 6) {
  sparkTmpColor.setHex(colorHex);
  for (let i = 0; i < count; i++) {
    const slot = sparkSlots[sparkCursor];
    const idx = sparkCursor;
    sparkCursor = (sparkCursor + 1) % SPARK_POOL;

    const angle = Math.random() * Math.PI * 2;
    const spd = 1.3 + Math.random() * 2.8;
    slot.active = true;
    slot.pos.set(pos.x, Math.max(0.08, pos.y), pos.z);
    slot.vel.set(Math.cos(angle) * spd, 1.5 + Math.random() * 2.5, Math.sin(angle) * spd);
    slot.maxLife = 0.34 + Math.random() * 0.24;
    slot.life = slot.maxLife;

    sparkInstanced.setColorAt(idx, sparkTmpColor);
  }
  if (sparkInstanced.instanceColor) sparkInstanced.instanceColor.needsUpdate = true;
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

const floorBody = new CANNON.Body({ mass: 0, material: floorPhysMat });
floorBody.addShape(new CANNON.Plane());
floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
world.addBody(floorBody);

const ceilBody = new CANNON.Body({ mass: 0, material: wallPhysMat });
ceilBody.addShape(new CANNON.Plane());
ceilBody.position.set(0, 6.2, 0);
ceilBody.quaternion.setFromEuler(Math.PI / 2, 0, 0);
world.addBody(ceilBody);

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
let currentMaterial = "ruby";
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
      if (impact > 3.5) {
        const contactPt = e.contact.ri.vadd(body.position);
        spawnSparks(
          contactPt,
          (MATERIALS[die.matKey] || MATERIALS.wood).sparkColor,
          impact > 6.5 ? 9 : 4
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
      Math.max(-TRAY_W / 2 + 0.95, Math.min(TRAY_W / 2 - 0.95, spreadX - dirX * 1.1)),
      2.2 + idx * 0.34,
      Math.max(-TRAY_D / 2 + 1.05, Math.min(TRAY_D / 2 - 1.05, spreadZ - dirZ * 1.1))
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

const _projVec = new THREE.Vector3();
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

    _projVec.copy(d.mesh.position);
    _projVec.y += 0.65;
    _projVec.project(camera);

    const sx = Math.max(24, Math.min(rect.width - 24, (_projVec.x * 0.5 + 0.5) * rect.width));
    const sy = Math.max(20, (-_projVec.y * 0.5 + 0.5) * rect.height - 36);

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

// --- СВАЙП ПО СТОЛУ ---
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
    const a = Math.random() * Math.PI * 2;
    throwAllDice(Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.85);
  } else {
    const nx = dx / dist;
    const ny = dy / dist;
    const speed = Math.min(1.5, (dist / dt) * 1.4);
    throwAllDice(nx, ny, speed);
  }
});

// --- АДАПТАЦИЯ КАМЕРЫ ---
function handleResize() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  if (!w || !h) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);

  const vFovRad = THREE.MathUtils.degToRad(camera.fov);
  const needH = TRAY_D + 1.35;
  const needW = TRAY_W + 1.25;
  const distForH = needH / (2 * Math.tan(vFovRad / 2));
  const distForW = needW / (2 * Math.tan(vFovRad / 2) * camera.aspect);
  const dist = Math.max(distForH, distForW);

  camera.position.set(0, dist * 0.94, dist * 0.28);
  camera.lookAt(0, 0, 0.12);
}
window.addEventListener("resize", handleResize);
handleResize();

// --- ИНТЕРФЕЙС ---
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
  spawnDie("d12", currentMaterial);
  spawnDie("d20", currentMaterial);
});

const muteBtn = document.getElementById("mute-btn");
muteBtn.addEventListener("click", () => {
  audio.unlock();
  const muted = audio.toggleMute();
  muteBtn.textContent = muted ? "🔇" : "🔊";
});

// Стартовый набор
spawnDie("d6", currentMaterial, { x: -1.0, y: 2.5, z: 0.3 });
spawnDie("d12", currentMaterial, { x: 1.0, y: 3.1, z: -0.4 });
spawnDie("d20", currentMaterial, { x: 0.0, y: 3.8, z: 0.6 });

// --- ГЛАВНЫЙ ЦИКЛ ---
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  torchLight.intensity = 6.9 + Math.sin(now * 0.007) * 0.65 + Math.sin(now * 0.019) * 0.35;

  if (isRolling && diceList.length > 0) {
    world.step(1 / 60, dt, 3);
    rollElapsed += dt;

    let allSlow = true;
    for (let i = 0; i < diceList.length; i++) {
      const d = diceList[i];
      d.mesh.position.copy(d.body.position);
      d.mesh.quaternion.copy(d.body.quaternion);

      if (d.body.velocity.length() > 0.07 || d.body.angularVelocity.length() > 0.1) {
        allSlow = false;
      }
    }

    if (allSlow || rollElapsed > 4.2) {
      let nudged = false;
      if (rollElapsed < 3.6) {
        for (let i = 0; i < diceList.length; i++) {
          const d = diceList[i];
          const res = readDieValue(d);
          if (res.alignment < 0.92) {
            d.body.velocity.set((Math.random() - 0.5) * 1.4, 1.5, (Math.random() - 0.5) * 1.4);
            d.body.angularVelocity.set(3, 3, 3);
            nudged = true;
          }
        }
      }

      if (nudged) {
        settleTimer = 0;
      } else {
        settleTimer += dt;
        if (settleTimer > 0.24 || rollElapsed > 4.2) {
          isRolling = false;
          for (let i = 0; i < diceList.length; i++) {
            diceList[i].body.velocity.set(0, 0, 0);
            diceList[i].body.angularVelocity.set(0, 0, 0);
          }
          showSettledResults();
        }
      }
    } else {
      settleTimer = 0;
    }
  }

  // Обновление пула искр без аллокаций
  let sparksChanged = false;
  for (let i = 0; i < SPARK_POOL; i++) {
    const s = sparkSlots[i];
    if (!s.active) continue;
    sparksChanged = true;
    s.life -= dt;
    if (s.life <= 0) {
      s.active = false;
      sparkDummy.scale.setScalar(0);
      sparkDummy.updateMatrix();
      sparkInstanced.setMatrixAt(i, sparkDummy.matrix);
      continue;
    }
    s.vel.y -= 9.8 * dt;
    s.pos.addScaledVector(s.vel, dt);
    const ratio = s.life / s.maxLife;
    sparkDummy.position.copy(s.pos);
    sparkDummy.rotation.set(now * 0.01 + i, now * 0.012, 0);
    sparkDummy.scale.setScalar(0.35 + ratio * 0.95);
    sparkDummy.updateMatrix();
    sparkInstanced.setMatrixAt(i, sparkDummy.matrix);
  }
  if (sparksChanged) {
    sparkInstanced.instanceMatrix.needsUpdate = true;
  }

  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
