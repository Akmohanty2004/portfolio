import * as THREE from "three";

const seeded = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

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
 * Realistic organic foliage cluster texture (feathered botanical leaf tufts, zero plastic bubbles).
 */
export function createFoliageCanopyTexture(baseHex = "#166534", highlightHex = "#4ade80") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const midHex = baseHex === "#14532d" ? "#1e6b3a" : "#228b4d";

  for (let i = 0; i < 240; i++) {
    const ang = seeded(i * 3 + 1) * Math.PI * 2;
    const dist = Math.pow(seeded(i * 3 + 2), 0.62) * 94;
    const cx = 128 + Math.cos(ang) * dist;
    const cy = 128 + Math.sin(ang) * dist;
    const rx = 10 + seeded(i * 3 + 3) * 14;
    const ry = 5 + seeded(i * 3 + 4) * 7;
    const leafRot = seeded(i * 5 + 9) * Math.PI * 2;

    const shadeRoll = seeded(i * 7 + 13);
    let col = baseHex;
    if (cy < 126 && shadeRoll > 0.58) {
      col = highlightHex;
    } else if (shadeRoll > 0.25) {
      col = midHex;
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(leafRot);
    ctx.globalAlpha = 0.78 + seeded(i * 11) * 0.22;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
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
