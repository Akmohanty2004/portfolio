import * as THREE from "three";

const seeded = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

function configureTex(canvas, { repeatX = 1, repeatY = 1, srgb = true, clampS = false, aniso = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = clampS ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = aniso;
  return tex;
}

/**
 * Generates ultra-smooth, anti-aliased 1024x1024 realistic highway asphalt PBR maps
 * (silky mineral diffuse albedo + mipmapped micro-grain bumpMap + lane roughnessMap)
 * designed with zero blocky pixel artifacts at shallow grazing driving angles.
 */
export function createAsphaltTextures() {
  const S = 1024;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = S;
  colorCanvas.height = S;
  const ctx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext("2d");

  // 1. Rich realistic sun-weathered tarmac gradient across width (subtle polished wheel tracks)
  const roadGrad = ctx.createLinearGradient(0, 0, S, 0);
  roadGrad.addColorStop(0.0, "#232830");
  roadGrad.addColorStop(0.07, "#2c313b");
  roadGrad.addColorStop(0.24, "#1f242c");
  roadGrad.addColorStop(0.47, "#303641");
  roadGrad.addColorStop(0.53, "#303641");
  roadGrad.addColorStop(0.76, "#1f242c");
  roadGrad.addColorStop(0.93, "#2c313b");
  roadGrad.addColorStop(1.0, "#232830");
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 0, S, S);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, 512, 512);

  // Smooth continuous roughness gradient (shinier compacted tire tracks, rougher shoulders)
  const roughGrad = rCtx.createLinearGradient(0, 0, 512, 0);
  roughGrad.addColorStop(0.0, "#ebebeb");
  roughGrad.addColorStop(0.24, "#949494");
  roughGrad.addColorStop(0.5, "#c8c8c8");
  roughGrad.addColorStop(0.76, "#949494");
  roughGrad.addColorStop(1.0, "#ebebeb");
  rCtx.fillStyle = roughGrad;
  rCtx.fillRect(0, 0, 512, 512);

  // 2. Soft mottled bitumen roller washes & subtle oil sheen bands
  for (let i = 0; i < 48; i++) {
    const px = seeded(i * 7 + 1) * S;
    const py = seeded(i * 7 + 2) * S;
    const rad = 50 + seeded(i * 7 + 3) * 120;
    const shade = seeded(i * 7 + 4) > 0.5 ? "rgba(64,72,84,0.08)" : "rgba(10,14,20,0.1)";
    const g = ctx.createRadialGradient(px, py, 4, px, py, rad);
    g.addColorStop(0, shade);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle dark tar hairline crack sealer patterns for genuine civil highway character
  ctx.strokeStyle = "rgba(10, 12, 16, 0.34)";
  ctx.lineWidth = 1.6;
  for (let c = 0; c < 4; c++) {
    let cx = 120 + seeded(c * 13) * (S - 240);
    let cy = seeded(c * 13 + 1) * S * 0.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 10; s++) {
      cx += (seeded(c * 29 + s) - 0.5) * 44;
      cy += 18 + seeded(c * 31 + s) * 24;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // 3. Soft anti-aliased fine stone aggregate dots (circular micro-grains, zero square pixels)
  for (let i = 0; i < 5400; i++) {
    const x = seeded(i * 3 + 1) * S;
    const y = seeded(i * 3 + 2) * S;
    const r = 0.5 + seeded(i * 3 + 3) * 1.15;
    const tone = seeded(i * 5 + 7);
    ctx.fillStyle =
      tone > 0.78
        ? "rgba(164, 176, 192, 0.13)"
        : tone > 0.42
          ? "rgba(14, 18, 24, 0.2)"
          : "rgba(58, 68, 82, 0.16)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    if (i < 2800) {
      const bx = x * 0.5;
      const by = y * 0.5;
      bCtx.fillStyle = tone > 0.5 ? "rgba(156,156,156,0.18)" : "rgba(100,100,100,0.18)";
      bCtx.beginPath();
      bCtx.arc(bx, by, r * 0.72, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  // 4. Longitudinal paving seam
  ctx.strokeStyle = "rgba(12, 16, 22, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(S * 0.5, 0);
  ctx.lineTo(S * 0.5, S);
  ctx.stroke();

  // 5. Crisp thermoplastic white shoulder stripes + weathered amber centerlines
  ctx.fillStyle = "rgba(232, 236, 240, 0.9)";
  ctx.fillRect(46, 0, 17, S);
  ctx.fillRect(S - 63, 0, 17, S);

  ctx.fillStyle = "rgba(235, 164, 34, 0.92)";
  ctx.fillRect(S / 2 - 9, 44, 18, 376);
  ctx.fillRect(S / 2 - 9, 556, 18, 376);

  // Subtle matte paint wear along stripes in roughness map
  rCtx.fillStyle = "#c8c8c8";
  rCtx.fillRect(23, 0, 8.5, 512);
  rCtx.fillRect(512 - 31.5, 0, 8.5, 512);
  rCtx.fillRect(256 - 4.5, 22, 9, 188);
  rCtx.fillRect(256 - 4.5, 278, 9, 188);

  return {
    map: configureTex(colorCanvas, { clampS: true, aniso: 16 }),
    bumpMap: configureTex(bumpCanvas, { srgb: false, clampS: true, aniso: 16 }),
    roughnessMap: configureTex(roughCanvas, { srgb: false, clampS: true, aniso: 16 }),
  };
}

/**
 * Lush organic meadow grass PBR diffuse & bump maps with natural clover patches (zero harsh dashes).
 */
export function createGrassPbrMaps(repeat = 72) {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");

  const b = document.createElement("canvas");
  b.width = S;
  b.height = S;
  const bCtx = b.getContext("2d");

  // Bright neutral luminance so sunlit vertex colors control vibrant meadow greens without muddy dark multiplication
  ctx.fillStyle = "#c2cca8";
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, S, S);

  // Soft mottled meadow tonal patches
  for (let i = 0; i < 64; i++) {
    const px = seeded(i * 5 + 1) * S;
    const py = seeded(i * 5 + 2) * S;
    const rad = 26 + seeded(i * 5 + 3) * 68;
    const tone = seeded(i * 7 + 2);
    const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(
      0,
      tone > 0.62
        ? "rgba(225,236,192,0.28)"
        : tone > 0.3
          ? "rgba(132,150,104,0.26)"
          : "rgba(182,174,132,0.18)"
    );
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine anti-aliased grass blade tuft micro-texture
  for (let i = 0; i < 5200; i++) {
    const x = seeded(i * 3 + 11) * S;
    const y = seeded(i * 3 + 12) * S;
    const ang = (seeded(i * 3 + 13) - 0.5) * 1.1;
    const len = 3 + seeded(i * 3 + 14) * 6;
    const t = seeded(i * 5 + 17);
    ctx.strokeStyle =
      t > 0.72
        ? "rgba(218, 228, 198, 0.28)"
        : t > 0.38
          ? "rgba(90, 108, 76, 0.32)"
          : "rgba(148, 166, 128, 0.26)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len);
    ctx.stroke();

    if (i < 2600) {
      bCtx.strokeStyle = t > 0.5 ? "rgba(185,185,185,0.24)" : "rgba(72,72,72,0.24)";
      bCtx.lineWidth = 1.1;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len);
      bCtx.stroke();
    }
  }

  return {
    map: configureTex(c, { repeatX: repeat, repeatY: repeat, aniso: 12 }),
    bumpMap: configureTex(b, { repeatX: repeat, repeatY: repeat, srgb: false, aniso: 8 }),
  };
}

/**
 * Seamless procedural wave normal map for realistic animated water ripples (lake, pool & fountain).
 */
export function createWaterNormalMap(repeat = 6) {
  const S = 256;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(S, S);
  const data = img.data;

  const hAt = (x, y) => {
    const u = (x / S) * Math.PI * 2;
    const v = (y / S) * Math.PI * 2;
    return (
      Math.sin(u * 3 + Math.cos(v * 2) * 0.7) * 0.35 +
      Math.cos(v * 5 - u * 2) * 0.25 +
      Math.sin((u + v) * 7) * 0.14 +
      Math.cos((u * 4 - v * 6)) * 0.12
    );
  };

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (hAt(x + 1, y) - hAt(x - 1, y)) * 1.45;
      const dy = (hAt(x, y + 1) - hAt(x, y - 1)) * 1.45;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      const idx = (y * S + x) * 4;
      data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  return configureTex(canvas, { repeatX: repeat, repeatY: repeat, srgb: false, aniso: 4 });
}

/**
 * Furrowed oak/pine bark diffuse + bumpMap.
 */
export function createBarkPbrMaps() {
  const W = 256;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");

  const b = document.createElement("canvas");
  b.width = W;
  b.height = H;
  const bCtx = b.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#543b2b");
  grad.addColorStop(0.75, "#422e20");
  grad.addColorStop(1, "#2f2c1c");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, W, H);

  for (let i = 0; i < 240; i++) {
    let x = seeded(i * 4 + 1) * W;
    let y = seeded(i * 4 + 2) * H;
    const steps = 6 + Math.floor(seeded(i * 4 + 3) * 7);
    const w = 1.8 + seeded(i * 4 + 4) * 4.8;
    const dark = seeded(i * 7) > 0.45;
    ctx.strokeStyle = dark ? "rgba(22, 13, 8, 0.56)" : "rgba(132, 98, 72, 0.38)";
    bCtx.strokeStyle = dark ? "rgba(38, 38, 38, 0.68)" : "rgba(208, 208, 208, 0.56)";
    ctx.lineWidth = w;
    bCtx.lineWidth = w;
    ctx.lineCap = "round";
    bCtx.lineCap = "round";
    ctx.beginPath();
    bCtx.beginPath();
    ctx.moveTo(x, y);
    bCtx.moveTo(x, y);
    for (let s = 0; s < steps; s++) {
      x += (seeded(i * 19 + s * 7) - 0.5) * 9;
      y += 10 + seeded(i * 23 + s * 5) * 14;
      ctx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    ctx.stroke();
    bCtx.stroke();
  }

  for (let i = 0; i < 70; i++) {
    const mx = seeded(i * 5 + 31) * W;
    const my = 365 + seeded(i * 5 + 32) * 145;
    const mr = 4 + seeded(i * 5 + 33) * 14;
    ctx.fillStyle = "rgba(62, 102, 46, 0.35)";
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: configureTex(c, { aniso: 4 }),
    bumpMap: configureTex(b, { srgb: false, aniso: 4 }),
  };
}

/**
 * Woven carbon-fiber diffuse + bumpMap for supercar trim & steering wheel.
 */
export function createCarbonFiberTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#11161f";
  ctx.fillRect(0, 0, 64, 64);

  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      ctx.fillStyle = alt ? "#222c3b" : "#0b0f17";
      ctx.fillRect(x, y, 7, 7);
      ctx.fillStyle = alt ? "rgba(160, 176, 198, 0.24)" : "rgba(32, 43, 60, 0.35)";
      ctx.fillRect(x + 1, y + 1, 3, 5);
    }
  }

  return configureTex(canvas, { repeatX: 10, repeatY: 10, aniso: 8 });
}

/**
 * Soft radial feathered multi-layer contact AO shadow beneath the GT coupe.
 */
export function createCarContactShadowTexture() {
  const W = 256;
  const H = 512;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, W, H);
  // Wide soft ambient occlusion halo
  const g1 = ctx.createRadialGradient(W / 2, H / 2, 18, W / 2, H / 2, 128);
  g1.addColorStop(0, "rgba(0,0,0,0.68)");
  g1.addColorStop(0.55, "rgba(0,0,0,0.34)");
  g1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.scale(1, 1.92);
  ctx.fillStyle = g1;
  ctx.beginPath();
  ctx.arc(W / 2, H / (2 * 1.92), 124, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Tight dark wheelbase core
  const g2 = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 84);
  g2.addColorStop(0, "rgba(0,0,0,0.75)");
  g2.addColorStop(0.65, "rgba(0,0,0,0.45)");
  g2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.scale(1, 2.05);
  ctx.fillStyle = g2;
  ctx.beginPath();
  ctx.arc(W / 2, H / (2 * 2.05), 82, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crisp realistic metal automotive registration plate texture.
 */
export function createLicensePlateTexture(plate = "OD 02 AK 2026") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);

  // Left IND blue strip
  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(8, 8, 56, 112);
  ctx.fillStyle = "#fef3c7";
  ctx.font = "700 18px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("IND", 36, 98);

  ctx.fillStyle = "#0f172a";
  ctx.font = "900 54px monospace";
  ctx.textAlign = "center";
  ctx.fillText(plate, 282, 82);

  return configureTex(canvas, { aniso: 8 });
}

/**
 * Illuminated automotive cockpit instrument cluster texture.
 */
export function createDashboardClusterTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#050911";
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 184);

  const drawDial = (cx, cy, r, accent, label, val) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 2.22);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 1.72);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.fillStyle = "#f1f5f9";
    ctx.font = "700 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(val, cx, cy + 6);
    ctx.fillStyle = accent;
    ctx.font = "600 11px monospace";
    ctx.fillText(label, cx, cy + 26);
  };

  drawDial(108, 102, 62, "#38bdf8", "RPM x1000", "4.8");
  drawDial(404, 102, 62, "#22d3ee", "DRIVE MODE", "SPORT+");

  ctx.fillStyle = "rgba(14, 165, 233, 0.14)";
  ctx.fillRect(194, 28, 124, 136);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(194, 28, 124, 136);

  ctx.fillStyle = "#7dd3fc";
  ctx.font = "700 12px monospace";
  ctx.textAlign = "center";
  ctx.fillText("AKM NAV OS", 256, 56);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 24px sans-serif";
  ctx.fillText("READY", 256, 98);
  ctx.fillStyle = "#34d399";
  ctx.font = "600 11px monospace";
  ctx.fillText("7 CHAPTERS", 256, 126);
  ctx.fillStyle = "#94a3b8";
  ctx.fillText("AWD ACTIVE", 256, 146);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Architectural glass curtain-wall texture with realistic interior room depth,
 * horizontal spandrel floor slabs, mullions, and subtle sky reflections.
 */
export function createFacadeGlassTexture(tint = "#162d47", litWarm = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 512, 512);

  for (let row = 0; row < 10; row++) {
    const sy = row * 51.2;
    // Concrete floor spandrel band behind glass
    ctx.fillStyle = "rgba(15, 22, 32, 0.72)";
    ctx.fillRect(0, sy, 512, 10);

    for (let col = 0; col < 6; col++) {
      const x = col * (512 / 6) + 3;
      const w = 512 / 6 - 6;
      const y = sy + 11;
      const h = 38;
      const r = seeded(row * 19 + col * 37 + 5);

      const paneGrad = ctx.createLinearGradient(x, y, x, y + h);
      if (litWarm && r > 0.62) {
        paneGrad.addColorStop(0, "rgba(254, 232, 174, 0.78)");
        paneGrad.addColorStop(1, "rgba(217, 165, 92, 0.42)");
      } else if (r > 0.4) {
        paneGrad.addColorStop(0, "rgba(148, 198, 232, 0.34)");
        paneGrad.addColorStop(0.55, "rgba(42, 74, 108, 0.32)");
        paneGrad.addColorStop(1, "rgba(20, 34, 52, 0.62)");
      } else {
        paneGrad.addColorStop(0, "rgba(72, 104, 136, 0.28)");
        paneGrad.addColorStop(1, "rgba(10, 18, 28, 0.75)");
      }
      ctx.fillStyle = paneGrad;
      ctx.fillRect(x, y, w, h);

      // Subtle interior Venetian blind / ceiling strip hint
      if (r > 0.5 && r < 0.78) {
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(x + 4, y + 4, w - 8, 4);
      }

      // Vertical brushed aluminum mullion
      ctx.fillStyle = "rgba(180, 194, 210, 0.22)";
      ctx.fillRect(x - 3, sy, 3, 52);
    }
  }

  return configureTex(canvas, { aniso: 8 });
}

/**
 * Architectural stone/plaza interlocking ashlar travertine pavers (diffuse + grout bumpMap).
 */
export function createPlazaPaverPbrMaps(repeat = 6) {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");

  const b = document.createElement("canvas");
  b.width = S;
  b.height = S;
  const bCtx = b.getContext("2d");

  ctx.fillStyle = "#3f4650";
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = "#484848";
  bCtx.fillRect(0, 0, S, S);

  const tileH = 32;
  const tileW = 64;
  for (let row = 0; row < S / tileH; row++) {
    const offset = row % 2 === 1 ? tileW * 0.5 : 0;
    for (let col = -1; col <= S / tileW; col++) {
      const x = col * tileW + offset;
      const y = row * tileH;
      const seedVal = seeded(row * 31 + col * 17);
      const r = Math.floor(112 + seedVal * 34);
      const g = Math.floor(112 + seedVal * 32);
      const bl = Math.floor(110 + seedVal * 30);
      ctx.fillStyle = `rgb(${r},${g},${bl})`;
      ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(x + 2, y + 2, tileW - 4, 3);
      bCtx.fillStyle = "#d4d4d4";
      bCtx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
    }
  }

  for (let i = 0; i < 2200; i++) {
    const gx = seeded(i * 3 + 1) * S;
    const gy = seeded(i * 3 + 2) * S;
    ctx.fillStyle = seeded(i * 7) > 0.5 ? "rgba(15,23,42,0.09)" : "rgba(241,245,249,0.08)";
    ctx.beginPath();
    ctx.arc(gx, gy, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: configureTex(c, { repeatX: repeat, repeatY: repeat, aniso: 12 }),
    bumpMap: configureTex(b, { repeatX: repeat, repeatY: repeat, srgb: false, aniso: 8 }),
  };
}

export function createPlazaPaverTexture() {
  return createPlazaPaverPbrMaps(6).map;
}

/**
 * Trowel-finished limestone/concrete stucco diffuse + fine plaster bumpMap.
 */
export function createStuccoPbrMaps(baseHex = "#e5e3dc", repeat = 2) {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");

  const b = document.createElement("canvas");
  b.width = S;
  b.height = S;
  const bCtx = b.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, S, S);

  for (let i = 0; i < 72; i++) {
    const x = seeded(i * 5 + 1) * S;
    const y = seeded(i * 5 + 2) * S;
    const rad = 18 + seeded(i * 5 + 3) * 48;
    const light = seeded(i * 9) > 0.5;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, light ? "rgba(255,255,255,0.055)" : "rgba(0,0,0,0.045)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    const bg = bCtx.createRadialGradient(x, y, 2, x, y, rad * 0.7);
    bg.addColorStop(0, light ? "rgba(180,180,180,0.22)" : "rgba(80,80,80,0.22)");
    bg.addColorStop(1, "rgba(128,128,128,0)");
    bCtx.fillStyle = bg;
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.7, 0, Math.PI * 2);
    bCtx.fill();
  }

  for (let i = 0; i < 1600; i++) {
    const x = seeded(i * 7 + 1) * S;
    const y = seeded(i * 7 + 2) * S;
    const light = seeded(i * 11) > 0.5;
    ctx.fillStyle = light ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)";
    ctx.beginPath();
    ctx.arc(x, y, 0.9, 0, Math.PI * 2);
    ctx.fill();
    bCtx.fillStyle = light ? "rgba(165,165,165,0.2)" : "rgba(95,95,95,0.2)";
    bCtx.beginPath();
    bCtx.arc(x, y, 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  ctx.strokeStyle = "rgba(30,41,59,0.09)";
  ctx.lineWidth = 1.5;
  bCtx.strokeStyle = "rgba(60,60,60,0.35)";
  bCtx.lineWidth = 2;
  for (let y = 128; y < S; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(S, y);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(S, y);
    bCtx.stroke();
  }

  return {
    map: configureTex(c, { repeatX: repeat, repeatY: repeat, aniso: 8 }),
    bumpMap: configureTex(b, { repeatX: repeat, repeatY: repeat, srgb: false, aniso: 8 }),
  };
}

export function createConcreteStuccoTexture(baseHex = "#e5e5e0", repeat = 2) {
  return createStuccoPbrMaps(baseHex, repeat).map;
}

/**
 * Warm cedar/teak wood planking diffuse + grain bumpMap.
 */
export function createWoodPbrMaps(repeatX = 2, repeatY = 2) {
  const S = 256;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");

  const b = document.createElement("canvas");
  b.width = S;
  b.height = S;
  const bCtx = b.getContext("2d");

  ctx.fillStyle = "#8a522c";
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = "#969696";
  bCtx.fillRect(0, 0, S, S);

  const plankH = 32;
  for (let p = 0; p < S / plankH; p++) {
    const y = p * plankH;
    const shade = Math.floor(seeded(p * 19 + 3) * 28);
    ctx.fillStyle = `rgb(${124 + shade},${72 + Math.floor(shade * 0.65)},${38 + Math.floor(shade * 0.35)})`;
    ctx.fillRect(0, y + 1, S, plankH - 2);
    for (let g = 0; g < 20; g++) {
      const gy = y + 3 + seeded(p * 41 + g) * (plankH - 6);
      ctx.fillStyle = g % 2 === 0 ? "rgba(56,28,10,0.2)" : "rgba(218,148,88,0.16)";
      ctx.fillRect(0, gy, S, 1.5);
      bCtx.fillStyle = g % 2 === 0 ? "rgba(70,70,70,0.22)" : "rgba(185,185,185,0.18)";
      bCtx.fillRect(0, gy, S, 1.5);
    }
    ctx.fillStyle = "rgba(28,16,8,0.6)";
    ctx.fillRect(0, y, S, 2);
    bCtx.fillStyle = "#282828";
    bCtx.fillRect(0, y, S, 2.5);
  }

  return {
    map: configureTex(c, { repeatX, repeatY, aniso: 8 }),
    bumpMap: configureTex(b, { repeatX, repeatY, srgb: false, aniso: 8 }),
  };
}

export function createArchitecturalWoodTexture(repeatX = 2, repeatY = 2) {
  return createWoodPbrMaps(repeatX, repeatY).map;
}

/**
 * Kiln-fired red terracotta brickwork diffuse + recessed mortar bumpMap.
 */
export function createBrickPbrMaps(repeatX = 4, repeatY = 3) {
  const S = 256;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");

  const b = document.createElement("canvas");
  b.width = S;
  b.height = S;
  const bCtx = b.getContext("2d");

  ctx.fillStyle = "#cbc3b8";
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = "#3a3a3a";
  bCtx.fillRect(0, 0, S, S);

  const bH = 16;
  const bW = 32;
  for (let row = 0; row < S / bH; row++) {
    const shift = row % 2 === 1 ? bW / 2 : 0;
    for (let col = -1; col <= S / bW; col++) {
      const bx = col * bW + shift;
      const by = row * bH;
      const tone = seeded(row * 23 + col * 11);
      const r = Math.floor(136 + tone * 44);
      const g = Math.floor(56 + tone * 24);
      const bl = Math.floor(40 + tone * 18);
      ctx.fillStyle = `rgb(${r},${g},${bl})`;
      ctx.fillRect(bx + 1.5, by + 1.5, bW - 3, bH - 3);
      bCtx.fillStyle = `rgb(${Math.floor(185 + tone * 35)},${Math.floor(185 + tone * 35)},${Math.floor(185 + tone * 35)})`;
      bCtx.fillRect(bx + 1.5, by + 1.5, bW - 3, bH - 3);
    }
  }

  return {
    map: configureTex(c, { repeatX, repeatY, aniso: 8 }),
    bumpMap: configureTex(b, { repeatX, repeatY, srgb: false, aniso: 8 }),
  };
}

export function createBrickFacadeTexture(repeatX = 4, repeatY = 3) {
  return createBrickPbrMaps(repeatX, repeatY).map;
}

/**
 * Sectional insulated smart garage door texture with brushed aluminum slats & frosted transom glass.
 */
export function createGarageDoorSlatTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#26303d";
  ctx.fillRect(0, 0, 512, 256);

  for (let row = 0; row < 5; row++) {
    const y = row * 51;
    const grad = ctx.createLinearGradient(0, y, 0, y + 48);
    grad.addColorStop(0, "#4b596b");
    grad.addColorStop(0.5, "#334155");
    grad.addColorStop(1, "#1e293b");
    ctx.fillStyle = grad;
    ctx.fillRect(6, y + 3, 500, 44);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(6, y + 4, 500, 3);
  }

  for (let w = 0; w < 4; w++) {
    const wx = 26 + w * 122;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(wx - 3, 12, 102, 28);
    const gl = ctx.createLinearGradient(wx, 14, wx + 96, 38);
    gl.addColorStop(0, "#fef3c7");
    gl.addColorStop(1, "#bae6fd");
    ctx.fillStyle = gl;
    ctx.fillRect(wx, 14, 96, 24);
  }

  return configureTex(canvas, { aniso: 8 });
}

/**
 * Stratified quarry rock diffuse + craggy bumpMap for open-world boulders.
 */
export function createRockPbrMaps() {
  const S = 256;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");

  const b = document.createElement("canvas");
  b.width = S;
  b.height = S;
  const bCtx = b.getContext("2d");

  ctx.fillStyle = "#69717a";
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, S, S);

  for (let i = 0; i < 850; i++) {
    const x = seeded(i * 4 + 1) * S;
    const y = seeded(i * 4 + 2) * S;
    const rad = 4 + seeded(i * 4 + 3) * 14;
    const shade = seeded(i * 7 + 5);
    ctx.fillStyle =
      shade > 0.74
        ? "rgba(92, 110, 72, 0.34)"
        : shade > 0.38
          ? "rgba(156, 162, 170, 0.32)"
          : "rgba(42, 47, 54, 0.36)";
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = shade > 0.5 ? "rgba(195,195,195,0.28)" : "rgba(52,52,52,0.32)";
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.85, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: configureTex(c, { aniso: 4 }),
    bumpMap: configureTex(b, { srgb: false, aniso: 4 }),
  };
}

export function createRockSurfaceTexture() {
  return createRockPbrMaps().map;
}

/**
 * Alpha-cutout scalloped pine spruce bough texture so pine silhouettes look feathery & organic.
 */
/**
 * Lush alpha-cutout conifer pine bough spray texture (dense overlapping feathery needles that preserve mipmap coverage).
 */
export function createPineSprigAlphaTexture() {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");

  const cx = S / 2;
  const cy = S / 2;
  // Soft inner branch hub so core never shows gaps through mipmaps
  ctx.fillStyle = "#173d23";
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fill();

  const branches = 18;
  for (let b = 0; b < branches; b++) {
    const ang = (b / branches) * Math.PI * 2 + (seeded(b * 7) - 0.5) * 0.22;
    const len = 172 + seeded(b * 11 + 3) * 68;
    // Woody spine
    ctx.strokeStyle = "#3b2c1e";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * len * 0.85, cy + Math.sin(ang) * len * 0.85);
    ctx.stroke();

    for (let n = 0; n < 38; n++) {
      const t = n / 38;
      const dist = 16 + t * len;
      const bx = cx + Math.cos(ang) * dist;
      const by = cy + Math.sin(ang) * dist;
      const spread = (1 - t * 0.58) * 52 + 12;
      for (let side = -1; side <= 1; side += 2) {
        const nAng = ang + side * (0.58 + seeded(n * 5 + b) * 0.34);
        const col =
          t > 0.68
            ? "rgba(66, 146, 78, 0.99)"
            : t > 0.34
              ? "rgba(38, 98, 52, 0.99)"
              : "rgba(22, 62, 34, 0.99)";
        ctx.fillStyle = col;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(nAng);
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.quadraticCurveTo(spread * 0.55, -10, spread, 0);
        ctx.quadraticCurveTo(spread * 0.55, 10, 0, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Dense botanical grass blade + wildflower tuft card texture for natural ground coverage.
 */
export function createGrassTuftTexture() {
  const S = 256;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");

  for (let i = 0; i < 42; i++) {
    const baseX = 36 + seeded(i * 7 + 1) * 184;
    const h = 88 + seeded(i * 7 + 2) * 138;
    const bend = (seeded(i * 7 + 3) - 0.5) * 74;
    const w = 6 + seeded(i * 7 + 4) * 7;
    const g = ctx.createLinearGradient(baseX, S, baseX + bend, S - h);
    g.addColorStop(0, "#2c5426");
    g.addColorStop(0.55, "#4c8a38");
    g.addColorStop(1, seeded(i * 5) > 0.45 ? "#8ec44d" : "#6ca842");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(baseX - w * 0.5, S);
    ctx.quadraticCurveTo(baseX + bend * 0.35, S - h * 0.55, baseX + bend, S - h);
    ctx.quadraticCurveTo(baseX + bend * 0.35 + w * 0.4, S - h * 0.55, baseX + w * 0.5, S);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crystalline snowflake sprite variants (0: crisp 6-point dendrite, 1: star crystal, 2: soft bokeh puff).
 */
export function createSnowflakeTextureVariant(variant = 0) {
  const S = 128;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  const cx = S / 2;
  const cy = S / 2;

  if (variant === 2) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * 0.48);
    g.addColorStop(0, "rgba(255,255,255,0.94)");
    g.addColorStop(0.38, "rgba(232,244,255,0.68)");
    g.addColorStop(0.75, "rgba(210,232,252,0.22)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  } else {
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, S * 0.45);
    glow.addColorStop(0, "rgba(255,255,255,0.65)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, S, S);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = "rgba(255,255,255,0.96)";
    ctx.lineCap = "round";

    for (let arm = 0; arm < 6; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI) / 3);
      ctx.lineWidth = variant === 0 ? 4.2 : 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -48);
      ctx.stroke();

      const branchPts = variant === 0 ? [-18, -32, -42] : [-20, -36];
      branchPts.forEach((by, bIdx) => {
        const blen = variant === 0 ? 18 - bIdx * 4.5 : 15 - bIdx * 3;
        ctx.lineWidth = 2.6 - bIdx * 0.4;
        ctx.beginPath();
        ctx.moveTo(0, by);
        ctx.lineTo(-blen, by - blen * 0.68);
        ctx.moveTo(0, by);
        ctx.lineTo(blen, by - blen * 0.68);
        ctx.stroke();
      });
      ctx.restore();
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Delicate translucent Spring cherry-blossom petal texture.
 */
export function createPetalTexture() {
  const S = 64;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");

  ctx.save();
  ctx.translate(32, 32);
  const g = ctx.createRadialGradient(0, -4, 2, 0, 0, 26);
  g.addColorStop(0, "rgba(255, 244, 248, 0.98)");
  g.addColorStop(0.55, "rgba(251, 207, 232, 0.9)");
  g.addColorStop(1, "rgba(244, 114, 182, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 24, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Concentric rain splash ripple ring texture rendered flat on wet asphalt.
 */
export function createRainRippleTexture() {
  const S = 64;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  ctx.strokeStyle = "rgba(226, 238, 250, 0.85)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(32, 32, 23, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(226, 238, 250, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(32, 32, 13, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft billowing spray puff texture for wet-road tire spray & snow dust wakes.
 */
export function createMistPuffTexture() {
  const S = 128;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(241, 245, 249, 0.55)");
  g.addColorStop(0.5, "rgba(226, 232, 240, 0.24)");
  g.addColorStop(1, "rgba(226, 232, 240, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crisp architectural anodized signpost banner texture (clean museum styling, zero cheesy neon box).
 */
export function createBannerSignTexture(badge, title, accent = "#38bdf8") {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, 640, 192);
  bg.addColorStop(0, "#0b1220");
  bg.addColorStop(1, "#111b2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 192);

  // Subtle architectural metallic inset trim
  ctx.strokeStyle = "rgba(226, 232, 240, 0.26)";
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 624, 176);

  // Sleek accent top bar
  ctx.fillStyle = accent;
  ctx.fillRect(10, 10, 620, 10);

  ctx.fillStyle = accent;
  ctx.font = "700 22px monospace";
  ctx.textAlign = "center";
  ctx.fillText(String(badge || "").slice(0, 38), 320, 66);

  ctx.fillStyle = "#f8fafc";
  const text = String(title || "");
  let fontPx = 38;
  ctx.font = `800 ${fontPx}px sans-serif`;
  while (ctx.measureText(text).width > 576 && fontPx > 22) {
    fontPx -= 2;
    ctx.font = `800 ${fontPx}px sans-serif`;
  }
  ctx.fillText(text, 320, 134);

  return configureTex(canvas, { aniso: 8 });
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/);
  const out = [];
  let line = "";
  for (let i = 0; i < words.length; i++) {
    const candidate = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) out.push(line);
      line = words[i];
    }
  }
  if (line) out.push(line);
  return out;
}

/**
 * Museum-grade architectural information monolith texture (1024x640):
 * subtle brushed dark slate surface, fine hairline framing, and crisp daylight/evening legibility.
 */
export function createDetailedInfoBoardTexture({
  badge = "",
  title = "",
  subtitle = "",
  lines = [],
  tags = [],
  accent = "#38bdf8",
  highlightRight = "",
}) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");

  const bgGrad = ctx.createLinearGradient(0, 0, 1024, 640);
  bgGrad.addColorStop(0, "#0a101d");
  bgGrad.addColorStop(0.55, "#111b2c");
  bgGrad.addColorStop(1, "#090f1b");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 640);

  const glow = ctx.createRadialGradient(860, 90, 12, 860, 90, 420);
  glow.addColorStop(0, `${accent}24`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 640);

  // Subtle architectural brushed border + accent top rail
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 1024, 12);
  ctx.strokeStyle = "rgba(226,232,240,0.22)";
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 22, 988, 600);

  // Badge pill
  ctx.fillStyle = `${accent}28`;
  ctx.fillRect(46, 46, 520, 42);
  ctx.fillStyle = accent;
  ctx.font = "800 22px monospace";
  ctx.textAlign = "left";
  ctx.fillText(badge.toUpperCase(), 62, 74);

  if (highlightRight) {
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(720, 46, 258, 42);
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "right";
    ctx.fillText(highlightRight, 962, 74);
    ctx.textAlign = "left";
  }

  // Title & Subtitle
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 44px sans-serif";
  const titleLines = wrapLines(ctx, title, 920).slice(0, 2);
  let y = 140;
  titleLines.forEach((tl) => {
    ctx.fillText(tl, 46, y);
    y += 48;
  });

  if (subtitle) {
    ctx.fillStyle = accent;
    ctx.font = "700 25px sans-serif";
    const subLines = wrapLines(ctx, subtitle, 920).slice(0, 2);
    subLines.forEach((sl) => {
      ctx.fillText(sl, 46, y + 4);
      y += 33;
    });
  }

  y += 10;
  ctx.fillStyle = "rgba(203, 213, 225, 0.25)";
  ctx.fillRect(46, y, 932, 2);
  y += 34;

  ctx.font = "600 25px sans-serif";
  lines.slice(0, 7).forEach((entry) => {
    if (y > 536) return;
    const wrapped = wrapLines(ctx, entry, 900).slice(0, 2);
    ctx.fillStyle = accent;
    ctx.fillRect(48, y - 14, 8, 8);
    ctx.fillStyle = "#e2e8f0";
    wrapped.forEach((wl) => {
      ctx.fillText(wl, 70, y);
      y += 33;
    });
    y += 6;
  });

  if (tags.length > 0) {
    let tx = 46;
    const ty = 558;
    ctx.font = "700 19px monospace";
    tags.slice(0, 6).forEach((tag) => {
      const w = Math.min(230, ctx.measureText(tag).width + 30);
      if (tx + w > 978) return;
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(tx, ty, w, 36);
      ctx.strokeStyle = `${accent}88`;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(tx, ty, w, 36);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(tag.slice(0, 20), tx + 15, ty + 24);
      tx += w + 12;
    });
  }

  return configureTex(canvas, { aniso: 8 });
}

/**
 * Compact illuminated floating label badge placed cleanly above each Skill hologram orb.
 */
export function createSkillPlateTexture(name, group, accent = "#22d3ee") {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgba(10, 16, 29, 0.94)";
  ctx.fillRect(0, 0, 384, 128);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 384, 8);
  ctx.strokeStyle = "rgba(226, 232, 240, 0.25)";
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 376, 120);

  ctx.fillStyle = accent;
  ctx.font = "700 21px monospace";
  ctx.textAlign = "center";
  ctx.fillText(String(group || "").toUpperCase().slice(0, 20), 192, 46);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 38px sans-serif";
  ctx.fillText(String(name || "").slice(0, 16), 192, 96);

  return configureTex(canvas, { aniso: 4 });
}

/**
 * Seamless high-contrast Parallax Occlusion Mapping (POM) height map for highway asphalt:
 * deep stone aggregate pits, tarred expansion cracks, and worn tire tracks.
 */
export function createAsphaltHeightMap() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#b8b8b8";
  ctx.fillRect(0, 0, S, S);

  // Subtle depressed wheel-track channels
  const trackGrad = ctx.createLinearGradient(0, 0, S, 0);
  trackGrad.addColorStop(0.0, "#cfcfcf");
  trackGrad.addColorStop(0.24, "#969696");
  trackGrad.addColorStop(0.5, "#c4c4c4");
  trackGrad.addColorStop(0.76, "#969696");
  trackGrad.addColorStop(1.0, "#cfcfcf");
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = trackGrad;
  ctx.fillRect(0, 0, S, S);
  ctx.globalAlpha = 1;

  // Coarse & fine crushed stone aggregate height relief
  for (let i = 0; i < 6500; i++) {
    const x = seeded(i * 5 + 3) * S;
    const y = seeded(i * 5 + 7) * S;
    const r = 0.9 + seeded(i * 5 + 11) * 2.4;
    const v = Math.floor(85 + seeded(i * 7 + 13) * 165);
    ctx.fillStyle = `rgba(${v},${v},${v},0.48)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep recessed weathering cracks (dark height = carved fissure catching raking sun!)
  for (let k = 0; k < 10; k++) {
    let cx = seeded(k * 17 + 1) * S;
    let cy = seeded(k * 17 + 2) * S;
    ctx.strokeStyle = "rgba(18,18,18,0.88)";
    ctx.lineWidth = 2.0 + seeded(k * 13) * 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 16; s++) {
      cx += (seeded(k * 37 + s * 3) - 0.48) * 32;
      cy += (seeded(k * 41 + s * 5) - 0.25) * 30;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    // Slightly raised tar lip along fissure edges
    ctx.strokeStyle = "rgba(235,235,235,0.22)";
    ctx.lineWidth = 4.6;
    ctx.stroke();
  }

  return configureTex(c, { srgb: false, clampS: false, aniso: 16 });
}

/**
 * Seamless high-contrast POM height map for destination plaza stone pavers:
 * deeply recessed grout/mortar channels + beveled chipped stone slabs.
 */
export function createPaverHeightMap(repeat = 6) {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");

  // Dark deep mortar bed
  ctx.fillStyle = "#1a1a1a";
  ctx.fillRect(0, 0, S, S);

  const rows = 4;
  const cols = 4;
  const cw = S / cols;
  const ch = S / rows;
  const gap = 8;

  for (let r = 0; r < rows; r++) {
    const offsetX = r % 2 === 1 ? cw * 0.5 : 0;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offsetX + gap * 0.5;
      const y = r * ch + gap * 0.5;
      const w = cw - gap;
      const h = ch - gap;
      const shade = Math.floor(195 + seeded(r * 19 + col * 11) * 52);

      // Soft beveled outer rim transitioning up from mortar
      ctx.fillStyle = `rgb(${Math.floor(shade * 0.65)},${Math.floor(shade * 0.65)},${Math.floor(shade * 0.65)})`;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x + 5, y + 5, w - 10, h - 10);

      // Surface micro-pits & cracks on each stone tile
      for (let p = 0; p < 24; p++) {
        const px = x + 6 + seeded(r * 97 + col * 43 + p * 3) * (w - 12);
        const py = y + 6 + seeded(r * 89 + col * 53 + p * 5) * (h - 12);
        const pr = 1.5 + seeded(p * 17 + r * 3) * 4;
        ctx.fillStyle = seeded(p * 29 + col) > 0.45 ? "rgba(120,120,120,0.28)" : "rgba(250,250,250,0.18)";
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return configureTex(c, { repeatX: repeat, repeatY: repeat, srgb: false, aniso: 12 });
}

/**
 * Seamless high-contrast POM height map for stratified granite quarry boulders.
 */
export function createRockHeightMap() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#888888";
  ctx.fillRect(0, 0, S, S);

  // Horizontal sedimentary rock strata bands
  for (let y = 0; y < S; y += 6) {
    const n = Math.sin(y * 0.09) * 28 + Math.cos(y * 0.23) * 18;
    const v = Math.floor(Math.min(255, Math.max(25, 130 + n)));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, S, 7);
  }

  // Angular quartz & granite plate ledges
  for (let i = 0; i < 420; i++) {
    const px = seeded(i * 5 + 1) * S;
    const py = seeded(i * 5 + 2) * S;
    const rx = 10 + seeded(i * 5 + 3) * 34;
    const ry = 6 + seeded(i * 5 + 4) * 18;
    const val = Math.floor(40 + seeded(i * 7 + 5) * 210);
    ctx.fillStyle = `rgba(${val},${val},${val},0.32)`;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, (seeded(i * 11) - 0.5) * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep sharp fissure cracks across granite face
  for (let k = 0; k < 22; k++) {
    let x = seeded(k * 13 + 3) * S;
    let y = seeded(k * 13 + 7) * S;
    ctx.strokeStyle = "rgba(12,12,12,0.85)";
    ctx.lineWidth = 1.6 + seeded(k * 7) * 3.0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 10; s++) {
      x += (seeded(k * 31 + s * 2) - 0.42) * 38;
      y += (seeded(k * 23 + s * 3) - 0.45) * 32;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return configureTex(c, { srgb: false, aniso: 8 });
}

/**
 * Seamless high-contrast POM height map for deeply furrowed tree bark ridges.
 */
export function createBarkHeightMap() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#525252";
  ctx.fillRect(0, 0, S, S);

  // Vertical bark ridges
  for (let i = 0; i < 62; i++) {
    const baseX = (i / 62) * S;
    const w = 4 + seeded(i * 7 + 1) * 7;
    const bright = Math.floor(165 + seeded(i * 9 + 3) * 85);
    ctx.strokeStyle = `rgba(${bright},${bright},${bright},0.85)`;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let y = 0; y <= S; y += 24) {
      const wobble = Math.sin(y * 0.045 + i * 1.7) * 5.5;
      if (y === 0) ctx.moveTo(baseX + wobble, y);
      else ctx.lineTo(baseX + wobble, y);
    }
    ctx.stroke();

    // Deep dark furrow canyon beside ridge
    ctx.strokeStyle = "rgba(12,12,12,0.82)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let y = 0; y <= S; y += 24) {
      const wobble = Math.sin(y * 0.045 + i * 1.7) * 5.5 + w * 0.6;
      if (y === 0) ctx.moveTo(baseX + wobble, y);
      else ctx.lineTo(baseX + wobble, y);
    }
    ctx.stroke();
  }

  return configureTex(c, { repeatX: 2, repeatY: 3, srgb: false, aniso: 8 });
}
