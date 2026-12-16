import * as THREE from "three";
import * as CANNON from "cannon-es";

export const DICE_TYPES = ["d4", "d6", "d8", "d10", "d12", "d20"];

export const MATERIALS = {
  wood: {
    name: "Дуб",
    swatch: "#6b4423",
    ink: "#f7e7c2",
    inkShadow: "#1b0e05",
    sparkColor: 0xf4c873,
    roughness: 0.7,
    metalness: 0.06,
    emissive: 0x000000,
    emissiveIntensity: 0
  },
  bronze: {
    name: "Бронза",
    swatch: "#b68544",
    ink: "#fff3c4",
    inkShadow: "#2b1908",
    sparkColor: 0xffd27a,
    roughness: 0.34,
    metalness: 0.86,
    emissive: 0x1a0e02,
    emissiveIntensity: 0.12
  },
  ruby: {
    name: "Рубин",
    swatch: "#a8182e",
    ink: "#ffe9a8",
    inkShadow: "#2b0209",
    sparkColor: 0xff5a7a,
    roughness: 0.16,
    metalness: 0.18,
    emissive: 0x4a0411,
    emissiveIntensity: 0.45
  },
  obsidian: {
    name: "Обсидиан",
    swatch: "#1a1a24",
    ink: "#ffd266",
    inkShadow: "#050508",
    sparkColor: 0xffb84d,
    roughness: 0.2,
    metalness: 0.38,
    emissive: 0x160f04,
    emissiveIntensity: 0.22
  }
};

const materialCache = new Map();
const numberTexCache = new Map();
const d4TexCache = new Map();
const polyDataCache = new Map();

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
    grad.addColorStop(0, "#6e4626");
    grad.addColorStop(0.5, "#543218");
    grad.addColorStop(1, "#694122");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 90; i++) {
      const y = (i / 90) * size;
      ctx.strokeStyle = i % 2 === 0 ? "rgba(35,18,7,0.34)" : "rgba(130,86,48,0.22)";
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.03 + i * 0.7) * 4);
      }
      ctx.stroke();

      bctx.strokeStyle = i % 2 === 0 ? "rgba(90,90,90,0.4)" : "rgba(165,165,165,0.3)";
      bctx.lineWidth = 1.5;
      bctx.beginPath();
      bctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 32) {
        bctx.lineTo(x, y + Math.sin(x * 0.03 + i * 0.7) * 4);
      }
      bctx.stroke();
    }
  } else if (matKey === "bronze") {
    const grad = ctx.createRadialGradient(size * 0.4, size * 0.35, 10, size * 0.5, size * 0.5, size * 0.75);
    grad.addColorStop(0, "#d4a459");
    grad.addColorStop(0.6, "#a47436");
    grad.addColorStop(1, "#704a1e");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 420; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 1 + Math.random() * 5;
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,228,170,0.08)" : "rgba(45,26,8,0.12)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      bctx.fillStyle = Math.random() > 0.5 ? "rgba(155,155,155,0.22)" : "rgba(95,95,95,0.22)";
      bctx.beginPath();
      bctx.arc(x, y, r, 0, Math.PI * 2);
      bctx.fill();
    }
  } else if (matKey === "ruby") {
    const grad = ctx.createRadialGradient(size * 0.35, size * 0.3, 12, size * 0.5, size * 0.5, size * 0.7);
    grad.addColorStop(0, "#d82644");
    grad.addColorStop(0.55, "#9c0d26");
    grad.addColorStop(1, "#520312");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 36; i++) {
      ctx.strokeStyle = "rgba(255, 130, 155, 0.16)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const x = Math.random() * size;
      const y = Math.random() * size;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 90, y + (Math.random() - 0.5) * 90);
      ctx.stroke();
    }
  } else {
    // obsidian with golden veins
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, "#1c1c28");
    grad.addColorStop(0.5, "#0d0d14");
    grad.addColorStop(1, "#1a1924");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 10; i++) {
      ctx.strokeStyle = i % 2 === 0 ? "rgba(235, 185, 78, 0.55)" : "rgba(255, 224, 140, 0.28)";
      ctx.lineWidth = i % 2 === 0 ? 1.6 : 0.9;
      ctx.beginPath();
      let x = Math.random() * size;
      let y = 0;
      ctx.moveTo(x, y);
      while (y < size) {
        x += (Math.random() - 0.5) * 26;
        y += 14 + Math.random() * 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();

      bctx.strokeStyle = "rgba(190,190,190,0.45)";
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
  const cfg = MATERIALS[matKey] || MATERIALS.wood;
  const { map, bumpMap } = buildProceduralTextures(matKey);
  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: matKey === "wood" ? 0.025 : 0.012,
    roughness: cfg.roughness,
    metalness: cfg.metalness,
    emissive: new THREE.Color(cfg.emissive),
    emissiveIntensity: cfg.emissiveIntensity,
    envMapIntensity: 1.25
  });
  materialCache.set(matKey, mat);
  return mat;
}

function getNumberTexture(value, matKey, maxVal) {
  const key = `${value}_${matKey}_${maxVal}`;
  if (numberTexCache.has(key)) return numberTexCache.get(key);

  const cfg = MATERIALS[matKey] || MATERIALS.wood;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, size, size);

  const isMax = value === maxVal;
  const text = String(value);
  const fontSize = text.length > 1 ? 124 : 148;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${fontSize}px "Cinzel", Georgia, serif`;

  // Тонкая декоративная рамка на максимальной грани
  if (isMax) {
    ctx.strokeStyle = cfg.ink;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 98, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Эффект гравировки (глубокая тень + металлический блик)
  ctx.fillStyle = cfg.inkShadow;
  ctx.fillText(text, size / 2 + 4, size / 2 + 5);

  ctx.fillStyle = isMax ? "#fff3b0" : cfg.ink;
  ctx.fillText(text, size / 2, size / 2);

  // Подчёркивание для 6 и 9 на старших кубах
  if ((value === 6 || value === 9) && maxVal >= 10) {
    ctx.fillStyle = cfg.inkShadow;
    ctx.fillRect(size / 2 - 28 + 3, size / 2 + 64 + 3, 56, 8);
    ctx.fillStyle = cfg.ink;
    ctx.fillRect(size / 2 - 28, size / 2 + 64, 56, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  numberTexCache.set(key, tex);
  return tex;
}

function getD4FaceTexture(vals, matKey) {
  const key = `${vals.join("_")}_${matKey}`;
  if (d4TexCache.has(key)) return d4TexCache.get(key);

  const cfg = MATERIALS[matKey] || MATERIALS.wood;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, size, size);

  const corners = [
    { x: 128, y: 20.6 },
    { x: 20.5, y: 206.8 },
    { x: 235.5, y: 206.8 }
  ];
  const center = { x: 128, y: 144.7 };

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 54px "Cinzel", Georgia, serif`;

  corners.forEach((c, idx) => {
    const px = c.x + (center.x - c.x) * 0.36;
    const py = c.y + (center.y - c.y) * 0.36;
    const angle = Math.atan2(c.y - center.y, c.x - center.x) + Math.PI / 2;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.fillStyle = cfg.inkShadow;
    ctx.fillText(String(vals[idx]), 2, 3);
    ctx.fillStyle = vals[idx] === 4 ? "#fff3b0" : cfg.ink;
    ctx.fillText(String(vals[idx]), 0, 0);
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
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
  let bevelRatio = 0.085;
  let decalSize = 0.42;
  let maxVal = parseInt(type.slice(1), 10);

  if (type === "d4") {
    const R = 0.66;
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
    const h = 0.42;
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
    bevelRatio = 0.12;
    decalSize = 0.56;
  } else if (type === "d8") {
    const R = 0.60;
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
    decalSize = 0.42;
  } else if (type === "d10") {
    const H = 0.56;
    const r = 0.54;
    const cos36 = Math.cos(Math.PI / 5);
    const h = H * ((1 - cos36) / (1 + cos36));
    vertices.push(new THREE.Vector3(0, H, 0));
    vertices.push(new THREE.Vector3(0, -H, 0));
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const y = i % 2 === 0 ? h : -h;
      vertices.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)));
    }
    for (let k = 0; k < 5; k++) {
      const a = 2 + 2 * k;
      const b = 2 + 2 * k + 1;
      const c = 2 + ((2 * k + 2) % 10);
      rawFaces.push([0, a, b, c]);
    }
    for (let k = 0; k < 5; k++) {
      const a = 2 + 2 * k + 1;
      const b = 2 + ((2 * k + 2) % 10);
      const c = 2 + ((2 * k + 3) % 10);
      rawFaces.push([1, a, b, c]);
    }
    values = [1, 3, 5, 7, 9, 6, 8, 10, 2, 4];
    bevelRatio = 0.08;
    decalSize = 0.35;
  } else if (type === "d12") {
    const R = 0.56;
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

    const icoDirs = [];
    for (const s1 of [-1, 1]) {
      for (const s2 of [-1, 1]) {
        icoDirs.push(new THREE.Vector3(0, s1, s2 * phi).normalize());
        icoDirs.push(new THREE.Vector3(s1, s2 * phi, 0).normalize());
        icoDirs.push(new THREE.Vector3(s1 * phi, 0, s2).normalize());
      }
    }
    rawFaces = icoDirs.map((dir) => {
      const ranked = vertices
        .map((v, idx) => ({ idx, d: v.dot(dir) }))
        .sort((a, b) => b.d - a.d)
        .slice(0, 5)
        .map((o) => o.idx);
      return sortIndicesCCW(vertices, ranked, dir);
    });
    values = pairOppositeFaces(icoDirs, 12);
    bevelRatio = 0.085;
    decalSize = 0.43;
  } else if (type === "d20") {
    const R = 0.58;
    const icoRaw = [];
    for (const s1 of [-1, 1]) {
      for (const s2 of [-1, 1]) {
        icoRaw.push([0, s1, s2 * phi]);
        icoRaw.push([s1, s2 * phi, 0]);
        icoRaw.push([s1 * phi, 0, s2]);
      }
    }
    vertices = icoRaw.map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(R));

    const dodecaDirs = [];
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) dodecaDirs.push(new THREE.Vector3(sx, sy, sz).normalize());
      }
    }
    for (const s1 of [-1, 1]) {
      for (const s2 of [-1, 1]) {
        dodecaDirs.push(new THREE.Vector3(0, s1 * invPhi, s2 * phi).normalize());
        dodecaDirs.push(new THREE.Vector3(s1 * invPhi, s2 * phi, 0).normalize());
        dodecaDirs.push(new THREE.Vector3(s1 * phi, 0, s2 * invPhi).normalize());
      }
    }
    rawFaces = dodecaDirs.map((dir) => {
      const ranked = vertices
        .map((v, idx) => ({ idx, d: v.dot(dir) }))
        .sort((a, b) => b.d - a.d)
        .slice(0, 3)
        .map((o) => o.idx);
      return sortIndicesCCW(vertices, ranked, dir);
    });
    values = pairOppositeFaces(dodecaDirs, 20);
    bevelRatio = 0.08;
    decalSize = 0.30;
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
    if (type === "d10") {
      // Смещаем центр к широкой части дельтоида для идеального расположения цифры
      const pole = vertices[f[0]];
      const left = vertices[f[1]];
      const tip = vertices[f[2]];
      const right = vertices[f[3]];
      center
        .addScaledVector(pole, 0.17)
        .addScaledVector(left, 0.30)
        .addScaledVector(tip, 0.23)
        .addScaledVector(right, 0.30);
    } else {
      f.forEach((vi) => center.add(vertices[vi]));
      center.divideScalar(f.length);
    }

    let upHint;
    if (type === "d10") {
      upHint = new THREE.Vector3().subVectors(vertices[f[0]], center).normalize();
    } else {
      upHint = new THREE.Vector3().subVectors(vertices[f[0]], center).normalize();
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
    cannonShape = new CANNON.Box(new CANNON.Vec3(0.42, 0.42, 0.42));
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
    decalSize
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

  // 1. Сжатые плоские грани
  const shrunkByFace = [];
  const edgeMap = new Map();
  const vertexCorners = vertices.map(() => []);

  faces.forEach((f, fIdx) => {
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
    shrunkByFace.push(sPts);

    const ptUV = (p) => {
      const rel = new THREE.Vector3().subVectors(p, centroid);
      return [0.5 + rel.dot(tAxis) * 0.9, 0.5 + rel.dot(bAxis) * 0.9];
    };

    for (let i = 1; i < sPts.length - 1; i++) {
      pushOutwardTri(sPts[0], sPts[i], sPts[i + 1], ptUV(sPts[0]), ptUV(sPts[i]), ptUV(sPts[i + 1]));
    }

    for (let i = 0; i < f.length; i++) {
      const u = f[i];
      const v = f[(i + 1) % f.length];
      const p1 = sPts[i];
      const p2 = sPts[(i + 1) % f.length];
      edgeMap.set(`${u}_${v}`, { p1, p2 });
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

    // e1: p1(у u) -> p2(у v); e2: p1(у v) -> p2(у u)
    pushOutwardTri(e1.p1, e2.p2, e2.p1, [0, 0], [1, 0], [1, 1]);
    pushOutwardTri(e1.p1, e2.p1, e1.p2, [0, 0], [1, 1], [0, 1]);
  }

  // 3. Фаски на углах (вершинах)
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

  const bodyMesh = new THREE.Mesh(data.geometry, getDieMaterial(matKey));
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  if (type === "d4") {
    data.faceInfos.forEach((fi) => {
      const vals = fi.indices.map((vi) => vi + 1);
      const tex = getD4FaceTexture(vals, matKey);
      const triPts = fi.indices.map((vi) =>
        new THREE.Vector3()
          .lerpVectors(data.vertices[vi], fi.center, 0.1)
          .addScaledVector(fi.normal, 0.006)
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
      group.add(new THREE.Mesh(triGeom, dMat));
    });
  } else {
    const planeGeom = new THREE.PlaneGeometry(data.decalSize, data.decalSize);
    data.faceInfos.forEach((fi) => {
      const tex = getNumberTexture(fi.value, matKey, data.maxVal);
      const dMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2
      });
      const decal = new THREE.Mesh(planeGeom, dMat);
      decal.position.copy(fi.center).addScaledVector(fi.normal, 0.007);

      const zAxis = fi.normal.clone().normalize();
      const xAxis = new THREE.Vector3().crossVectors(fi.upHint, zAxis).normalize();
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
