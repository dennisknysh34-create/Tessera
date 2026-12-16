import * as THREE from "three";
import * as CANNON from "cannon-es";

export const DICE_TYPES = ["d4", "d6", "d8", "d10", "d12", "d20"];

export const MATERIALS = {
  wood: {
    name: "Дуб",
    swatch: "#6b4423",
    ink: "#fff5d6",
    inkStroke: "#140903",
    sparkColor: 0xf4c873
  },
  bronze: {
    name: "Бронза",
    swatch: "#c79248",
    ink: "#fff8db",
    inkStroke: "#211205",
    sparkColor: 0xffd27a
  },
  ruby: {
    name: "Рубин",
    swatch: "#b81230",
    ink: "#fff4cc",
    inkStroke: "#260209",
    sparkColor: 0xff5a7a
  },
  obsidian: {
    name: "Обсидиан",
    swatch: "#1c1c28",
    ink: "#ffd86e",
    inkStroke: "#040407",
    sparkColor: 0xffb84d
  }
};

let maxAnisotropy = 4;
export function setMaxAnisotropy(val) {
  maxAnisotropy = Math.max(1, Math.min(val || 4, 8));
}

const materialCache = new Map();
const numberTexCache = new Map();
const d4TexCache = new Map();
const polyDataCache = new Map();
let rubyCoreMat = null;

function getRubyCoreMaterial() {
  if (rubyCoreMat) return rubyCoreMat;
  rubyCoreMat = new THREE.MeshStandardMaterial({
    color: 0xff1e4d,
    emissive: 0x9e0526,
    emissiveIntensity: 1.35,
    roughness: 0.25,
    metalness: 0.35,
    flatShading: true
  });
  return rubyCoreMat;
}

function buildProceduralTextures(matKey) {
  const size = 256;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d");

  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, size, size);

  if (matKey === "wood") {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, "#754a28");
    grad.addColorStop(0.5, "#573419");
    grad.addColorStop(1, "#6d4323");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 95; i++) {
      const y = (i / 95) * size;
      ctx.strokeStyle = i % 2 === 0 ? "rgba(30,14,5,0.36)" : "rgba(145,98,54,0.22)";
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.03 + i * 0.7) * 4);
      }
      ctx.stroke();

      bctx.strokeStyle = i % 2 === 0 ? "rgba(85,85,85,0.45)" : "rgba(170,170,170,0.3)";
      bctx.lineWidth = 1.5;
      bctx.beginPath();
      bctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 32) {
        bctx.lineTo(x, y + Math.sin(x * 0.03 + i * 0.7) * 4);
      }
      bctx.stroke();
    }
  } else if (matKey === "bronze") {
    const grad = ctx.createRadialGradient(size * 0.38, size * 0.35, 10, size * 0.5, size * 0.5, size * 0.75);
    grad.addColorStop(0, "#e2b262");
    grad.addColorStop(0.55, "#b37f39");
    grad.addColorStop(1, "#6d471b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 460; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 1 + Math.random() * 5;
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,235,180,0.1)" : "rgba(42,24,6,0.14)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      bctx.fillStyle = Math.random() > 0.5 ? "rgba(160,160,160,0.24)" : "rgba(92,92,92,0.24)";
      bctx.beginPath();
      bctx.arc(x, y, r, 0, Math.PI * 2);
      bctx.fill();
    }
  } else if (matKey === "obsidian") {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, "#1d1d2a");
    grad.addColorStop(0.5, "#0b0b12");
    grad.addColorStop(1, "#181724");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 12; i++) {
      ctx.strokeStyle = i % 2 === 0 ? "rgba(242, 192, 82, 0.62)" : "rgba(255, 228, 150, 0.3)";
      ctx.lineWidth = i % 2 === 0 ? 1.8 : 0.9;
      ctx.beginPath();
      let x = Math.random() * size;
      let y = 0;
      ctx.moveTo(x, y);
      while (y < size) {
        x += (Math.random() - 0.5) * 28;
        y += 14 + Math.random() * 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();

      bctx.strokeStyle = "rgba(195,195,195,0.48)";
      bctx.lineWidth = 1.5;
      bctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

export function getDieMaterial(matKey) {
  if (materialCache.has(matKey)) return materialCache.get(matKey);

  let mat;
  if (matKey === "ruby") {
    mat = new THREE.MeshPhysicalMaterial({
      color: 0xc20f34,
      emissive: 0x26020b,
      emissiveIntensity: 0.32,
      roughness: 0.055,
      metalness: 0.04,
      transmission: 0.62,
      thickness: 1.55,
      ior: 1.77,
      attenuationColor: new THREE.Color(0x8a001e),
      attenuationDistance: 0.62,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.3
    });
  } else if (matKey === "obsidian") {
    const { map, bumpMap } = buildProceduralTextures("obsidian");
    mat = new THREE.MeshPhysicalMaterial({
      map,
      bumpMap,
      bumpScale: 0.012,
      roughness: 0.14,
      metalness: 0.35,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06,
      emissive: new THREE.Color(0x140d04),
      emissiveIntensity: 0.2,
      envMapIntensity: 1.75
    });
  } else if (matKey === "bronze") {
    const { map, bumpMap } = buildProceduralTextures("bronze");
    mat = new THREE.MeshPhysicalMaterial({
      map,
      bumpMap,
      bumpScale: 0.015,
      roughness: 0.28,
      metalness: 0.9,
      clearcoat: 0.25,
      clearcoatRoughness: 0.2,
      emissive: new THREE.Color(0x1a0e02),
      emissiveIntensity: 0.12,
      envMapIntensity: 1.65
    });
  } else {
    const { map, bumpMap } = buildProceduralTextures("wood");
    mat = new THREE.MeshPhysicalMaterial({
      map,
      bumpMap,
      bumpScale: 0.025,
      roughness: 0.58,
      metalness: 0.05,
      clearcoat: 0.22,
      clearcoatRoughness: 0.38,
      envMapIntensity: 1.15
    });
  }

  materialCache.set(matKey, mat);
  return mat;
}

function getNumberTexture(value, matKey, maxVal, isTriangle = false) {
  const key = `${value}_${matKey}_${maxVal}_${isTriangle ? 1 : 0}`;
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

  // Крупный жирный шрифт — максимально читаемый с экрана телефона
  let fontSize;
  if (isTriangle) {
    fontSize = twoDigit ? 235 : 295;
  } else {
    fontSize = twoDigit ? 270 : 340;
  }

  const cx = size / 2;
  // На треугольниках слегка сдвигаем цифру вниз к широкому основанию
  const cy = isTriangle ? size / 2 + 28 : size / 2 + 6;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${fontSize}px "Inter", -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;

  // Толстая контрастная тёмная обводка (эффект глубокой гравировки)
  ctx.strokeStyle = cfg.inkStroke;
  ctx.lineWidth = twoDigit ? 34 : 38;
  ctx.strokeText(text, cx, cy);

  // Основная яркая заливка
  ctx.fillStyle = isMax ? "#fff1a8" : cfg.ink;
  ctx.fillText(text, cx, cy);

  // Чёткая черта под 6 и 9 на кубах от d10 и выше
  if ((value === 6 || value === 9) && maxVal >= 10) {
    const uw = isTriangle ? 120 : 145;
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
  const key = `${vals.join("_")}_${matKey}`;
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
  ctx.font = `700 116px "Inter", -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.lineJoin = "round";

  corners.forEach((c, idx) => {
    const px = c.x + (center.x - c.x) * 0.37;
    const py = c.y + (center.y - c.y) * 0.37;
    const angle = Math.atan2(c.y - center.y, c.x - center.x) + Math.PI / 2;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.strokeStyle = cfg.inkStroke;
    ctx.lineWidth = 20;
    ctx.strokeText(String(vals[idx]), 0, 0);
    ctx.fillStyle = vals[idx] === 4 ? "#fff1a8" : cfg.ink;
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
  if (normal.dot(centroid) < 0) {
    return [...face].reverse();
  }
  return [...face];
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

function createPolyhedronData(type) {
  if (polyDataCache.has(type)) return polyDataCache.get(type);

  const phi = (1 + Math.sqrt(5)) / 2;
  const invPhi = 1 / phi;
  let vertices = [];
  let rawFaces = [];
  let values = [];
  let d10Meta = null;
  let bevelRatio = 0.08;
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
    bevelRatio = 0.085;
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
      [3, 2, 6, 7], // +Y = 6
      [0, 4, 5, 1], // -Y = 1
      [1, 5, 6, 2], // +X = 3
      [0, 3, 7, 4], // -X = 4
      [4, 7, 6, 5], // +Z = 2
      [0, 1, 2, 3]  // -Z = 5
    ];
    values = [6, 1, 3, 4, 2, 5];
    bevelRatio = 0.11;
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
    bevelRatio = 0.08;
    decalSize = 0.56;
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
    bevelRatio = 0.075;
    decalSize = 0.48;
  } else if (type === "d12") {
    // 20 вершин правильного додекаэдра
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

    // Точные 12 нормалей граней (двойственный икосаэдр согласованной хиральности)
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
    bevelRatio = 0.08;
    decalSize = 0.54;
  } else if (type === "d20") {
    // 12 вершин правильного икосаэдра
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

    // Точные 20 нормалей граней (двойственный додекаэдр согласованной хиральности)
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
    bevelRatio = 0.075;
    decalSize = 0.43;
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
        // Выравниваем цифру строго параллельно рёбрам куба
        upHint = new THREE.Vector3().subVectors(vertices[f[1]], vertices[f[0]]).normalize();
      } else {
        upHint = new THREE.Vector3().subVectors(vertices[f[0]], center).normalize();
      }
    }

    return {
      indices: f,
      normal,
      center,
      upHint,
      value: values[fIdx]
    };
  });

  const geometry = buildBeveledGeometry(vertices, faces, bevelRatio);

  let cannonShape;
  if (type === "d6") {
    cannonShape = new CANNON.Box(new CANNON.Vec3(0.47, 0.47, 0.47));
  } else {
    cannonShape = new CANNON.ConvexPolyhedron({
      vertices: vertices.map((v) => new CANNON.Vec3(v.x, v.y, v.z)),
      faces: faces.map((f) => [...f])
    });
  }

  const data = {
    type,
    maxVal,
    vertices,
    faces,
    faceInfos,
    geometry,
    cannonShape,
    decalSize,
    isTriangle
  };
  polyDataCache.set(type, data);
  return data;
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

  // 1. Плоские грани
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

  // 2. Фаски вдоль всех рёбер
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

  // 3. Угловые фаски на вершинах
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

export function createDieVisual(type, matKey) {
  const data = createPolyhedronData(type);
  const group = new THREE.Group();

  // Для рубина добавляем внутреннее светящееся гранёное ядро (даёт глубину самоцвета)
  if (matKey === "ruby") {
    const core = new THREE.Mesh(data.geometry, getRubyCoreMaterial());
    core.scale.setScalar(0.52);
    core.rotation.set(0.35, 0.55, 0.25);
    core.renderOrder = 0;
    group.add(core);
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
      const triPts = fi.indices.map((vi) =>
        new THREE.Vector3()
          .lerpVectors(data.vertices[vi], fi.center, 0.09)
          .addScaledVector(fi.normal, 0.008)
      );
      const triGeom = new THREE.BufferGeometry();
      triGeom.setAttribute(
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
      triGeom.setAttribute(
        "uv",
        new THREE.Float32BufferAttribute([0.5, 0.9195, 0.0801, 0.1922, 0.9199, 0.1922], 2)
      );
      triGeom.computeVertexNormals();

      const dMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2
      });
      const mesh = new THREE.Mesh(triGeom, dMat);
      mesh.renderOrder = 2;
      group.add(mesh);
    });
  } else {
    const planeGeom = new THREE.PlaneGeometry(data.decalSize, data.decalSize);
    data.faceInfos.forEach((fi) => {
      const tex = getNumberTexture(fi.value, matKey, data.maxVal, data.isTriangle);
      const dMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2
      });
      const decal = new THREE.Mesh(planeGeom, dMat);
      decal.position.copy(fi.center).addScaledVector(fi.normal, 0.008);
      decal.renderOrder = 2;

      const zAxis = fi.normal.clone().normalize();
      const yRaw = fi.upHint.clone().addScaledVector(zAxis, -fi.upHint.dot(zAxis)).normalize();
      const xAxis = new THREE.Vector3().crossVectors(yRaw, zAxis).normalize();
      const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
      const rotMat = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
      decal.quaternion.setFromRotationMatrix(rotMat);

      group.add(decal);
    });
  }

  return { group, data };
}

export function readDieValue(die) {
  const { data, mesh } = die;
  const q = mesh.quaternion;
  const v = new THREE.Vector3();

  if (data.type === "d4") {
    let bestY = -Infinity;
    let bestIdx = 0;
    data.vertices.forEach((vert, idx) => {
      v.copy(vert).normalize().applyQuaternion(q);
      if (v.y > bestY) {
        bestY = v.y;
        bestIdx = idx;
      }
    });
    return { value: bestIdx + 1, maxVal: 4, alignment: bestY };
  }

  let bestY = -Infinity;
  let bestVal = 1;
  data.faceInfos.forEach((fi) => {
    v.copy(fi.normal).applyQuaternion(q);
    if (v.y > bestY) {
      bestY = v.y;
      bestVal = fi.value;
    }
  });
  return { value: bestVal, maxVal: data.maxVal, alignment: bestY };
}
