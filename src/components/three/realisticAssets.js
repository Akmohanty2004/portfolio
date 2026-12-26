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
  const absX = Math.abs(worldX);
  const roadDist = Math.max(0, absX - 9.2);
  const valleyRamp = smoothstepLocal(0, 8.5, roadDist);
  const baseHills =
    (Math.sin(worldX * 0.068) * 1.15 +
      Math.cos((worldZ + 110) * 0.048) * 0.95 +
      Math.pow(roadDist / 26, 1.3) * 2.8) *
    valleyRamp;

  // Smoothly flatten hillside bowl around the alpine lake (-15, -52) so shoreline stays level at water edge
  const lakeDx = worldX + 15;
  const lakeDz = worldZ + 52;
  const lakeDist = Math.hypot(lakeDx, lakeDz);
  const lakeFlatMask = smoothstepLocal(11.5, 22.0, lakeDist);
  const lakeRim = lakeDist < 15.5 ? smoothstepLocal(15.5, 11.4, lakeDist) * 0.14 : 0;
  const lakeCarve = lakeDist < 11.4 ? smoothstepLocal(11.4, 5.2, lakeDist) * 1.38 : 0;

  return baseHills * lakeFlatMask + lakeRim - 0.14 - lakeCarve;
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
  baseGrad.addColorStop(0, "#5c4230");
  baseGrad.addColorStop(0.65, "#493324");
  baseGrad.addColorStop(1, "#332a1d");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 256, 512);

  // Organic meandering vertical bark fissures (no straight rectangular blocks)
  for (let i = 0; i < 180; i++) {
    let x = seeded(i * 4 + 1) * 256;
    let y = seeded(i * 4 + 2) * 512;
    const steps = 6 + Math.floor(seeded(i * 4 + 3) * 8);
    const w = 1.6 + seeded(i * 4 + 4) * 4.4;
    ctx.strokeStyle =
      seeded(i * 7) > 0.45 ? "rgba(24, 14, 8, 0.56)" : "rgba(136, 104, 76, 0.34)";
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < steps; s++) {
      x += (seeded(i * 19 + s * 7) - 0.5) * 9;
      y += 10 + seeded(i * 23 + s * 5) * 14;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 65; i++) {
    const mx = seeded(i * 5 + 31) * 256;
    const my = 385 + seeded(i * 5 + 32) * 125;
    const mr = 4 + seeded(i * 5 + 33) * 13;
    const mg = ctx.createRadialGradient(mx, my, 1, mx, my, mr);
    mg.addColorStop(0, "rgba(74, 114, 52, 0.42)");
    mg.addColorStop(1, "rgba(74, 114, 52, 0)");
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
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
  shadowHex = "#184624",
  midHex = "#2e7a34",
  highlightHex = "#6fbe4d",
  { opaque = false } = {}
) {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");

  // Solid base fill prevents black transparent-corner artifacts when used on solid canopy cores
  if (opaque) {
    ctx.fillStyle = shadowHex;
    ctx.fillRect(0, 0, S, S);
  }

  const paintLeafCluster = (count, radiusScale, minLen, maxLen, alphaMin, colorFn) => {
    for (let i = 0; i < count; i++) {
      const ang = seeded(i * 4 + radiusScale * 13 + (opaque ? 51 : 0)) * Math.PI * 2;
      const dist = Math.pow(seeded(i * 4 + radiusScale * 17 + 1), opaque ? 0.48 : 0.56) * (opaque ? 250 : 214 * radiusScale);
      const cx = opaque ? seeded(i * 7 + 3) * S : S * 0.5 + Math.cos(ang) * dist;
      const cy = opaque ? seeded(i * 7 + 11) * S : S * 0.5 + Math.sin(ang) * dist;
      const len = minLen + seeded(i * 4 + 3) * (maxLen - minLen);
      const wid = len * (0.48 + seeded(i * 4 + 4) * 0.24);
      const rot = ang + (seeded(i * 5 + 9) - 0.5) * 1.6;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.globalAlpha = opaque ? 0.94 : alphaMin + seeded(i * 11 + 2) * (1 - alphaMin);
      ctx.fillStyle = colorFn(cx, cy, i);

      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.quadraticCurveTo(0, -wid, len, 0);
      ctx.quadraticCurveTo(0, wid, -len, 0);
      ctx.fill();
      ctx.restore();
    }
  };

  if (!opaque) {
    // Thin dark twig skeletons radiating outward for realistic branch structure
    ctx.strokeStyle = "#3f2e20";
    ctx.lineCap = "round";
    for (let t = 0; t < 9; t++) {
      const a = (t / 9) * Math.PI * 2 + (seeded(t * 17) - 0.5) * 0.35;
      const l = 110 + seeded(t * 11) * 70;
      ctx.lineWidth = 4.5 + seeded(t * 5) * 2.5;
      ctx.beginPath();
      ctx.moveTo(S * 0.5, S * 0.5);
      ctx.quadraticCurveTo(
        S * 0.5 + Math.cos(a + 0.16) * l * 0.5,
        S * 0.5 + Math.sin(a + 0.16) * l * 0.5,
        S * 0.5 + Math.cos(a) * l,
        S * 0.5 + Math.sin(a) * l
      );
      ctx.stroke();
    }
  }

  // Deep interior shadow leaves
  paintLeafCluster(opaque ? 420 : 280, 0.92, 16, 28, 0.95, () => shadowHex);
  // Rich mid-canopy foliage
  paintLeafCluster(opaque ? 540 : 420, 0.98, 13, 24, 0.94, (_x, _y, i) =>
    seeded(i * 9 + 7) > 0.28 ? midHex : shadowHex
  );
  // Sunlit outer leaf tips
  paintLeafCluster(opaque ? 260 : 240, 0.92, 11, 20, 0.92, (_x, y, i) =>
    y < S * 0.56 || seeded(i * 13) > 0.42 ? highlightHex : midHex
  );

  const tex = new THREE.CanvasTexture(canvas);
  if (opaque) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Conifer / Pine bough texture with dense feathered needle sprays & organic alpha cutoutOption.
 */
export function createPineBoughTexture() {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, "#246438");
  grad.addColorStop(0.55, "#194c2c");
  grad.addColorStop(1, "#0f321c");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 950; i++) {
    const x = seeded(i * 3 + 1) * S;
    const y = seeded(i * 3 + 2) * S;
    const ang = -Math.PI / 2 + (seeded(i * 3 + 3) - 0.5) * 1.4;
    const len = 14 + seeded(i * 3 + 4) * 26;
    const t = seeded(i * 5 + 9);
    ctx.strokeStyle =
      t > 0.65
        ? "rgba(86, 168, 96, 0.72)"
        : t > 0.3
          ? "rgba(38, 102, 56, 0.78)"
          : "rgba(12, 36, 22, 0.82)";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Coarse geographic polygon masks (equirectangular 0..1024 x 0..512) for authentic recognizable Earth continents
const EARTH_POLYGONS = [
  // North America
  [[135,96],[215,78],[285,84],[315,120],[286,158],[254,195],[244,226],[218,220],[186,184],[152,146],[122,126]],
  // Greenland
  [[348,46],[398,38],[420,70],[386,108],[352,96]],
  // South America
  [[258,238],[308,248],[336,294],[312,354],[290,412],[274,418],[262,364],[252,302]],
  // Europe
  [[470,96],[538,84],[572,118],[556,156],[524,166],[490,152],[468,128]],
  // Africa
  [[476,178],[552,172],[598,214],[614,258],[584,334],[548,378],[522,364],[504,296],[468,246],[464,208]],
  // Asia + India
  [[564,92],[688,76],[822,88],[886,126],[852,188],[804,218],[766,246],[732,208],[706,258],[686,256],[668,202],[624,194],[578,176]],
  // Australia
  [[786,316],[856,312],[892,348],[876,392],[824,386],[792,358]],
  // Antarctica
  [[0,468],[160,456],[340,464],[520,458],[740,462],[920,454],[1024,468],[1024,512],[0,512]],
];

/**
 * Photorealistic Earth PBR texture suite (albedo, bumpMap, specular roughnessMap,
 * land-masked night city lights emissiveMap, and separate rotating cloud layer).
 */
export function createRealisticEarthMaps() {
  const W = 1024;
  const H = 512;

  const albedoC = document.createElement("canvas");
  albedoC.width = W;
  albedoC.height = H;
  const ctx = albedoC.getContext("2d");

  const maskC = document.createElement("canvas");
  maskC.width = W;
  maskC.height = H;
  const mCtx = maskC.getContext("2d");

  const bumpC = document.createElement("canvas");
  bumpC.width = W;
  bumpC.height = H;
  const bCtx = bumpC.getContext("2d");

  const roughC = document.createElement("canvas");
  roughC.width = W;
  roughC.height = H;
  const rCtx = roughC.getContext("2d");

  const lightC = document.createElement("canvas");
  lightC.width = W;
  lightC.height = H;
  const lCtx = lightC.getContext("2d");

  const cloudC = document.createElement("canvas");
  cloudC.width = W;
  cloudC.height = H;
  const cCtx = cloudC.getContext("2d");

  // 1. Deep bathymetric ocean gradient
  const ocean = ctx.createLinearGradient(0, 0, 0, H);
  ocean.addColorStop(0.0, "#102d56");
  ocean.addColorStop(0.18, "#083068");
  ocean.addColorStop(0.5, "#052652");
  ocean.addColorStop(0.82, "#083068");
  ocean.addColorStop(1.0, "#153864");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, W, H);

  rCtx.fillStyle = "#3a3a3a"; // Glossy specular oceans (~0.23 roughness)
  rCtx.fillRect(0, 0, W, H);
  bCtx.fillStyle = "#686868";
  bCtx.fillRect(0, 0, W, H);

  // Build organic coastline land mask on offscreen canvas
  mCtx.fillStyle = "#000000";
  mCtx.fillRect(0, 0, W, H);
  mCtx.fillStyle = "#ffffff";
  EARTH_POLYGONS.forEach((poly, pIdx) => {
    mCtx.beginPath();
    poly.forEach(([px, py], i) => {
      if (i === 0) mCtx.moveTo(px, py);
      else mCtx.lineTo(px, py);
    });
    mCtx.closePath();
    mCtx.fill();

    // Roughen coastlines organically with coastal islands & peninsulas
    poly.forEach(([px, py], i) => {
      const next = poly[(i + 1) % poly.length];
      for (let s = 0; s < 5; s++) {
        const t = s / 5;
        const bx = px + (next[0] - px) * t + (seeded(pIdx * 71 + i * 19 + s) - 0.5) * 18;
        const by = py + (next[1] - py) * t + (seeded(pIdx * 83 + i * 23 + s) - 0.5) * 16;
        const rad = 8 + seeded(pIdx * 31 + i * 13 + s) * 16;
        mCtx.beginPath();
        mCtx.arc(bx, by, rad, 0, Math.PI * 2);
        mCtx.fill();
      }
    });
  });

  // 2. Biome color fill (forest, Sahara/desert, alpine peaks, polar ice)
  const landC = document.createElement("canvas");
  landC.width = W;
  landC.height = H;
  const lnCtx = landC.getContext("2d");

  const biomeGrad = lnCtx.createLinearGradient(0, 0, 0, H);
  biomeGrad.addColorStop(0.0, "#e2e8f0");
  biomeGrad.addColorStop(0.14, "#cbd5e1");
  biomeGrad.addColorStop(0.24, "#3b5d3f");
  biomeGrad.addColorStop(0.42, "#2f6538");
  biomeGrad.addColorStop(0.54, "#24572d");
  biomeGrad.addColorStop(0.68, "#4c6a3c");
  biomeGrad.addColorStop(0.84, "#8a8268");
  biomeGrad.addColorStop(0.91, "#e2e8f0");
  biomeGrad.addColorStop(1.0, "#f1f5f9");
  lnCtx.fillStyle = biomeGrad;
  lnCtx.fillRect(0, 0, W, H);

  // Warm arid Sahara / Arabia / Outback patches
  const deserts = [
    [530, 198, 72, 34, "#b89b6e"],
    [625, 196, 48, 28, "#c2a375"],
    [838, 352, 48, 26, "#b47c54"],
    [195, 165, 36, 22, "#a88f68"],
  ];
  deserts.forEach(([dx, dy, rx, ry, col]) => {
    const g = lnCtx.createRadialGradient(dx, dy, 6, dx, dy, rx);
    g.addColorStop(0, col);
    g.addColorStop(1, "rgba(180,155,110,0)");
    lnCtx.save();
    lnCtx.translate(dx, dy);
    lnCtx.scale(1, ry / rx);
    lnCtx.fillStyle = g;
    lnCtx.beginPath();
    lnCtx.arc(0, 0, rx, 0, Math.PI * 2);
    lnCtx.fill();
    lnCtx.restore();
  });

  // Fine mountain/forest mottled texture
  for (let i = 0; i < 620; i++) {
    const x = seeded(i * 5 + 3) * W;
    const y = 45 + seeded(i * 5 + 7) * (H - 90);
    const r = 6 + seeded(i * 5 + 11) * 18;
    const light = seeded(i * 9) > 0.52;
    lnCtx.fillStyle = light ? "rgba(195,185,150,0.16)" : "rgba(18,48,26,0.22)";
    lnCtx.beginPath();
    lnCtx.arc(x, y, r, 0, Math.PI * 2);
    lnCtx.fill();
  }

  // Mask continents onto albedo, roughness (matte land!), bump (raised land!) & city lights
  const maskData = mCtx.getImageData(0, 0, W, H).data;
  const landImg = lnCtx.getImageData(0, 0, W, H);
  const albImg = ctx.getImageData(0, 0, W, H);
  const rghImg = rCtx.getImageData(0, 0, W, H);
  const bmpImg = bCtx.getImageData(0, 0, W, H);

  for (let p = 0; p < W * H; p++) {
    const idx = p * 4;
    const isLand = maskData[idx] > 128;
    if (isLand) {
      albImg.data[idx] = landImg.data[idx];
      albImg.data[idx + 1] = landImg.data[idx + 1];
      albImg.data[idx + 2] = landImg.data[idx + 2];
      // Matte continents (~0.86 roughness)
      rghImg.data[idx] = rghImg.data[idx + 1] = rghImg.data[idx + 2] = 220;
      const mountain = Math.min(255, 145 + Math.floor(landImg.data[idx] * 0.25));
      bmpImg.data[idx] = bmpImg.data[idx + 1] = bmpImg.data[idx + 2] = mountain;
    } else {
      // Shallow cyan coastal shelf glow right near land
      const x = p % W;
      const y = (p / W) | 0;
      if (x > 4 && x < W - 4 && y > 4 && y < H - 4) {
        const edge =
          maskData[(p + 4) * 4] +
          maskData[(p - 4) * 4] +
          maskData[(p + W * 3) * 4] +
          maskData[(p - W * 3) * 4];
        if (edge > 255) {
          albImg.data[idx] = Math.min(255, albImg.data[idx] + 8);
          albImg.data[idx + 1] = Math.min(255, albImg.data[idx + 1] + 38);
          albImg.data[idx + 2] = Math.min(255, albImg.data[idx + 2] + 54);
        }
      }
    }
  }
  ctx.putImageData(albImg, 0, 0);
  rCtx.putImageData(rghImg, 0, 0);
  bCtx.putImageData(bmpImg, 0, 0);

  // 3. Night-side city lights STRICTLY MASKED to land pixels
  lCtx.fillStyle = "#000000";
  lCtx.fillRect(0, 0, W, H);
  for (let i = 0; i < 1800; i++) {
    const lx = Math.floor(seeded(i * 4 + 17) * W);
    const ly = Math.floor(72 + seeded(i * 4 + 19) * (H - 165));
    const mIdx = (ly * W + lx) * 4;
    if (maskData[mIdx] <= 128) continue;
    const rad = 0.65 + seeded(i * 4 + 23) * 1.6;
    const hot = seeded(i * 7 + 5);
    lCtx.fillStyle =
      hot > 0.72
        ? "rgba(255, 224, 150, 0.95)"
        : hot > 0.35
          ? "rgba(251, 178, 92, 0.85)"
          : "rgba(245, 130, 62, 0.65)";
    lCtx.beginPath();
    lCtx.arc(lx, ly, rad, 0, Math.PI * 2);
    lCtx.fill();
  }

  // 4. Separate wispy swirling cloud sphere texture
  cCtx.clearRect(0, 0, W, H);
  for (let i = 0; i < 110; i++) {
    const cx = seeded(i * 6 + 1) * W;
    const cy = 26 + seeded(i * 6 + 2) * (H - 52);
    const w = 44 + seeded(i * 6 + 3) * 145;
    const h = 8 + seeded(i * 6 + 4) * 22;
    const alpha = 0.24 + seeded(i * 6 + 6) * 0.48;
    const cg = cCtx.createRadialGradient(0, 0, 2, 0, 0, w);
    cg.addColorStop(0, `rgba(248, 250, 252, ${alpha})`);
    cg.addColorStop(0.5, `rgba(226, 232, 240, ${alpha * 0.55})`);
    cg.addColorStop(1, "rgba(248, 250, 252, 0)");
    cCtx.save();
    cCtx.translate(cx, cy);
    cCtx.rotate((seeded(i * 6 + 5) - 0.5) * 0.32);
    cCtx.scale(1, h / w);
    cCtx.fillStyle = cg;
    cCtx.beginPath();
    cCtx.arc(0, 0, w, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();
  }

  const map = new THREE.CanvasTexture(albedoC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(lightC);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;

  const cloudMap = new THREE.CanvasTexture(cloudC);
  cloudMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.anisotropy = 8;

  return { map, bumpMap, roughnessMap, emissiveMap, cloudMap };
}

export function createRealisticEarthTexture() {
  return createRealisticEarthMaps().map;
}

/**
 * Photorealistic banded golden-ochre gas giant (Saturn) with turbulent equatorial eddies & polar tint.
 */
export function createRealisticSaturnTexture() {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  [
    "#3a3d4e",
    "#6e6958",
    "#a89474",
    "#d4bc92",
    "#b89c70",
    "#e2cea6",
    "#c9ad80",
    "#9c815c",
    "#c5aa82",
    "#8e7c64",
    "#47454c",
  ].forEach((col, idx, arr) => {
    grad.addColorStop(idx / (arr.length - 1), col);
  });
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Turbulent horizontal jet streams with soft sinusoidal waviness
  for (let i = 0; i < 160; i++) {
    const baseY = seeded(i * 3 + 50) * H;
    const amp = 1.2 + seeded(i * 5 + 11) * 4.5;
    const freq = 2 + Math.floor(seeded(i * 7 + 13) * 5);
    const phase = seeded(i * 11) * Math.PI * 2;
    ctx.strokeStyle =
      i % 3 === 0
        ? "rgba(255, 245, 224, 0.14)"
        : i % 3 === 1
          ? "rgba(72, 52, 34, 0.16)"
          : "rgba(186, 152, 108, 0.14)";
    ctx.lineWidth = 2 + seeded(i * 3 + 51) * 7;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const y = baseY + Math.sin((x / W) * Math.PI * 2 * freq + phase) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Subtle anticyclonic storm ovals
  for (let s = 0; s < 5; s++) {
    const sx = seeded(s * 13 + 7) * W;
    const sy = H * 0.25 + seeded(s * 17 + 3) * H * 0.5;
    const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 26);
    g.addColorStop(0, "rgba(250, 236, 208, 0.38)");
    g.addColorStop(1, "rgba(200, 170, 120, 0)");
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(2.1, 0.72);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * High-resolution Saturnian ring system texture with C-ring, B-ring, Cassini Division, A-ring, and Encke Gap.
 */
export function createRealisticRingTexture() {
  const W = 1024;
  const H = 32;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  for (let x = 0; x < W; x++) {
    const t = x / W;
    let alpha = 0;
    let r = 212;
    let g = 194;
    let b = 164;

    if (t < 0.08 || t > 0.96) {
      alpha = 0;
    } else if (t < 0.22) {
      // C-ring (faint dusky inner ring)
      alpha = 0.16 * smoothstepLocal(0.08, 0.16, t);
      r = 160;
      g = 152;
      b = 148;
    } else if (t < 0.56) {
      // B-ring (dense bright icy ringlets)
      alpha = 0.62 + 0.28 * Math.sin(t * 210) * 0.5 + 0.14 * Math.sin(t * 530);
      r = 228;
      g = 210;
      b = 178;
    } else if (t < 0.63) {
      // Cassini Division (sharp dark gap!)
      alpha = 0.04;
    } else if (t < 0.87) {
      // A-ring with Encke Gap
      const encke = t > 0.815 && t < 0.828;
      alpha = encke ? 0.05 : 0.44 + 0.16 * Math.sin(t * 260);
      r = 204;
      g = 192;
      b = 172;
    } else if (t > 0.91 && t < 0.93) {
      // Narrow F-ring braid
      alpha = 0.28;
      r = 220;
      g = 212;
      b = 196;
    }

    alpha *= 0.85 + seeded(x * 13) * 0.15;
    alpha = Math.max(0, Math.min(0.92, alpha));
    ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
    ctx.fillRect(x, 0, 1, H);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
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
  const W = 1024;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");

  const b = document.createElement("canvas");
  b.width = W;
  b.height = H;
  const bCtx = b.getContext("2d");

  ctx.fillStyle = "#c8cdd4";
  ctx.fillRect(0, 0, W, H);
  bCtx.fillStyle = "#848484";
  bCtx.fillRect(0, 0, W, H);

  // Subtle dusty regolith grain
  for (let i = 0; i < 900; i++) {
    const x = seeded(i * 5 + 3) * W;
    const y = seeded(i * 5 + 7) * H;
    const r = 4 + seeded(i * 5 + 11) * 20;
    const light = seeded(i * 9) > 0.5;
    ctx.fillStyle = light ? "rgba(232,235,240,0.12)" : "rgba(92,98,108,0.12)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark basaltic lunar maria basins
  for (let i = 0; i < 20; i++) {
    const mx = seeded(i * 7 + 1) * W;
    const my = 60 + seeded(i * 7 + 2) * (H - 120);
    const rx = 46 + seeded(i * 7 + 3) * 124;
    const ry = rx * (0.55 + seeded(i * 7 + 4) * 0.38);
    const g = ctx.createRadialGradient(mx, my, 6, mx, my, rx);
    g.addColorStop(0, "rgba(88, 94, 106, 0.78)");
    g.addColorStop(0.6, "rgba(116, 122, 134, 0.44)");
    g.addColorStop(1, "rgba(200, 205, 212, 0)");
    ctx.save();
    ctx.translate(mx, my);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Impact craters with bright rim highlights, ejecta rays & recessed bowls
  for (let i = 0; i < 160; i++) {
    const cx = seeded(i * 11 + 5) * W;
    const cy = 36 + seeded(i * 11 + 6) * (H - 72);
    const r = 3 + seeded(i * 11 + 7) * 26;
    if (r > 18) {
      for (let ray = 0; ray < 8; ray++) {
        const a = (ray / 8) * Math.PI * 2 + seeded(i * 19 + ray) * 0.4;
        ctx.strokeStyle = "rgba(242, 246, 250, 0.14)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.lineTo(cx + Math.cos(a) * r * 3.1, cy + Math.sin(a) * r * 3.1);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = "rgba(244, 248, 252, 0.56)";
    ctx.lineWidth = Math.max(1.2, r * 0.15);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(76, 82, 94, 0.42)";
    ctx.beginPath();
    ctx.arc(cx + r * 0.12, cy + r * 0.08, r * 0.78, 0, Math.PI * 2);
    ctx.fill();

    bCtx.strokeStyle = "rgba(235,235,235,0.7)";
    bCtx.lineWidth = Math.max(1.2, r * 0.18);
    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.stroke();
    bCtx.fillStyle = "rgba(32,32,32,0.58)";
    bCtx.beginPath();
    bCtx.arc(cx, cy, r * 0.76, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.anisotropy = 4;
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
