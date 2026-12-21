import * as THREE from "three";

const seeded = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const smoothstepLocal = (edge0, edge1, x) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/**
 * Shared terrain heightfield so hills frame roads/pedestals smoothly, sink cleanly for the alpine lake,
 * and ground every tree, person, bench, and park bush accurately.
 */
export function sampleDayTerrainY(worldX, worldZ) {
  const roadDist = Math.max(0, Math.abs(worldX) - 8.4);
  const valleyRamp = Math.min(roadDist / 6.5, 1);
  const hills =
    (Math.sin(worldX * 0.075) * 1.35 +
      Math.cos((worldZ + 110) * 0.05) * 1.15 +
      Math.pow(roadDist / 24, 1.32) * 3.2) *
    valleyRamp;

  const lakeDx = worldX + 15;
  const lakeDz = worldZ + 52;
  const lakeDist = Math.hypot(lakeDx, lakeDz);
  const lakeCarve = lakeDist < 14 ? smoothstepLocal(14, 7.5, lakeDist) * 0.65 : 0;

  return hills - 0.14 - lakeCarve;
}

/**
 * Soft optical star bokeh sprite.
 */
export function createStarSpriteTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.22, "rgba(224,242,254,0.85)");
  g.addColorStop(0.55, "rgba(125,211,252,0.2)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Photographic soft volumetric cumulus cloud sprite with sunlit top & shaded base.
 */
export function createRealisticCloudTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const puffs = [
    [256, 128, 120, 0.72],
    [170, 142, 85, 0.65],
    [340, 140, 88, 0.65],
    [210, 102, 78, 0.7],
    [300, 104, 76, 0.68],
    [118, 158, 56, 0.48],
    [392, 158, 58, 0.48],
  ];

  puffs.forEach(([x, y, r, alpha]) => {
    const g = ctx.createRadialGradient(x, y - r * 0.25, r * 0.08, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(0.5, `rgba(241,245,249,${alpha * 0.65})`);
    g.addColorStop(0.82, `rgba(203,213,225,${alpha * 0.25})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Realistic furrowed wood bark texture with natural vertical grain & subtle lichen moss near the roots.
 */
export function createRealisticBarkTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0, "#4f3727");
  baseGrad.addColorStop(0.75, "#3e2b1d");
  baseGrad.addColorStop(1, "#2a2819");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 220; i++) {
    const x = seeded(i * 4 + 1) * 256;
    const y = seeded(i * 4 + 2) * 512;
    const h = 30 + seeded(i * 4 + 3) * 110;
    const w = 1.5 + seeded(i * 4 + 4) * 5;
    ctx.fillStyle =
      seeded(i * 7) > 0.48 ? "rgba(22, 13, 8, 0.55)" : "rgba(116, 86, 62, 0.34)";
    ctx.fillRect(x, y, w, h);
  }

  for (let i = 0; i < 65; i++) {
    const mx = seeded(i * 5 + 31) * 256;
    const my = 385 + seeded(i * 5 + 32) * 125;
    const mr = 4 + seeded(i * 5 + 33) * 12;
    ctx.fillStyle = "rgba(58, 95, 42, 0.36)";
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Natural meadow grass surface texture with subtle multi-tone clover/blade variation.
 */
export function createGrassGroundTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#3f7d3a";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4200; i++) {
    const x = seeded(i * 3 + 11) * 512;
    const y = seeded(i * 3 + 12) * 512;
    const bladeW = 1.2 + seeded(i * 3 + 13) * 2.2;
    const bladeH = 4 + seeded(i * 3 + 14) * 7;
    const tone = seeded(i * 5 + 17);
    ctx.fillStyle =
      tone > 0.68
        ? "rgba(101, 163, 62, 0.38)"
        : tone > 0.34
          ? "rgba(42, 92, 40, 0.4)"
          : "rgba(77, 134, 58, 0.35)";
    ctx.fillRect(x, y, bladeW, bladeH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 34);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Dense botanical foliage sprig texture (deep interior shade, mid-canopy leaves, sunlit tips)
 * designed for crisp alpha-cutout 3D foliage with zero transparency sorting artifacts.
 */
export function createFoliageCanopyTexture(
  shadowHex = "#113d22",
  midHex = "#1f6a37",
  highlightHex = "#57b847"
) {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");

  const paintLeafCluster = (count, radiusScale, minLen, maxLen, alphaMin, colorFn) => {
    for (let i = 0; i < count; i++) {
      const ang = seeded(i * 4 + radiusScale * 13) * Math.PI * 2;
      const dist = Math.pow(seeded(i * 4 + radiusScale * 17 + 1), 0.58) * (152 * radiusScale);
      const cx = 192 + Math.cos(ang) * dist;
      const cy = 192 + Math.sin(ang) * dist;
      const len = minLen + seeded(i * 4 + 3) * (maxLen - minLen);
      const wid = len * (0.44 + seeded(i * 4 + 4) * 0.22);
      const rot = ang + (seeded(i * 5 + 9) - 0.5) * 1.4;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.globalAlpha = alphaMin + seeded(i * 11 + 2) * (1 - alphaMin);
      ctx.fillStyle = colorFn(cx, cy, i);

      // Tapered organic leaf silhouette
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.quadraticCurveTo(0, -wid, len, 0);
      ctx.quadraticCurveTo(0, wid, -len, 0);
      ctx.fill();
      ctx.restore();
    }
  };

  // Back ambient-occlusion layer
  paintLeafCluster(220, 0.92, 13, 21, 0.85, () => shadowHex);
  // Rich body leaf clusters
  paintLeafCluster(320, 0.96, 10, 18, 0.82, (_x, _y, i) =>
    seeded(i * 9 + 7) > 0.3 ? midHex : shadowHex
  );
  // Top sunlit leaf highlights
  paintLeafCluster(160, 0.86, 8, 15, 0.78, (_x, y, i) =>
    y < 210 || seeded(i * 13) > 0.45 ? highlightHex : midHex
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Conifer / Pine bough texture with outward radiating needle sprays for layered spruce trees.
 */
export function createPineBoughTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#1d5c33");
  grad.addColorStop(0.55, "#154728");
  grad.addColorStop(1, "#0d2e1a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const x = seeded(i * 3 + 1) * 256;
    const y = seeded(i * 3 + 2) * 256;
    const ang = -Math.PI / 2 + (seeded(i * 3 + 3) - 0.5) * 1.1;
    const len = 8 + seeded(i * 3 + 4) * 14;
    ctx.strokeStyle =
      seeded(i * 5 + 9) > 0.65
        ? "rgba(74, 158, 92, 0.65)"
        : "rgba(14, 42, 24, 0.7)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Photorealistic Earth texture with oceans, organic continents, clouds, and city lights.
 */
export function createRealisticEarthTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  const ocean = ctx.createLinearGradient(0, 0, 1024, 512);
  ocean.addColorStop(0, "#02102b");
  ocean.addColorStop(0.5, "#072859");
  ocean.addColorStop(1, "#031538");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 1024, 512);

  const continents = [
    [220, 180, 95, 58],
    [290, 300, 62, 84],
    [515, 160, 115, 65],
    [560, 275, 76, 92],
    [740, 190, 145, 88],
    [825, 355, 72, 48],
  ];
  continents.forEach(([cx, cy, rx, ry], idx) => {
    for (let k = 0; k < 28; k++) {
      const ang = (k / 28) * Math.PI * 2;
      const shift = 0.55 + seeded(k * 9 + idx * 17) * 0.55;
      const px = cx + Math.cos(ang) * rx * shift * 0.65;
      const py = cy + Math.sin(ang) * ry * shift * 0.65;
      const rad = 18 + seeded(k * 5 + idx) * 38;
      const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
      g.addColorStop(0, "#1f513f");
      g.addColorStop(0.6, "#173c46");
      g.addColorStop(1, "rgba(7,40,89,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  for (let i = 0; i < 450; i++) {
    const c = continents[i % continents.length];
    const lx = c[0] + (seeded(i * 4 + 1) - 0.5) * c[2] * 1.4;
    const ly = c[1] + (seeded(i * 4 + 2) - 0.5) * c[3] * 1.3;
    ctx.fillStyle = seeded(i * 4 + 3) > 0.35 ? "rgba(253,224,71,0.85)" : "rgba(251,146,60,0.88)";
    ctx.beginPath();
    ctx.arc(lx, ly, 0.7 + seeded(i * 4 + 4) * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 55; i++) {
    const cx = seeded(i * 6 + 1) * 1024;
    const cy = 35 + seeded(i * 6 + 2) * 440;
    const w = 55 + seeded(i * 6 + 3) * 180;
    const h = 10 + seeded(i * 6 + 4) * 24;
    const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.5);
    cg.addColorStop(0, "rgba(241,245,249,0.42)");
    cg.addColorStop(1, "rgba(241,245,249,0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, h, (seeded(i * 6 + 5) - 0.5) * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Realistic ringed gas giant texture + radial translucent ring texture.
 */
export function createRealisticSaturnTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  ["#2e1c47", "#4f3670", "#7c5c9c", "#634685", "#9d80bc", "#4b336b", "#2a1942"].forEach((col, idx, arr) => {
    grad.addColorStop(idx / (arr.length - 1), col);
  });
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 90; i++) {
    const y = seeded(i * 3 + 50) * 256;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(10,5,25,0.12)";
    ctx.fillRect(0, y, 512, 1.5 + seeded(i * 3 + 51) * 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRealisticRingTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, "rgba(167,139,250,0)");
  grad.addColorStop(0.18, "rgba(196,181,253,0.65)");
  grad.addColorStop(0.38, "rgba(125,211,252,0.32)");
  grad.addColorStop(0.46, "rgba(125,211,252,0.06)");
  grad.addColorStop(0.64, "rgba(221,214,254,0.75)");
  grad.addColorStop(0.86, "rgba(167,139,250,0.38)");
  grad.addColorStop(1.0, "rgba(167,139,250,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Radial feathered edge mask so panorama sky planes dissolve seamlessly with ZERO rectangular seams!
 */
export function createSoftEdgeAlphaTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(256, 256, 70, 256, 256, 252);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.55, "rgba(255,255,255,0.75)");
  grad.addColorStop(0.85, "rgba(255,255,255,0.18)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Realistic textured path surface (sleek dark sci-fi stone in Night, sunlit natural cobblestone/gravel trail in Day).
 */
export function createPathwayTexture(isDay = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = isDay ? "#8c8273" : "#0b1120";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6000; i++) {
    const x = seeded(i * 3 + 1) * 512;
    const y = seeded(i * 3 + 2) * 512;
    const s = 1 + seeded(i * 3 + 3) * 2.5;
    if (isDay) {
      const v = 105 + Math.floor(seeded(i * 5) * 65);
      ctx.fillStyle = `rgb(${v + 10},${v + 2},${v - 10})`;
    } else {
      const v = 12 + Math.floor(seeded(i * 5) * 24);
      ctx.fillStyle = `rgb(${v},${v + 8},${v + 22})`;
    }
    ctx.fillRect(x, y, s, s);
  }

  // Subtle center path markers
  ctx.fillStyle = isDay ? "rgba(255,255,255,0.18)" : "rgba(56,189,248,0.22)";
  ctx.fillRect(253, 28, 6, 170);
  ctx.fillRect(253, 284, 6, 170);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 28);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Photorealistic cratered lunar surface diffuse + relief bump map for Night Mode Moon.
 */
export function createMoonPbrMaps() {
  const W = 512;
  const H = 256;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");

  const b = document.createElement("canvas");
  b.width = W;
  b.height = H;
  const bCtx = b.getContext("2d");

  ctx.fillStyle = "#cfd5dd";
  ctx.fillRect(0, 0, W, H);
  bCtx.fillStyle = "#888888";
  bCtx.fillRect(0, 0, W, H);

  // Dark basaltic lunar maria basins
  for (let i = 0; i < 16; i++) {
    const mx = seeded(i * 7 + 1) * W;
    const my = 32 + seeded(i * 7 + 2) * (H - 64);
    const rx = 28 + seeded(i * 7 + 3) * 74;
    const ry = rx * (0.55 + seeded(i * 7 + 4) * 0.4);
    const g = ctx.createRadialGradient(mx, my, 4, mx, my, rx);
    g.addColorStop(0, "rgba(108, 116, 128, 0.72)");
    g.addColorStop(0.6, "rgba(128, 136, 148, 0.42)");
    g.addColorStop(1, "rgba(207, 213, 221, 0)");
    ctx.save();
    ctx.translate(mx, my);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Impact craters with bright rim highlights and recessed bowls
  for (let i = 0; i < 95; i++) {
    const cx = seeded(i * 11 + 5) * W;
    const cy = 18 + seeded(i * 11 + 6) * (H - 36);
    const r = 2.5 + seeded(i * 11 + 7) * 14;
    ctx.strokeStyle = "rgba(245, 248, 252, 0.52)";
    ctx.lineWidth = Math.max(1, r * 0.16);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(86, 94, 108, 0.36)";
    ctx.beginPath();
    ctx.arc(cx + r * 0.12, cy + r * 0.08, r * 0.78, 0, Math.PI * 2);
    ctx.fill();

    bCtx.strokeStyle = "rgba(230,230,230,0.65)";
    bCtx.lineWidth = Math.max(1, r * 0.18);
    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.stroke();
    bCtx.fillStyle = "rgba(38,38,38,0.55)";
    bCtx.beginPath();
    bCtx.arc(cx, cy, r * 0.76, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(b);
  return { map, bumpMap };
}

/**
 * Architectural PBR walkway diffuse + bump maps:
 * - Day Mode: warm sunlit natural sandstone cobblestone promenade
 * - Night Mode: sleek wet dark basalt slate slabs with subtle recessed joints
 */
export function createPromenadePbrMaps(isDay = false) {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");

  const b = document.createElement("canvas");
  b.width = S;
  b.height = S;
  const bCtx = b.getContext("2d");

  ctx.fillStyle = isDay ? "#6f685c" : "#070c17";
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = "#484848";
  bCtx.fillRect(0, 0, S, S);

  const rowH = isDay ? 32 : 64;
  const colW = isDay ? 48 : 64;
  for (let row = 0; row < S / rowH; row++) {
    const off = row % 2 === 1 ? colW * 0.5 : 0;
    for (let col = -1; col <= S / colW; col++) {
      const x = col * colW + off;
      const y = row * rowH;
      const tone = seeded(row * 29 + col * 19 + (isDay ? 7 : 3));
      if (isDay) {
        const base = 138 + Math.floor(tone * 38);
        ctx.fillStyle = `rgb(${base + 12},${base + 4},${base - 10})`;
      } else {
        const base = 18 + Math.floor(tone * 18);
        ctx.fillStyle = `rgb(${base},${base + 7},${base + 19})`;
      }
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      ctx.fillStyle = isDay ? "rgba(255,250,235,0.12)" : "rgba(125,211,252,0.06)";
      ctx.fillRect(x + 2, y + 2, colW - 4, 3);
      bCtx.fillStyle = `rgb(${Math.floor(175 + tone * 45)},${Math.floor(175 + tone * 45)},${Math.floor(175 + tone * 45)})`;
      bCtx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
    }
  }

  for (let i = 0; i < 2400; i++) {
    const gx = seeded(i * 3 + 11) * S;
    const gy = seeded(i * 3 + 13) * S;
    ctx.fillStyle = seeded(i * 5) > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.09)";
    ctx.fillRect(gx, gy, 1.5, 1.5);
  }

  // Subtle guiding center strip
  ctx.fillStyle = isDay ? "rgba(255,248,230,0.22)" : "rgba(56,189,248,0.24)";
  ctx.fillRect(253, 30, 6, 175);
  ctx.fillRect(253, 286, 6, 175);

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 28);
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.anisotropy = 12;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 28);
  bumpMap.minFilter = THREE.LinearMipmapLinearFilter;
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}

/**
 * Soft bioluminescent golden-cyan firefly / floating stardust bokeh sprite texture.
 */
export function createFireflyTexture() {
  const S = 64;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.28, "rgba(186,230,253,0.75)");
  g.addColorStop(0.65, "rgba(56,189,248,0.2)");
  g.addColorStop(1, "rgba(56,189,248,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
