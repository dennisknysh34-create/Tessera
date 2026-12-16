import * as THREE from "three";
import * as CANNON from "cannon-es";

export const DICE_TYPES = ["d4", "d6", "d8", "d10", "d12", "d20"];

export const MATERIALS = {
  wood: {
    name: "Дуб",
    swatch: "#6b4423",
    ink: "#f6ebd0",
    inkStroke: "#140802",
    sparkColor: 0xf4c873
  },
  bronze: {
    name: "Бронза",
    swatch: "#c79248",
    ink: "#fff5d4",
    inkStroke: "#241305",
    sparkColor: 0xffd27a
  },
  ruby: {
    name: "Рубин",
    swatch: "#d4143e",
    ink: "#fff3cc",
    inkStroke: "#260208",
    sparkColor: 0xff547c
  },
  obsidian: {
    name: "Обсидиан",
    swatch: "#1b1b26",
    ink: "#ffd86e",
    inkStroke: "#040407",
    sparkColor: 0xffb845
  }
};

let maxAnisotropy = 4;
export function setMaxAnisotropy(val) {
  maxAnisotropy = Math.max(1, Math.min(val || 4, 8));
}

const materialCache = new Map();
const numberTexCache = new Map();
const d4TexCache = new Map();
const decalMatCache = new Map();
const polyDataCache = new Map();

let rubyCoreMat = null;
let rubyFacetMat = null;

function getRubyInnerMaterials() {
  if (!rubyCoreMat) {
    // Светящееся ядро самоцвета (запускает мягкий HDR-bloom из глубины камня)
    rubyCoreMat = new THREE.MeshStandardMaterial({
      color: 0xff1648,
      emissive: 0xff1a4b,
      emissiveIntensity: 2.35,
      roughness: 0.2,
      metalness: 0.25,
      flatShading: true
    });
  }
  if (!rubyFacetMat) {
    // Внутренний зеркальный павильон, отражающий HDR-свет сквозь грани рубина
    rubyFacetMat = new THREE.MeshStandardMaterial({
      color: 0xff3b68,
      emissive: 0x6b021a,
      emissiveIntensity: 0.75,
      roughness: 0.06,
      metalness: 0.95,
      envMapIntensity: 2.4,
      flatShading: true,
      transparent: true,
      opacity: 0.55
    });
  }
  return { rubyCoreMat, rubyFacetMat };
}

// Преобразование карты высот в настоящую tangent-space Normal Map через оператор Собеля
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
  // Normal map обязана оставаться в линейном пространстве (без SRGBColorSpace)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function buildProceduralMaps(matKey) {
  const size = 256;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d");

  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hctx = heightCanvas.getContext("2d");
  hctx.fillStyle = "#808080";
  hctx.fillRect(0, 0, size, size);

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext("2d");

  let emissiveMap = null;
  let normalStrength = 2.4;

  if (matKey === "wood") {
    normalStrength = 2.8;
    rctx.fillStyle = "#a8a8a8";
    rctx.fillRect(0, 0, size, size);

    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, "#7f4e28");
    grad.addColorStop(0.5, "#593317");
    grad.addColorStop(1, "#744522");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Волокна и поры дуба
    for (let i = 0; i < 110; i++) {
      const y = (i / 110) * size;
      const dark = i % 2 === 0;
      const phase = i * 0.63;
      const amp = 3 + (i % 4) * 1.3;

      const trace = (c) => {
        c.beginPath();
        c.moveTo(0, y);
        for (let x = 0; x <= size; x += 24) {
          c.lineTo(x, y + Math.sin(x * 0.035 + phase) * amp);
        }
        c.stroke();
      };

      ctx.strokeStyle = dark ? "rgba(24,10,3,0.44)" : "rgba(165,112,62,0.24)";
      ctx.lineWidth = 1.2 + (i % 3) * 0.8;
      trace(ctx);

      hctx.strokeStyle = dark ? "rgba(55,55,55,0.65)" : "rgba(195,195,195,0.42)";
      hctx.lineWidth = 1.6;
      trace(hctx);

      rctx.strokeStyle = dark ? "rgba(225,225,225,0.55)" : "rgba(115,115,115,0.35)";
      rctx.lineWidth = 1.6;
      trace(rctx);
    }
  } else if (matKey === "bronze") {
    normalStrength = 2.2;
    rctx.fillStyle = "#3a3a3a";
    rctx.fillRect(0, 0, size, size);

    const grad = ctx.createRadialGradient(size * 0.35, size * 0.32, 8, size * 0.5, size * 0.5, size * 0.8);
    grad.addColorStop(0, "#f2c672");
    grad.addColorStop(0.52, "#c68b3e");
    grad.addColorStop(1, "#704618");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Кованые микроуглубления + тонкие царапины шлифовки
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 1.5 + Math.random() * 5.5;
      const dimple = Math.random() > 0.45;
      ctx.fillStyle = dimple ? "rgba(42,22,5,0.16)" : "rgba(255,240,192,0.12)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      hctx.fillStyle = dimple ? "rgba(75,75,75,0.32)" : "rgba(175,175,175,0.26)";
      hctx.beginPath();
      hctx.arc(x, y, r, 0, Math.PI * 2);
      hctx.fill();

      rctx.fillStyle = dimple ? "rgba(118,118,118,0.34)" : "rgba(42,42,42,0.34)";
      rctx.beginPath();
      rctx.arc(x, y, r, 0, Math.PI * 2);
      rctx.fill();
    }

    for (let i = 0; i < 160; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const len = 14 + Math.random() * 34;
      const a = Math.random() * Math.PI;
      hctx.strokeStyle = "rgba(155,155,155,0.25)";
      hctx.lineWidth = 0.8;
      hctx.beginPath();
      hctx.moveTo(x, y);
      hctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      hctx.stroke();

      rctx.strokeStyle = "rgba(95,95,95,0.28)";
      rctx.lineWidth = 0.8;
      rctx.beginPath();
      rctx.moveTo(x, y);
      rctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      rctx.stroke();
    }
  } else if (matKey === "obsidian") {
    normalStrength = 3.2;
    // Само стекло ультра-гладкое (почти зеркало), шероховатые только жилы
    rctx.fillStyle = "#101010";
    rctx.fillRect(0, 0, size, size);

    const emCanvas = document.createElement("canvas");
    emCanvas.width = size;
    emCanvas.height = size;
    const ectx = emCanvas.getContext("2d");
    ectx.fillStyle = "#000000";
    ectx.fillRect(0, 0, size, size);

    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, "#12121d");
    grad.addColorStop(0.5, "#050509");
    grad.addColorStop(1, "#11101b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Раковистые волны вулканического стекла на карте высот
    for (let i = 0; i < 24; i++) {
      const cx = Math.random() * size;
      const cy = Math.random() * size;
      const r = 18 + Math.random() * 42;
      hctx.strokeStyle = i % 2 === 0 ? "rgba(150,150,150,0.22)" : "rgba(105,105,105,0.22)";
      hctx.lineWidth = 4;
      hctx.beginPath();
      hctx.arc(cx, cy, r, 0, Math.PI * 1.4);
      hctx.stroke();
    }

    // Расплавленные золотые жилы кинцуги
    for (let i = 0; i < 11; i++) {
      const pts = [];
      let x = Math.random() * size;
      let y = 0;
      pts.push([x, y]);
      while (y < size) {
        x += (Math.random() - 0.5) * 32;
        y += 14 + Math.random() * 18;
        pts.push([x, y]);
      }

      const drawVein = (targetCtx, stroke, width) => {
        targetCtx.strokeStyle = stroke;
        targetCtx.lineWidth = width;
        targetCtx.lineCap = "round";
        targetCtx.lineJoin = "round";
        targetCtx.beginPath();
        pts.forEach(([px, py], idx) => (idx === 0 ? targetCtx.moveTo(px, py) : targetCtx.lineTo(px, py)));
        targetCtx.stroke();
      };

      const major = i % 2 === 0;
      drawVein(ctx, major ? "rgba(255, 212, 96, 0.92)" : "rgba(255, 224, 140, 0.45)", major ? 2.2 : 1.0);
      drawVein(ectx, major ? "rgba(255, 184, 58, 1.0)" : "rgba(215, 130, 32, 0.55)", major ? 2.6 : 1.1);
      drawVein(hctx, "rgba(235,235,235,0.75)", major ? 2.4 : 1.2);
      drawVein(rctx, "rgba(75,75,75,0.8)", major ? 2.6 : 1.4);
    }

    emissiveMap = new THREE.CanvasTexture(emCanvas);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;
  } else if (matKey === "ruby") {
    // Лёгкие кристаллические микровключения для рубина
    normalStrength = 0.7;
    rctx.fillStyle = "#0a0a0a";
    rctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 40; i++) {
      hctx.strokeStyle = i % 2 === 0 ? "rgba(155,155,155,0.22)" : "rgba(105,105,105,0.22)";
      hctx.lineWidth = 1.5;
      hctx.beginPath();
      const x = Math.random() * size;
      const y = Math.random() * size;
      hctx.moveTo(x, y);
      hctx.lineTo(x + (Math.random() - 0.5) * 70, y + (Math.random() - 0.5) * 70);
      hctx.stroke();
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
    const { normalMap } = buildProceduralMaps("ruby");
    mat = new THREE.MeshPhysicalMaterial({
      color: 0xd90b38,
      emissive: 0x38020f,
      emissiveIntensity: 0.4,
      normalMap,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughness: 0.035,
      metalness: 0.02,
      transmission: 0.74,
      thickness: 1.8,
      ior: 1.77,
      attenuationColor: new THREE.Color(0x9e0026),
      attenuationDistance: 0.85,
      clearcoat: 1.0,
      clearcoatRoughness: 0.015,
      iridescence: 0.28,
      iridescenceIOR: 1.5,
      specularIntensity: 1.0,
      specularColor: new THREE.Color(0xffd6e0),
      envMapIntensity: 1.7
    });
  } else if (matKey === "obsidian") {
    const { map, normalMap, roughnessMap, emissiveMap } = buildProceduralMaps("obsidian");
    mat = new THREE.MeshPhysicalMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap,
      roughness: 0.85,
      metalness: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.025,
      emissive: new THREE.Color(0xffb440),
      emissiveMap,
      emissiveIntensity: 1.75,
      envMapIntensity: 1.45
    });
  } else if (matKey === "bronze") {
    const { map, normalMap, roughnessMap } = buildProceduralMaps("bronze");
    mat = new THREE.MeshPhysicalMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap,
      roughness: 0.92,
      metalness: 0.96,
      clearcoat: 0.22,
      clearcoatRoughness: 0.14,
      emissive: new THREE.Color(0x1f1102),
      emissiveIntensity: 0.12,
      envMapIntensity: 1.55
    });
  } else {
    const { map, normalMap, roughnessMap } = buildProceduralMaps("wood");
    mat = new THREE.MeshPhysicalMaterial({
      map,
      normalMap,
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
    // Держим яркость чуть ниже порога Bloom (1.02), чтобы цифры всегда были бритвенно чёткими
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

  const cfg = MATERIALS[matKey] || MATERIALS.wood;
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

  const cfg = MATERIALS[matKey] || MATERIALS.wood;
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

function createPolyhedronData(type) {
  if (polyDataCache.has(type)) return polyDataCache.get(type);

  const phi = (1 + Math.sqrt(5)) / 2;
  const invPhi = 1 / phi;
  let vertices = [];
  let rawFaces = [];
  let values = [];
  let d10Meta = null;
  let bevelRatio = 0.085;
  let decalSize = 0.5;
  let isTriangle = false;
  const maxVal = parseInt(type.slice(1), 10);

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

  if (matKey === "ruby") {
    const { rubyCoreMat: coreMat, rubyFacetMat: facetMat } = getRubyInnerMaterials();
    const core = new THREE.Mesh(data.geometry, coreMat);
    core.scale.setScalar(0.44);
    core.rotation.set(0.4, 0.6, 0.25);
    core.renderOrder = 0;
    group.add(core);

    const pavilion = new THREE.Mesh(data.geometry, facetMat);
    pavilion.scale.setScalar(0.74);
    pavilion.rotation.set(-0.28, 0.45, -0.2);
    pavilion.renderOrder = 0;
    group.add(pavilion);
  }

  const bodyMesh = new THREE.Mesh(data.geometry, getDieMaterial(matKey));
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyMesh.renderOrder = 1;
  group.add(bodyMesh);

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

  return { group, data };
}

const _tmpReadVec = new THREE.Vector3();
export function readDieValue(die) {
  const { data, mesh } = die;
  const q = mesh.quaternion;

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
