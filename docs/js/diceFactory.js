import * as THREE from "three";
import * as CANNON from "cannon-es";
import { DICE_TYPES, DICE_META, MATERIAL_META } from "./content.js?v=12";

export { DICE_TYPES };
export const MATERIALS = MATERIAL_META;

// Реальные физические профили веса, отскока, трения и импульса для каждого материала
export const PHYSICS_PROFILES = {
  wood: {
    mass: 0.78, restitution: 0.48, friction: 0.30,
    linearDamping: 0.12, angularDamping: 0.14,
    throwSpeedMul: 1.18, throwLiftMul: 1.18, spinMul: 1.25,
    thudWeight: 0.18, airLift: 0, magnetPull: 0
  },
  // Тяжёлая ветка
  iron: {
    mass: 3.8, restitution: 0.18, friction: 0.48,
    linearDamping: 0.22, angularDamping: 0.25,
    throwSpeedMul: 0.78, throwLiftMul: 0.70, spinMul: 0.72,
    thudWeight: 0.85, airLift: 0, magnetPull: 0
  },
  obsidian: {
    mass: 5.2, restitution: 0.14, friction: 0.50,
    linearDamping: 0.24, angularDamping: 0.28,
    throwSpeedMul: 0.72, throwLiftMul: 0.64, spinMul: 0.66,
    thudWeight: 1.0, airLift: 0, magnetPull: 0
  },
  meteor: {
    mass: 6.4, restitution: 0.10, friction: 0.58,
    linearDamping: 0.28, angularDamping: 0.30,
    throwSpeedMul: 0.66, throwLiftMul: 0.56, spinMul: 0.58,
    thudWeight: 1.15, airLift: 0, magnetPull: 0
  },
  // Ювелирная ветка
  amber: {
    mass: 1.35, restitution: 0.44, friction: 0.28,
    linearDamping: 0.14, angularDamping: 0.16,
    throwSpeedMul: 1.06, throwLiftMul: 1.05, spinMul: 1.12,
    thudWeight: 0.34, airLift: 0, magnetPull: 0
  },
  ruby: {
    mass: 2.4, restitution: 0.34, friction: 0.28,
    linearDamping: 0.16, angularDamping: 0.18,
    throwSpeedMul: 0.94, throwLiftMul: 0.88, spinMul: 0.96,
    thudWeight: 0.55, airLift: 0, magnetPull: 0
  },
  bloodstone: {
    mass: 3.1, restitution: 0.26, friction: 0.34,
    linearDamping: 0.18, angularDamping: 0.20,
    throwSpeedMul: 0.86, throwLiftMul: 0.80, spinMul: 0.86,
    thudWeight: 0.72, airLift: 0, magnetPull: 0
  },
  // Арканная ветка (настоящая лёгкость и прыгучесть без зависаний в воздухе!)
  quartz: {
    mass: 1.25, restitution: 0.46, friction: 0.26,
    linearDamping: 0.13, angularDamping: 0.15,
    throwSpeedMul: 1.08, throwLiftMul: 1.08, spinMul: 1.16,
    thudWeight: 0.30, airLift: 0, magnetPull: 11.5
  },
  aether: {
    mass: 0.52, restitution: 0.62, friction: 0.20,
    linearDamping: 0.08, angularDamping: 0.10,
    throwSpeedMul: 1.32, throwLiftMul: 1.38, spinMul: 1.48,
    thudWeight: 0.10, airLift: 13.0, magnetPull: 4.5
  },
  astral: {
    mass: 0.46, restitution: 0.66, friction: 0.18,
    linearDamping: 0.07, angularDamping: 0.09,
    throwSpeedMul: 1.36, throwLiftMul: 1.42, spinMul: 1.56,
    thudWeight: 0.08, airLift: 15.0, magnetPull: 6.5
  }
};

export function getPhysicsProfile(matKey) {
  return PHYSICS_PROFILES[matKey] || PHYSICS_PROFILES.wood;
}

let maxAnisotropy = 4;
export function setMaxAnisotropy(val) {
  maxAnisotropy = Math.max(1, Math.min(val || 4, 8));
}

const materialCache = new Map();
const numberTexCache = new Map();
const d4TexCache = new Map();
const decalMatCache = new Map();
const polyDataCache = new Map();

// Общий uniform времени для анимированных шейдеров (Рубин, Эфир, 5D Сингулярность)
export const sharedShaderUniforms = {
  uTime: { value: 0 }
};

let rubyGemShaderMat = null;
let aetherShaderMat = null;
let singularityCoreMat = null;
let crystalShellMat = null;
let goldWireMat = null;
let tesseractLineMat = null;
let hyper5DLineMat = null;

function getRubyGemShaderMaterial() {
  if (rubyGemShaderMat) return rubyGemShaderMat;
  rubyGemShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedShaderUniforms.uTime
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;
      varying vec3 vLocalNormal;
      void main() {
        vLocalPos = position;
        vLocalNormal = normalize(normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;
      varying vec3 vLocalNormal;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);

        // Настоящий «голубиная кровь» рубин (корунд, IOR 1.77):
        // почти нулевой зелёный канал, чтобы ACES не выбеливал красный в розовый бабл-гам!
        vec3 R = refract(-V, N, 0.565);
        vec3 localR = normalize(vLocalNormal * 0.4 + R * 0.9);

        // Внутренние грани павильона самоцвета (острый контраст тёмного вина и глубокого алого)
        float f1 = abs(dot(localR, normalize(vec3(0.81, 0.58, 0.12))));
        float f2 = abs(dot(localR, normalize(vec3(-0.62, 0.48, 0.62))));
        float f3 = abs(dot(localR, normalize(vec3(0.22, -0.78, 0.58))));
        float f4 = abs(dot(localR, normalize(vec3(-0.35, -0.42, -0.84))));

        float cut1 = pow(max(f1, f2), 6.0);
        float cut2 = pow(max(f3, f4), 9.0);
        float depth = smoothstep(0.28, 0.90, f1 * f3 + f2 * f4);

        // Два резких ювелирных блика на гранях (высокий показатель степени -> не размывает красный)
        vec3 L1 = normalize(vec3(0.45, 0.85, 0.35));
        float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 160.0);

        vec3 L2 = normalize(vec3(-0.62, 0.68, -0.4));
        float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 110.0);

        // Мелкая кристаллическая искра внутри камня
        float sparkle = pow(abs(sin(dot(vLocalPos, vec3(21.0, 27.0, 19.0)) + dot(V, vLocalNormal) * 7.5)), 28.0);

        vec3 oxblood = vec3(0.055, 0.001, 0.007);
        vec3 pigeonBlood = vec3(0.42, 0.003, 0.022);
        vec3 rubyFire = vec3(0.95, 0.008, 0.045);

        vec3 col = mix(oxblood, pigeonBlood, depth * 0.82 + 0.12);
        col += rubyFire * (cut1 * 0.55 + cut2 * 0.85);
        col += vec3(1.15, 0.03, 0.09) * sparkle * 0.48;

        // Тонкий глубокий красный Френель по рёбрам (без белого тумана!)
        float fres = pow(1.0 - ndotv, 3.8);
        col += vec3(0.68, 0.015, 0.045) * fres * 0.65;

        // Чистые точечные HDR-блики на полированной поверхности
        col += vec3(1.85, 1.55, 1.55) * (spec1 * 1.15 + spec2 * 0.55);

        float pulse = 0.96 + 0.04 * sin(uTime * 1.9);
        gl_FragColor = vec4(col * pulse, 1.0);
      }
    `
  });
  return rubyGemShaderMat;
}

function getAetherShaderMaterial() {
  if (aetherShaderMat) return aetherShaderMat;
  aetherShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedShaderUniforms.uTime
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fres = pow(1.0 - ndotv, 2.3);

        float wave = sin(vLocalPos.x * 7.0 + uTime * 2.1) * cos(vLocalPos.y * 7.0 - uTime * 1.7) * sin(vLocalPos.z * 7.0 + uTime * 1.3);
        vec3 deep = vec3(0.06, 0.10, 0.24);
        vec3 cyan = vec3(0.25, 1.15, 1.65);
        vec3 violet = vec3(0.95, 0.35, 1.45);
        vec3 gold = vec3(1.6, 1.35, 0.65);

        vec3 irid = mix(cyan, violet, 0.5 + 0.5 * sin(ndotv * 5.0 + uTime * 1.4 + wave));
        vec3 col = mix(deep, irid, 0.42 + fres * 0.78);
        col += gold * pow(max(0.0, wave), 4.0) * 0.75;

        vec3 L = normalize(vec3(0.4, 0.9, 0.4));
        float spec = pow(max(dot(N, normalize(L + V)), 0.0), 48.0);
        col += vec3(1.6, 1.9, 2.2) * spec * 0.75;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return aetherShaderMat;
}

function getSingularityCoreMaterial() {
  if (singularityCoreMat) return singularityCoreMat;
  singularityCoreMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedShaderUniforms.uTime
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float rim = pow(1.0 - ndotv, 2.0);
        float swirl = 0.5 + 0.5 * sin(length(vLocalPos.xy) * 14.0 - uTime * 3.8 + atan(vLocalPos.y, vLocalPos.x) * 3.0);

        vec3 voidCol = vec3(0.04, 0.01, 0.09);
        vec3 plasma = mix(vec3(0.95, 0.25, 1.65), vec3(0.25, 1.25, 1.85), swirl);
        vec3 goldHalo = vec3(2.2, 1.65, 0.65);

        vec3 col = mix(voidCol, plasma, rim * 0.95 + swirl * 0.35);
        col += goldHalo * pow(rim, 3.0) * 1.25;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return singularityCoreMat;
}

function getHigherDimSharedMaterials() {
  if (!crystalShellMat) {
    crystalShellMat = new THREE.MeshPhysicalMaterial({
      color: 0x161228,
      emissive: 0x140d2e,
      emissiveIntensity: 0.35,
      roughness: 0.04,
      metalness: 0.15,
      transparent: true,
      opacity: 0.32,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.2,
      depthWrite: false
    });
  }
  if (!goldWireMat) {
    goldWireMat = new THREE.MeshStandardMaterial({
      color: 0xffd56e,
      emissive: 0xffb338,
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.95
    });
  }
  if (!tesseractLineMat) {
    tesseractLineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(1.4, 2.2, 2.6),
      toneMapped: false,
      transparent: true,
      opacity: 0.96
    });
  }
  if (!hyper5DLineMat) {
    hyper5DLineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(2.4, 1.3, 2.6),
      toneMapped: false,
      transparent: true,
      opacity: 0.95
    });
  }
  return { crystalShellMat, goldWireMat, tesseractLineMat, hyper5DLineMat };
}

function heightCanvasToNormalTexture(heightCanvas, strength = 2.6) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext("2d");
  const src = hCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement("canvas");
  outCanvas.width = w;
  outCanvas.height = h;
  const oCtx = outCanvas.getContext("2d");
  const outImg = oCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const wx = (x + w) % w;
    const wy = (y + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  oCtx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

let astralShaderMat = null;
function getAstralShaderMaterial() {
  if (astralShaderMat) return astralShaderMat;
  astralShaderMat = new THREE.ShaderMaterial({
    uniforms: { uTime: sharedShaderUniforms.uTime },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fres = pow(1.0 - ndotv, 2.2);

        float star = pow(abs(sin(dot(vLocalPos, vec3(23.0, 31.0, 19.0)) + uTime * 1.4)), 24.0);
        float neb = 0.5 + 0.5 * sin(vLocalPos.x * 6.0 + uTime * 1.6) * cos(vLocalPos.z * 6.0 - uTime * 1.2);

        vec3 voidCol = vec3(0.04, 0.015, 0.11);
        vec3 mag = vec3(0.85, 0.20, 1.45);
        vec3 cyan = vec3(0.20, 1.05, 1.55);

        vec3 col = mix(voidCol, mix(mag, cyan, neb), 0.35 + fres * 0.85);
        col += vec3(1.8, 1.5, 2.2) * star * 0.9;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return astralShaderMat;
}

function buildProceduralMaps(matKey) {
  const size = 256;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size; colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d");

  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = size; heightCanvas.height = size;
  const hctx = heightCanvas.getContext("2d");
  hctx.fillStyle = "#808080";
  hctx.fillRect(0, 0, size, size);

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size; roughCanvas.height = size;
  const rctx = roughCanvas.getContext("2d");

  let emissiveMap = null;
  let normalStrength = 2.4;

  if (matKey === "wood") {
    normalStrength = 2.8;
    rctx.fillStyle = "#a8a8a8"; rctx.fillRect(0, 0, size, size);
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, "#7f4e28"); grad.addColorStop(0.5, "#593317"); grad.addColorStop(1, "#744522");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 110; i++) {
      const y = (i / 110) * size;
      const dark = i % 2 === 0;
      const trace = (c) => {
        c.beginPath(); c.moveTo(0, y);
        for (let x = 0; x <= size; x += 24) c.lineTo(x, y + Math.sin(x * 0.035 + i * 0.63) * (3 + (i % 4) * 1.3));
        c.stroke();
      };
      ctx.strokeStyle = dark ? "rgba(24,10,3,0.44)" : "rgba(165,112,62,0.24)";
      ctx.lineWidth = 1.2 + (i % 3) * 0.8; trace(ctx);
      hctx.strokeStyle = dark ? "rgba(55,55,55,0.65)" : "rgba(195,195,195,0.42)";
      hctx.lineWidth = 1.6; trace(hctx);
      rctx.strokeStyle = dark ? "rgba(225,225,225,0.55)" : "rgba(115,115,115,0.35)";
      rctx.lineWidth = 1.6; trace(rctx);
    }
  } else if (matKey === "iron") {
    // Кованое тёмное железо с царапинами и стальным блеском
    normalStrength = 2.4;
    rctx.fillStyle = "#484848"; rctx.fillRect(0, 0, size, size);
    const grad = ctx.createRadialGradient(size * 0.35, size * 0.35, 10, size * 0.5, size * 0.5, size * 0.8);
    grad.addColorStop(0, "#b4bfcc"); grad.addColorStop(0.55, "#788492"); grad.addColorStop(1, "#414a54");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 380; i++) {
      const x = Math.random() * size, y = Math.random() * size, r = 1.5 + Math.random() * 5;
      const dimp = Math.random() > 0.5;
      ctx.fillStyle = dimp ? "rgba(18,24,30,0.18)" : "rgba(230,240,255,0.12)";
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      hctx.fillStyle = dimp ? "rgba(70,70,70,0.34)" : "rgba(180,180,180,0.26)";
      hctx.beginPath(); hctx.arc(x, y, r, 0, Math.PI * 2); hctx.fill();
    }
  } else if (matKey === "obsidian" || matKey === "meteor" || matKey === "bloodstone") {
    normalStrength = 3.2;
    rctx.fillStyle = matKey === "meteor" ? "#565656" : "#141414";
    rctx.fillRect(0, 0, size, size);

    const emCanvas = document.createElement("canvas");
    emCanvas.width = size; emCanvas.height = size;
    const ectx = emCanvas.getContext("2d");
    ectx.fillStyle = "#000000"; ectx.fillRect(0, 0, size, size);

    const grad = ctx.createLinearGradient(0, 0, size, size);
    if (matKey === "meteor") {
      grad.addColorStop(0, "#3a2520"); grad.addColorStop(0.5, "#1a1110"); grad.addColorStop(1, "#2f1e1a");
    } else if (matKey === "bloodstone") {
      grad.addColorStop(0, "#103b30"); grad.addColorStop(0.5, "#061c17"); grad.addColorStop(1, "#124236");
    } else {
      grad.addColorStop(0, "#12121d"); grad.addColorStop(0.5, "#050509"); grad.addColorStop(1, "#11101b");
    }
    ctx.fillStyle = grad; ctx.fillRect(0, 0, size, size);

    const veinMain = matKey === "meteor" ? "rgba(255,112,38,0.95)" : matKey === "bloodstone" ? "rgba(225,28,58,0.92)" : "rgba(255,212,96,0.92)";
    const veinSub  = matKey === "meteor" ? "rgba(255,180,82,0.52)" : matKey === "bloodstone" ? "rgba(255,80,104,0.45)" : "rgba(255,224,140,0.45)";
    const emMain   = matKey === "meteor" ? "rgba(255,95,25,1.0)" : matKey === "bloodstone" ? "rgba(210,18,45,0.95)" : "rgba(255,184,58,1.0)";

    for (let i = 0; i < 11; i++) {
      const pts = [];
      let x = Math.random() * size, y = 0;
      pts.push([x, y]);
      while (y < size) { x += (Math.random() - 0.5) * 32; y += 14 + Math.random() * 18; pts.push([x, y]); }
      const drawVein = (tc, stroke, width) => {
        tc.strokeStyle = stroke; tc.lineWidth = width; tc.lineCap = "round"; tc.lineJoin = "round";
        tc.beginPath();
        pts.forEach(([px, py], idx) => (idx === 0 ? tc.moveTo(px, py) : tc.lineTo(px, py)));
        tc.stroke();
      };
      const major = i % 2 === 0;
      drawVein(ctx, major ? veinMain : veinSub, major ? 2.3 : 1.1);
      drawVein(ectx, major ? emMain : veinSub, major ? 2.6 : 1.1);
      drawVein(hctx, "rgba(230,230,230,0.75)", major ? 2.4 : 1.2);
    }

    emissiveMap = new THREE.CanvasTexture(emCanvas);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;
  } else if (matKey === "amber") {
    // Тёплый медовый янтарь с золотыми пузырьками смолы
    normalStrength = 1.4;
    rctx.fillStyle = "#181818"; rctx.fillRect(0, 0, size, size);
    const grad = ctx.createRadialGradient(size * 0.4, size * 0.35, 14, size * 0.5, size * 0.5, size * 0.78);
    grad.addColorStop(0, "#ffbe3b"); grad.addColorStop(0.55, "#c96a0c"); grad.addColorStop(1, "#662802");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 55; i++) {
      ctx.fillStyle = Math.random() > 0.4 ? "rgba(255,236,160,0.28)" : "rgba(92,30,2,0.28)";
      ctx.beginPath(); ctx.arc(Math.random() * size, Math.random() * size, 2 + Math.random() * 8, 0, Math.PI * 2); ctx.fill();
    }
  } else if (matKey === "quartz") {
    // Светящийся голубой рунный кварц
    normalStrength = 1.8;
    rctx.fillStyle = "#222222"; rctx.fillRect(0, 0, size, size);
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, "#bfe8ff"); grad.addColorStop(0.5, "#6eb5e5"); grad.addColorStop(1, "#3b76a8");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 30; i++) {
      ctx.strokeStyle = "rgba(255,255,255,0.24)"; ctx.lineWidth = 1.4;
      const x = Math.random() * size, y = Math.random() * size;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - 0.5) * 90, y + (Math.random() - 0.5) * 90); ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const normalMap = heightCanvasToNormalTexture(heightCanvas, normalStrength);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  return { map, normalMap, roughnessMap, emissiveMap };
}

export function getDieMaterial(matKey) {
  if (materialCache.has(matKey)) return materialCache.get(matKey);

  let mat;
  if (matKey === "ruby") {
    mat = getRubyGemShaderMaterial();
  } else if (matKey === "aether") {
    mat = getAetherShaderMaterial();
  } else if (matKey === "astral") {
    mat = getAstralShaderMaterial();
  } else if (matKey === "obsidian" || matKey === "meteor" || matKey === "bloodstone") {
    const { map, normalMap, roughnessMap, emissiveMap } = buildProceduralMaps(matKey);
    const emHex = matKey === "meteor" ? 0xff6b24 : matKey === "bloodstone" ? 0xe11d48 : 0xffb440;
    mat = new THREE.MeshPhysicalMaterial({
      map, normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap,
      roughness: matKey === "meteor" ? 0.92 : 0.82,
      metalness: matKey === "meteor" ? 0.65 : 0.40,
      clearcoat: matKey === "meteor" ? 0.35 : 1.0,
      clearcoatRoughness: 0.03,
      emissive: new THREE.Color(emHex),
      emissiveMap,
      emissiveIntensity: matKey === "meteor" ? 1.55 : 1.45,
      envMapIntensity: 1.45
    });
  } else if (matKey === "iron") {
    const { map, normalMap, roughnessMap } = buildProceduralMaps("iron");
    mat = new THREE.MeshPhysicalMaterial({
      map, normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap,
      roughness: 0.88,
      metalness: 0.94,
      clearcoat: 0.2,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.5
    });
  } else if (matKey === "amber" || matKey === "quartz") {
    const { map, normalMap, roughnessMap } = buildProceduralMaps(matKey);
    mat = new THREE.MeshPhysicalMaterial({
      map, normalMap,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughnessMap,
      roughness: 0.72,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      emissive: new THREE.Color(matKey === "amber" ? 0x5c2400 : 0x0e4472),
      emissiveIntensity: 0.42,
      envMapIntensity: 1.65
    });
  } else {
    const { map, normalMap, roughnessMap } = buildProceduralMaps("wood");
    mat = new THREE.MeshPhysicalMaterial({
      map, normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap,
      roughness: 0.96,
      metalness: 0.03,
      clearcoat: 0.18,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.85
    });
  }

  materialCache.set(matKey, mat);
  return mat;
}

function getDecalMaterial(cacheKey, texture) {
  if (decalMatCache.has(cacheKey)) return decalMatCache.get(cacheKey);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    color: new THREE.Color(0.88, 0.88, 0.88),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2
  });
  decalMatCache.set(cacheKey, mat);
  return mat;
}

function getNumberTexture(value, matKey, maxVal, isTriangle = false) {
  const key = `n_${value}_${matKey}_${maxVal}_${isTriangle ? 1 : 0}`;
  if (numberTexCache.has(key)) return numberTexCache.get(key);

  const cfg = MATERIAL_META[matKey] || MATERIAL_META.wood;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, size, size);

  const isMax = value === maxVal;
  const text = String(value);
  const twoDigit = text.length > 1;

  let fontSize;
  if (isTriangle) {
    fontSize = twoDigit ? 220 : 280;
  } else {
    fontSize = twoDigit ? 268 : 340;
  }

  const cx = size / 2;
  const cy = isTriangle ? size / 2 + 34 : size / 2 + 6;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${fontSize}px "Inter", -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;

  ctx.strokeStyle = cfg.inkStroke;
  ctx.lineWidth = twoDigit ? 36 : 42;
  ctx.strokeText(text, cx, cy);

  ctx.fillStyle = isMax ? "#fff0a0" : cfg.ink;
  ctx.fillText(text, cx, cy);

  if ((value === 6 || value === 9) && maxVal >= 10) {
    const uw = isTriangle ? 114 : 142;
    const uh = 22;
    const uy = cy + fontSize * 0.45;
    ctx.fillStyle = cfg.inkStroke;
    ctx.fillRect(cx - uw / 2 - 8, uy - 6, uw + 16, uh + 12);
    ctx.fillStyle = cfg.ink;
    ctx.fillRect(cx - uw / 2, uy, uw, uh);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  numberTexCache.set(key, tex);
  return tex;
}

function getD4FaceTexture(vals, matKey) {
  const key = `d4_${vals.join("_")}_${matKey}`;
  if (d4TexCache.has(key)) return d4TexCache.get(key);

  const cfg = MATERIAL_META[matKey] || MATERIAL_META.wood;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, size, size);

  const corners = [
    { x: 256, y: 41.2 },
    { x: 41.0, y: 413.6 },
    { x: 471.0, y: 413.6 }
  ];
  const center = { x: 256, y: 289.5 };

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 118px "Inter", -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.lineJoin = "round";

  corners.forEach((c, idx) => {
    const px = c.x + (center.x - c.x) * 0.37;
    const py = c.y + (center.y - c.y) * 0.37;
    const angle = Math.atan2(c.y - center.y, c.x - center.x) + Math.PI / 2;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.strokeStyle = cfg.inkStroke;
    ctx.lineWidth = 22;
    ctx.strokeText(String(vals[idx]), 0, 0);
    ctx.fillStyle = vals[idx] === 4 ? "#fff0a0" : cfg.ink;
    ctx.fillText(String(vals[idx]), 0, 0);
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  d4TexCache.set(key, tex);
  return tex;
}

function ensureOutwardWinding(verts, face) {
  const a = verts[face[0]];
  const b = verts[face[1]];
  const c = verts[face[2]];
  const ab = new THREE.Vector3().subVectors(b, a);
  const ac = new THREE.Vector3().subVectors(c, a);
  const normal = new THREE.Vector3().crossVectors(ab, ac);
  const centroid = new THREE.Vector3();
  face.forEach((idx) => centroid.add(verts[idx]));
  centroid.divideScalar(face.length);
  return normal.dot(centroid) < 0 ? [...face].reverse() : [...face];
}

function sortIndicesCCW(verts, indices, normal) {
  const centroid = new THREE.Vector3();
  indices.forEach((i) => centroid.add(verts[i]));
  centroid.divideScalar(indices.length);

  const ref = Math.abs(normal.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const uAxis = new THREE.Vector3().crossVectors(ref, normal).normalize();
  const vAxis = new THREE.Vector3().crossVectors(normal, uAxis).normalize();

  return [...indices].sort((ia, ib) => {
    const da = new THREE.Vector3().subVectors(verts[ia], centroid);
    const db = new THREE.Vector3().subVectors(verts[ib], centroid);
    return Math.atan2(da.dot(vAxis), da.dot(uAxis)) - Math.atan2(db.dot(vAxis), db.dot(uAxis));
  });
}

function pairOppositeFaces(normals, count) {
  const values = new Array(normals.length).fill(0);
  const pairs = [];
  const used = new Set();

  for (let i = 0; i < normals.length; i++) {
    if (used.has(i)) continue;
    let opp = -1;
    let minDot = 2;
    for (let j = i + 1; j < normals.length; j++) {
      if (used.has(j)) continue;
      const d = normals[i].dot(normals[j]);
      if (d < minDot) {
        minDot = d;
        opp = j;
      }
    }
    used.add(i);
    used.add(opp);
    pairs.push([i, opp]);
  }

  pairs.forEach(([a, b], idx) => {
    const low = idx + 1;
    const high = count + 1 - low;
    if (idx % 2 === 0) {
      values[a] = low;
      values[b] = high;
    } else {
      values[a] = high;
      values[b] = low;
    }
  });
  return values;
}

function buildBeveledGeometry(vertices, faces, bevelRatio) {
  const positions = [];
  const uvs = [];

  const pushOutwardTri = (a, b, c, ua, ub, uc) => {
    const ab = new THREE.Vector3().subVectors(b, a);
    const ac = new THREE.Vector3().subVectors(c, a);
    const n = new THREE.Vector3().crossVectors(ab, ac);
    const mid = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);
    if (n.dot(mid) < 0) {
      positions.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z);
      uvs.push(ua[0], ua[1], uc[0], uc[1], ub[0], ub[1]);
    } else {
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    }
  };

  const edgeMap = new Map();
  const vertexCorners = vertices.map(() => []);

  faces.forEach((f) => {
    const centroid = new THREE.Vector3();
    f.forEach((vi) => centroid.add(vertices[vi]));
    centroid.divideScalar(f.length);

    const a = vertices[f[0]];
    const b = vertices[f[1]];
    const c = vertices[f[2]];
    const normal = new THREE.Vector3()
      .crossVectors(new THREE.Vector3().subVectors(b, a), new THREE.Vector3().subVectors(c, a))
      .normalize();
    const ref = Math.abs(normal.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const tAxis = new THREE.Vector3().crossVectors(ref, normal).normalize();
    const bAxis = new THREE.Vector3().crossVectors(normal, tAxis).normalize();

    const sPts = f.map((vi) => {
      const sp = new THREE.Vector3().lerpVectors(vertices[vi], centroid, bevelRatio);
      vertexCorners[vi].push(sp);
      return sp;
    });

    const ptUV = (p) => {
      const rel = new THREE.Vector3().subVectors(p, centroid);
      return [0.5 + rel.dot(tAxis) * 0.85, 0.5 + rel.dot(bAxis) * 0.85];
    };

    for (let i = 1; i < sPts.length - 1; i++) {
      pushOutwardTri(sPts[0], sPts[i], sPts[i + 1], ptUV(sPts[0]), ptUV(sPts[i]), ptUV(sPts[i + 1]));
    }

    for (let i = 0; i < f.length; i++) {
      const u = f[i];
      const v = f[(i + 1) % f.length];
      edgeMap.set(`${u}_${v}`, { p1: sPts[i], p2: sPts[(i + 1) % f.length] });
    }
  });

  const visitedEdges = new Set();
  for (const [key, e1] of edgeMap.entries()) {
    const [u, v] = key.split("_");
    const revKey = `${v}_${u}`;
    if (visitedEdges.has(key) || visitedEdges.has(revKey)) continue;
    const e2 = edgeMap.get(revKey);
    if (!e2) continue;
    visitedEdges.add(key);
    visitedEdges.add(revKey);

    pushOutwardTri(e1.p1, e2.p2, e2.p1, [0, 0], [1, 0], [1, 1]);
    pushOutwardTri(e1.p1, e2.p1, e1.p2, [0, 0], [1, 1], [0, 1]);
  }

  vertexCorners.forEach((pts, vi) => {
    if (pts.length < 3) return;
    const axis = vertices[vi].clone().normalize();
    const avg = new THREE.Vector3();
    pts.forEach((p) => avg.add(p));
    avg.divideScalar(pts.length);

    const ref = Math.abs(axis.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const uAxis = new THREE.Vector3().crossVectors(ref, axis).normalize();
    const vAxis = new THREE.Vector3().crossVectors(axis, uAxis).normalize();

    const sorted = [...pts].sort((pa, pb) => {
      const da = new THREE.Vector3().subVectors(pa, avg);
      const db = new THREE.Vector3().subVectors(pb, avg);
      return Math.atan2(da.dot(vAxis), da.dot(uAxis)) - Math.atan2(db.dot(vAxis), db.dot(uAxis));
    });

    for (let i = 1; i < sorted.length - 1; i++) {
      pushOutwardTri(sorted[0], sorted[i], sorted[i + 1], [0.5, 0.5], [0.6, 0.5], [0.5, 0.6]);
    }
  });

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

// 4D Гиперкуб (16 вершин, 32 ребра) для Тессеракта (d36) и орбит 5D (d64)
const HYPERCUBE_VERTS_4D = [];
for (let i = 0; i < 16; i++) {
  HYPERCUBE_VERTS_4D.push([
    i & 1 ? 1 : -1,
    i & 2 ? 1 : -1,
    i & 4 ? 1 : -1,
    i & 8 ? 1 : -1
  ]);
}
const HYPERCUBE_EDGES_4D = [];
for (let i = 0; i < 16; i++) {
  for (let b = 0; b < 4; b++) {
    const j = i ^ (1 << b);
    if (j > i) HYPERCUBE_EDGES_4D.push([i, j]);
  }
}

function projectHypercubeIntoBuffer(posAttr, aXW, aYW, aZW, scale = 0.42) {
  const cXW = Math.cos(aXW), sXW = Math.sin(aXW);
  const cYW = Math.cos(aYW), sYW = Math.sin(aYW);
  const cZW = Math.cos(aZW), sZW = Math.sin(aZW);

  const proj = new Array(16);
  for (let i = 0; i < 16; i++) {
    let [x, y, z, w] = HYPERCUBE_VERTS_4D[i];

    // Поворот в плоскости XW
    const x1 = x * cXW - w * sXW;
    const w1 = x * sXW + w * cXW;
    x = x1; w = w1;

    // Поворот в плоскости YW
    const y1 = y * cYW - w * sYW;
    const w2 = y * sYW + w * cYW;
    y = y1; w = w2;

    // Поворот в плоскости ZW
    const z1 = z * cZW - w * sZW;
    const w3 = z * sZW + w * cZW;
    z = z1; w = w3;

    const p = scale / (2.35 - w * 0.65);
    proj[i] = [x * p, y * p, z * p];
  }

  let ptr = 0;
  const arr = posAttr.array;
  for (let e = 0; e < HYPERCUBE_EDGES_4D.length; e++) {
    const [a, b] = HYPERCUBE_EDGES_4D[e];
    const pa = proj[a];
    const pb = proj[b];
    arr[ptr++] = pa[0]; arr[ptr++] = pa[1]; arr[ptr++] = pa[2];
    arr[ptr++] = pb[0]; arr[ptr++] = pb[1]; arr[ptr++] = pb[2];
  }
  posAttr.needsUpdate = true;
}

function createPolyhedronData(type) {
  if (polyDataCache.has(type)) return polyDataCache.get(type);

  // Старшие измерения (4D Тессеракт и 5D Сингулярность)
  if (type === "d36") {
    const d6 = createPolyhedronData("d6");
    const data = {
      type: "d36",
      maxVal: 36,
      dim: 4,
      geometry: d6.geometry,
      cannonShape: new CANNON.Box(new CANNON.Vec3(0.49, 0.49, 0.49)),
      faceInfos: d6.faceInfos,
      vertices: d6.vertices
    };
    polyDataCache.set("d36", data);
    return data;
  }

  if (type === "d64") {
    const d20 = createPolyhedronData("d20");
    const data = {
      type: "d64",
      maxVal: 64,
      dim: 5,
      geometry: d20.geometry,
      cannonShape: d20.cannonShape,
      faceInfos: d20.faceInfos,
      vertices: d20.vertices
    };
    polyDataCache.set("d64", data);
    return data;
  }

  const phi = (1 + Math.sqrt(5)) / 2;
  const invPhi = 1 / phi;
  let vertices = [];
  let rawFaces = [];
  let values = [];
  let d10Meta = null;
  let bevelRatio = 0.085;
  let decalSize = 0.5;
  let isTriangle = false;
  const maxVal = DICE_META[type] ? DICE_META[type].max : parseInt(type.slice(1), 10);

  if (type === "d4") {
    const R = 0.74;
    const raw = [
      [1, 1, 1],
      [1, -1, -1],
      [-1, 1, -1],
      [-1, -1, 1]
    ];
    vertices = raw.map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(R));
    rawFaces = [
      [1, 2, 3],
      [0, 3, 2],
      [0, 1, 3],
      [0, 2, 1]
    ];
    values = [1, 2, 3, 4];
    bevelRatio = 0.09;
  } else if (type === "d6") {
    const h = 0.47;
    vertices = [
      new THREE.Vector3(-h, -h, -h),
      new THREE.Vector3(h, -h, -h),
      new THREE.Vector3(h, h, -h),
      new THREE.Vector3(-h, h, -h),
      new THREE.Vector3(-h, -h, h),
      new THREE.Vector3(h, -h, h),
      new THREE.Vector3(h, h, h),
      new THREE.Vector3(-h, h, h)
    ];
    rawFaces = [
      [3, 2, 6, 7],
      [0, 4, 5, 1],
      [1, 5, 6, 2],
      [0, 3, 7, 4],
      [4, 7, 6, 5],
      [0, 1, 2, 3]
    ];
    values = [6, 1, 3, 4, 2, 5];
    bevelRatio = 0.12;
    decalSize = 0.74;
  } else if (type === "d8") {
    const R = 0.68;
    vertices = [
      new THREE.Vector3(0, R, 0),
      new THREE.Vector3(0, -R, 0),
      new THREE.Vector3(R, 0, 0),
      new THREE.Vector3(-R, 0, 0),
      new THREE.Vector3(0, 0, R),
      new THREE.Vector3(0, 0, -R)
    ];
    rawFaces = [
      [0, 4, 2],
      [0, 2, 5],
      [0, 5, 3],
      [0, 3, 4],
      [1, 2, 4],
      [1, 5, 2],
      [1, 3, 5],
      [1, 4, 3]
    ];
    values = [1, 3, 5, 7, 4, 2, 8, 6];
    bevelRatio = 0.085;
    decalSize = 0.52;
    isTriangle = true;
  } else if (type === "d10") {
    const H = 0.64;
    const r = 0.62;
    const cos36 = Math.cos(Math.PI / 5);
    const h = H * ((1 - cos36) / (1 + cos36));
    vertices.push(new THREE.Vector3(0, H, 0));
    vertices.push(new THREE.Vector3(0, -H, 0));
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const y = i % 2 === 0 ? h : -h;
      vertices.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)));
    }
    d10Meta = [];
    for (let k = 0; k < 5; k++) {
      const a = 2 + 2 * k;
      const b = 2 + 2 * k + 1;
      const c = 2 + ((2 * k + 2) % 10);
      rawFaces.push([0, a, b, c]);
      d10Meta.push({ pole: 0, s1: a, tip: b, s2: c });
    }
    for (let k = 0; k < 5; k++) {
      const a = 2 + 2 * k + 1;
      const b = 2 + ((2 * k + 2) % 10);
      const c = 2 + ((2 * k + 3) % 10);
      rawFaces.push([1, a, b, c]);
      d10Meta.push({ pole: 1, s1: a, tip: b, s2: c });
    }
    values = [1, 3, 5, 7, 9, 6, 8, 10, 2, 4];
    bevelRatio = 0.08;
    decalSize = 0.46;
  } else if (type === "d12") {
    const R = 0.64;
    const dodecaRaw = [];
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) dodecaRaw.push([sx, sy, sz]);
      }
    }
    for (const s1 of [-1, 1]) {
      for (const s2 of [-1, 1]) {
        dodecaRaw.push([0, s1 * invPhi, s2 * phi]);
        dodecaRaw.push([s1 * invPhi, s2 * phi, 0]);
        dodecaRaw.push([s1 * phi, 0, s2 * invPhi]);
      }
    }
    vertices = dodecaRaw.map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(R));

    const faceDirs = [];
    for (const s1 of [-1, 1]) {
      for (const s2 of [-1, 1]) {
        faceDirs.push(new THREE.Vector3(s1, 0, s2 * phi).normalize());
        faceDirs.push(new THREE.Vector3(s1 * phi, s2, 0).normalize());
        faceDirs.push(new THREE.Vector3(0, s1 * phi, s2).normalize());
      }
    }
    rawFaces = faceDirs.map((dir) => {
      const ranked = vertices
        .map((v, idx) => ({ idx, d: v.dot(dir) }))
        .sort((a, b) => b.d - a.d)
        .slice(0, 5)
        .map((o) => o.idx);
      return sortIndicesCCW(vertices, ranked, dir);
    });
    values = pairOppositeFaces(faceDirs, 12);
    bevelRatio = 0.085;
    decalSize = 0.54;
  } else if (type === "d20") {
    const R = 0.66;
    const icoRaw = [];
    for (const s1 of [-1, 1]) {
      for (const s2 of [-1, 1]) {
        icoRaw.push([s1, 0, s2 * phi]);
        icoRaw.push([s1 * phi, s2, 0]);
        icoRaw.push([0, s1 * phi, s2]);
      }
    }
    vertices = icoRaw.map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(R));

    const faceDirs = [];
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) faceDirs.push(new THREE.Vector3(sx, sy, sz).normalize());
      }
    }
    for (const s1 of [-1, 1]) {
      for (const s2 of [-1, 1]) {
        faceDirs.push(new THREE.Vector3(0, s1 * invPhi, s2 * phi).normalize());
        faceDirs.push(new THREE.Vector3(s1 * invPhi, s2 * phi, 0).normalize());
        faceDirs.push(new THREE.Vector3(s1 * phi, 0, s2 * invPhi).normalize());
      }
    }
    rawFaces = faceDirs.map((dir) => {
      const ranked = vertices
        .map((v, idx) => ({ idx, d: v.dot(dir) }))
        .sort((a, b) => b.d - a.d)
        .slice(0, 3)
        .map((o) => o.idx);
      return sortIndicesCCW(vertices, ranked, dir);
    });
    values = pairOppositeFaces(faceDirs, 20);
    bevelRatio = 0.08;
    decalSize = 0.40;
    isTriangle = true;
  }

  const faces = rawFaces.map((f) => ensureOutwardWinding(vertices, f));

  const faceInfos = faces.map((f, fIdx) => {
    const a = vertices[f[0]];
    const b = vertices[f[1]];
    const c = vertices[f[2]];
    const normal = new THREE.Vector3()
      .crossVectors(new THREE.Vector3().subVectors(b, a), new THREE.Vector3().subVectors(c, a))
      .normalize();

    const center = new THREE.Vector3();
    let upHint;

    if (type === "d10" && d10Meta) {
      const m = d10Meta[fIdx];
      center
        .addScaledVector(vertices[m.pole], 0.16)
        .addScaledVector(vertices[m.s1], 0.31)
        .addScaledVector(vertices[m.tip], 0.22)
        .addScaledVector(vertices[m.s2], 0.31);
      upHint = new THREE.Vector3().subVectors(vertices[m.pole], center).normalize();
    } else {
      f.forEach((vi) => center.add(vertices[vi]));
      center.divideScalar(f.length);
      if (type === "d6") {
        upHint = new THREE.Vector3().subVectors(vertices[f[1]], vertices[f[0]]).normalize();
      } else {
        upHint = new THREE.Vector3().subVectors(vertices[f[0]], center).normalize();
      }
    }

    const zAxis = normal.clone().normalize();
    const yRaw = upHint.clone().addScaledVector(zAxis, -upHint.dot(zAxis)).normalize();
    const xAxis = new THREE.Vector3().crossVectors(yRaw, zAxis).normalize();
    const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
    const decalQuat = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis)
    );
    const decalPos = center.clone().addScaledVector(normal, 0.008);

    let d4TriGeom = null;
    if (type === "d4") {
      const triPts = f.map((vi) =>
        new THREE.Vector3().lerpVectors(vertices[vi], center, 0.09).addScaledVector(normal, 0.008)
      );
      d4TriGeom = new THREE.BufferGeometry();
      d4TriGeom.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(
          [
            triPts[0].x, triPts[0].y, triPts[0].z,
            triPts[1].x, triPts[1].y, triPts[1].z,
            triPts[2].x, triPts[2].y, triPts[2].z
          ],
          3
        )
      );
      d4TriGeom.setAttribute(
        "uv",
        new THREE.Float32BufferAttribute([0.5, 0.9195, 0.0801, 0.1922, 0.9199, 0.1922], 2)
      );
      d4TriGeom.computeVertexNormals();
    }

    return {
      indices: f,
      normal,
      center,
      decalPos,
      decalQuat,
      d4TriGeom,
      value: values[fIdx]
    };
  });

  const geometry = buildBeveledGeometry(vertices, faces, bevelRatio);
  const planeGeom = type === "d4" ? null : new THREE.PlaneGeometry(decalSize, decalSize);

  const cannonShape =
    type === "d6"
      ? new CANNON.Box(new CANNON.Vec3(0.47, 0.47, 0.47))
      : new CANNON.ConvexPolyhedron({
          vertices: vertices.map((v) => new CANNON.Vec3(v.x, v.y, v.z)),
          faces: faces.map((f) => [...f])
        });

  const data = {
    type,
    maxVal,
    dim: 3,
    vertices,
    faces,
    faceInfos,
    geometry,
    planeGeom,
    cannonShape,
    isTriangle
  };
  polyDataCache.set(type, data);
  return data;
}

export function createDieVisual(type, matKey) {
  const data = createPolyhedronData(type);
  const group = new THREE.Group();
  let dynamicMeta = null;

  // 4D ТЕССЕРАКТ (d36): честная 4D-проекция гиперкуба внутри хрустальной призмы
  if (type === "d36") {
    const { crystalShellMat: shellMat, tesseractLineMat: lineMat } = getHigherDimSharedMaterials();
    const shell = new THREE.Mesh(data.geometry, shellMat);
    shell.scale.setScalar(1.04);
    shell.castShadow = true;
    shell.renderOrder = 2;
    group.add(shell);

    const linePos = new Float32Array(HYPERCUBE_EDGES_4D.length * 2 * 3);
    const lineGeom = new THREE.BufferGeometry();
    lineGeom.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
    projectHypercubeIntoBuffer(lineGeom.attributes.position, 0.3, 0.5, 0.2, 0.54);

    const lines = new THREE.LineSegments(lineGeom, lineMat);
    lines.renderOrder = 1;
    group.add(lines);

    const coreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.9, 1.8, 2.4),
      toneMapped: false
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), coreMat);
    core.renderOrder = 0;
    group.add(core);

    dynamicMeta = {
      kind: "4d",
      lineGeom,
      core,
      aXW: Math.random() * 6,
      aYW: Math.random() * 6,
      aZW: Math.random() * 6
    };
    return { group, data, dynamicMeta };
  }

  // 5D СИНГУЛЯРНОСТЬ (d64): горизонт событий + вращающиеся кольца астролябии + 4D/5D проекция
  if (type === "d64") {
    const { goldWireMat: ringMat, hyper5DLineMat: lineMat } = getHigherDimSharedMaterials();
    const core = new THREE.Mesh(data.geometry, getSingularityCoreMaterial());
    core.scale.setScalar(0.68);
    core.castShadow = true;
    group.add(core);

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.024, 8, 36), ringMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.02, 8, 36), ringMat);
    ring2.rotation.x = Math.PI / 2;
    group.add(ring1, ring2);

    const linePos = new Float32Array(HYPERCUBE_EDGES_4D.length * 2 * 3);
    const lineGeom = new THREE.BufferGeometry();
    lineGeom.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
    projectHypercubeIntoBuffer(lineGeom.attributes.position, 0.5, 0.2, 0.7, 0.62);
    const lines = new THREE.LineSegments(lineGeom, lineMat);
    group.add(lines);

    dynamicMeta = {
      kind: "5d",
      lineGeom,
      ring1,
      ring2,
      core,
      aXW: Math.random() * 6,
      aYW: Math.random() * 6,
      aZW: Math.random() * 6
    };
    return { group, data, dynamicMeta };
  }

  // Обычные 3D многогранники (d4..d20)
  if (matKey === "ruby") {
    const gemMesh = new THREE.Mesh(data.geometry, getRubyGemShaderMaterial());
    gemMesh.castShadow = true;
    gemMesh.receiveShadow = true;
    gemMesh.renderOrder = 1;
    group.add(gemMesh);
  } else {
    const bodyMesh = new THREE.Mesh(data.geometry, getDieMaterial(matKey));
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    bodyMesh.renderOrder = 1;
    group.add(bodyMesh);
  }

  if (type === "d4") {
    data.faceInfos.forEach((fi) => {
      const vals = fi.indices.map((vi) => vi + 1);
      const tex = getD4FaceTexture(vals, matKey);
      const dMat = getDecalMaterial(`d4_${vals.join("_")}_${matKey}`, tex);
      const mesh = new THREE.Mesh(fi.d4TriGeom, dMat);
      mesh.renderOrder = 2;
      group.add(mesh);
    });
  } else {
    data.faceInfos.forEach((fi) => {
      const tex = getNumberTexture(fi.value, matKey, data.maxVal, data.isTriangle);
      const dMat = getDecalMaterial(`n_${fi.value}_${matKey}_${data.maxVal}_${data.isTriangle ? 1 : 0}`, tex);
      const decal = new THREE.Mesh(data.planeGeom, dMat);
      decal.position.copy(fi.decalPos);
      decal.quaternion.copy(fi.decalQuat);
      decal.renderOrder = 2;
      group.add(decal);
    });
  }

  return { group, data, dynamicMeta };
}

export function updateDynamicDie(die, dt, now) {
  const m = die.dynamicMeta;
  if (!m) return;
  const spinBoost = die.body ? Math.min(8, die.body.angularVelocity.length()) : 0;
  const spd = 0.85 + spinBoost * 0.55;
  m.aXW += dt * spd * 1.15;
  m.aYW += dt * spd * 0.78;
  m.aZW += dt * spd * 0.52;

  if (m.kind === "4d") {
    projectHypercubeIntoBuffer(m.lineGeom.attributes.position, m.aXW, m.aYW, m.aZW, 0.55);
    m.core.rotation.set(now * 0.002, now * 0.003, 0);
    const pulse = 0.9 + 0.2 * Math.sin(now * 0.005);
    m.core.scale.setScalar(pulse);
  } else if (m.kind === "5d") {
    projectHypercubeIntoBuffer(m.lineGeom.attributes.position, m.aXW, m.aYW, m.aZW, 0.64);
    m.ring1.rotation.z += dt * (1.8 + spinBoost * 0.4);
    m.ring1.rotation.x += dt * 0.9;
    m.ring2.rotation.y -= dt * (2.2 + spinBoost * 0.45);
    m.ring2.rotation.z += dt * 0.7;
  }
}

export function disposeDynamicDie(die) {
  if (die && die.dynamicMeta && die.dynamicMeta.lineGeom) {
    die.dynamicMeta.lineGeom.dispose();
  }
}

const _tmpReadVec = new THREE.Vector3();
export function readDieValue(die, rollNonce = 0) {
  const { data, mesh } = die;
  const q = mesh.quaternion;

  // Для 4D и 5D значение равномерно привязано к итоговой 4D-фазе + ориентации броска
  if (data.type === "d36" || data.type === "d64") {
    const maxV = data.maxVal;
    const phase = die.dynamicMeta ? die.dynamicMeta.aXW * 17.3 + die.dynamicMeta.aYW * 31.7 : 0;
    const h = Math.abs(
      Math.sin(q.x * 127.1 + q.y * 311.7 + q.z * 74.7 + q.w * 191.3 + phase + rollNonce * 43.1) * 43758.5453
    );
    const val = Math.floor((h - Math.floor(h)) * maxV) + 1;
    return { value: val, maxVal: maxV, alignment: 1.0 };
  }

  if (data.type === "d4") {
    let bestY = -Infinity;
    let bestIdx = 0;
    for (let i = 0; i < data.vertices.length; i++) {
      _tmpReadVec.copy(data.vertices[i]).normalize().applyQuaternion(q);
      if (_tmpReadVec.y > bestY) {
        bestY = _tmpReadVec.y;
        bestIdx = i;
      }
    }
    return { value: bestIdx + 1, maxVal: 4, alignment: bestY };
  }

  let bestY = -Infinity;
  let bestVal = 1;
  for (let i = 0; i < data.faceInfos.length; i++) {
    const fi = data.faceInfos[i];
    _tmpReadVec.copy(fi.normal).applyQuaternion(q);
    if (_tmpReadVec.y > bestY) {
      bestY = _tmpReadVec.y;
      bestVal = fi.value;
    }
  }
  return { value: bestVal, maxVal: data.maxVal, alignment: bestY };
}
