import * as THREE from "three";

const seeded = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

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

  // 1. Rich realistic sun-weathered tarmac gradient across width (subtle wheel-track sheen)
  const roadGrad = ctx.createLinearGradient(0, 0, S, 0);
  roadGrad.addColorStop(0.0, "#1d2128");
  roadGrad.addColorStop(0.06, "#282e38");
  roadGrad.addColorStop(0.24, "#1e232c");
  roadGrad.addColorStop(0.47, "#2c323d");
  roadGrad.addColorStop(0.53, "#2c323d");
  roadGrad.addColorStop(0.76, "#1e232c");
  roadGrad.addColorStop(0.94, "#282e38");
  roadGrad.addColorStop(1.0, "#1d2128");
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 0, S, S);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, 512, 512);

  // Smooth continuous roughness gradient (zero per-pixel square flicker)
  const roughGrad = rCtx.createLinearGradient(0, 0, 512, 0);
  roughGrad.addColorStop(0.0, "#e6e6e6");
  roughGrad.addColorStop(0.24, "#969696");
  roughGrad.addColorStop(0.5, "#c6c6c6");
  roughGrad.addColorStop(0.76, "#969696");
  roughGrad.addColorStop(1.0, "#e6e6e6");
  rCtx.fillStyle = roughGrad;
  rCtx.fillRect(0, 0, 512, 512);

  // 2. Soft mottled bitumen patch variation (large organic roller washes, zero sharp edges)
  for (let i = 0; i < 42; i++) {
    const px = seeded(i * 7 + 1) * S;
    const py = seeded(i * 7 + 2) * S;
    const rad = 55 + seeded(i * 7 + 3) * 110;
    const shade = seeded(i * 7 + 4) > 0.5 ? "rgba(56,64,76,0.08)" : "rgba(12,16,22,0.1)";
    const g = ctx.createRadialGradient(px, py, 4, px, py, rad);
    g.addColorStop(0, shade);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Soft anti-aliased fine stone aggregate dots (circular alpha-blended micro-grains)
  for (let i = 0; i < 4800; i++) {
    const x = seeded(i * 3 + 1) * S;
    const y = seeded(i * 3 + 2) * S;
    const r = 0.55 + seeded(i * 3 + 3) * 1.15;
    const tone = seeded(i * 5 + 7);
    ctx.fillStyle =
      tone > 0.78
        ? "rgba(160, 174, 192, 0.14)"
        : tone > 0.42
          ? "rgba(15, 19, 26, 0.2)"
          : "rgba(55, 65, 81, 0.16)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    if (i < 2400) {
      const bx = x * 0.5;
      const by = y * 0.5;
      bCtx.fillStyle = tone > 0.5 ? "rgba(152,152,152,0.16)" : "rgba(104,104,104,0.16)";
      bCtx.beginPath();
      bCtx.arc(bx, by, r * 0.7, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  // 4. Crisp longitudinal hairline tar expansion seams
  ctx.strokeStyle = "rgba(14, 17, 23, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(S * 0.5, 0);
  ctx.lineTo(S * 0.5, S);
  ctx.stroke();

  // 5. Crisp laser-clean highway shoulder markings + twin dashed centerlines
  ctx.fillStyle = "rgba(232, 238, 245, 0.92)";
  ctx.fillRect(46, 0, 16, S);
  ctx.fillRect(S - 62, 0, 16, S);

  ctx.fillStyle = "rgba(245, 168, 24, 0.94)";
  ctx.fillRect(S / 2 - 9, 44, 18, 376);
  ctx.fillRect(S / 2 - 9, 556, 18, 376);

  // Subtle matte coat over painted stripes on roughnessMap
  rCtx.fillStyle = "#c8c8c8";
  rCtx.fillRect(23, 0, 8, 512);
  rCtx.fillRect(512 - 31, 0, 8, 512);
  rCtx.fillRect(256 - 4.5, 22, 9, 188);
  rCtx.fillRect(256 - 4.5, 278, 9, 188);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.anisotropy = 16;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.minFilter = THREE.LinearMipmapLinearFilter;
  bumpMap.magFilter = THREE.LinearFilter;
  bumpMap.anisotropy = 16;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
  roughnessMap.magFilter = THREE.LinearFilter;
  roughnessMap.anisotropy = 16;

  return { map, bumpMap, roughnessMap };
}

/**
 * Woven carbon-fiber bump/roughness pattern for supercar trim & steering wheel.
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
      ctx.fillStyle = alt ? "#1f2937" : "#0b0f17";
      ctx.fillRect(x, y, 7, 7);
      ctx.fillStyle = alt ? "rgba(148, 163, 184, 0.22)" : "rgba(30, 41, 59, 0.35)";
      ctx.fillRect(x + 1, y + 1, 3, 5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

/**
 * Illuminated automotive cockpit instrument cluster texture.
 */
export function createDashboardClusterTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#040814";
  ctx.fillRect(0, 0, 512, 192);

  // Subtle metallic bevel
  ctx.strokeStyle = "#1e3a5f";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 184);

  // Left tachometer dial arc
  const drawDial = (cx, cy, r, accent, label, val) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 2.22);
    ctx.strokeStyle = "#172554";
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 1.72);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(val, cx, cy + 6);
    ctx.fillStyle = accent;
    ctx.font = "600 11px monospace";
    ctx.fillText(label, cx, cy + 26);
  };

  drawDial(108, 102, 62, "#38bdf8", "RPM x1000", "4.8");
  drawDial(404, 102, 62, "#22d3ee", "DRIVE MODE", "SPORT+");

  // Center digital route telemetry card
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
 * Modern glass curtain-wall architectural texture with warm & sky interior reflections.
 */
export function createFacadeGlassTexture(tint = "#0f2744", litWarm = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 256, 512);

  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 8; col++) {
      const r = seeded(row * 17 + col * 31 + 3);
      const x = col * 32 + 3;
      const y = row * 32 + 3;
      const warmWindow = litWarm && r > 0.58;
      ctx.fillStyle = warmWindow
        ? "rgba(253, 224, 140, 0.72)"
        : r > 0.42
          ? "rgba(125, 211, 252, 0.34)"
          : "rgba(15, 23, 42, 0.55)";
      ctx.fillRect(x, y, 26, 26);

      // Mullion gleam
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      ctx.fillRect(x, y, 26, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Architectural stone/plaza interlocking ashlar travertine pavers (512x512).
 */
export function createPlazaPaverTexture() {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#3f4754";
  ctx.fillRect(0, 0, S, S);

  const tileH = 32;
  const tileW = 64;
  for (let row = 0; row < S / tileH; row++) {
    const offset = row % 2 === 1 ? tileW * 0.5 : 0;
    for (let col = -1; col <= S / tileW; col++) {
      const x = col * tileW + offset;
      const y = row * tileH;
      const seedVal = seeded(row * 31 + col * 17);
      const r = Math.floor(84 + seedVal * 32);
      const g = Math.floor(88 + seedVal * 32);
      const b = Math.floor(94 + seedVal * 30);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
      // Subtle top stone bevel gleam
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(x + 2, y + 2, tileW - 4, 3);
    }
  }

  for (let i = 0; i < 1800; i++) {
    const gx = seeded(i * 3 + 1) * S;
    const gy = seeded(i * 3 + 2) * S;
    ctx.fillStyle = seeded(i * 7) > 0.5 ? "rgba(15,23,42,0.1)" : "rgba(241,245,249,0.08)";
    ctx.beginPath();
    ctx.arc(gx, gy, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.repeat.set(6, 6);
  tex.anisotropy = 16;
  return tex;
}

/**
 * Architectural trowel-finished smooth concrete/limestone stucco wall & curb texture (512x512).
 */
export function createConcreteStuccoTexture(baseHex = "#e5e5e0", repeat = 2) {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 65; i++) {
    const x = seeded(i * 5 + 1) * S;
    const y = seeded(i * 5 + 2) * S;
    const rad = 18 + seeded(i * 5 + 3) * 46;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, seeded(i * 9) > 0.5 ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.05)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 1200; i++) {
    const x = seeded(i * 7 + 1) * S;
    const y = seeded(i * 7 + 2) * S;
    ctx.fillStyle = seeded(i * 11) > 0.5 ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.04)";
    ctx.beginPath();
    ctx.arc(x, y, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = "rgba(30,41,59,0.1)";
  ctx.lineWidth = 1.5;
  for (let y = 128; y < S; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(S, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 8;
  tex.repeat.set(repeat, repeat);
  return tex;
}

/**
 * Warm cedar/teak wood planking texture for architectural soffits, decks, and accents.
 */
export function createArchitecturalWoodTexture(repeatX = 2, repeatY = 2) {
  const S = 256;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#854d27";
  ctx.fillRect(0, 0, S, S);

  const plankH = 32;
  for (let p = 0; p < S / plankH; p++) {
    const y = p * plankH;
    const shade = Math.floor(seeded(p * 19 + 3) * 28);
    ctx.fillStyle = `rgb(${120 + shade},${68 + Math.floor(shade * 0.65)},${35 + Math.floor(shade * 0.35)})`;
    ctx.fillRect(0, y + 1, S, plankH - 2);
    for (let g = 0; g < 18; g++) {
      ctx.fillStyle = g % 2 === 0 ? "rgba(62,31,12,0.18)" : "rgba(217,145,84,0.14)";
      ctx.fillRect(0, y + 3 + seeded(p * 41 + g) * (plankH - 6), S, 1.5);
    }
    ctx.fillStyle = "rgba(28,16,8,0.55)";
    ctx.fillRect(0, y, S, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * Kiln-fired red terracotta brickwork texture for University Campus & gates.
 */
export function createBrickFacadeTexture(repeatX = 4, repeatY = 3) {
  const S = 256;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#cfc6bc"; // Lime mortar
  ctx.fillRect(0, 0, S, S);

  const bH = 16;
  const bW = 32;
  for (let row = 0; row < S / bH; row++) {
    const shift = row % 2 === 1 ? bW / 2 : 0;
    for (let col = -1; col <= S / bW; col++) {
      const bx = col * bW + shift;
      const by = row * bH;
      const tone = seeded(row * 23 + col * 11);
      const r = Math.floor(136 + tone * 42);
      const g = Math.floor(54 + tone * 22);
      const b = Math.floor(38 + tone * 16);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(bx + 1.5, by + 1.5, bW - 3, bH - 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * Sectional insulated smart garage door texture with brushed aluminum slats & frosted transom glass.
 */
export function createGarageDoorSlatTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#2b3544";
  ctx.fillRect(0, 0, 512, 256);

  for (let row = 0; row < 5; row++) {
    const y = row * 51;
    const grad = ctx.createLinearGradient(0, y, 0, y + 48);
    grad.addColorStop(0, "#475569");
    grad.addColorStop(0.5, "#334155");
    grad.addColorStop(1, "#1e293b");
    ctx.fillStyle = grad;
    ctx.fillRect(6, y + 3, 500, 44);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(6, y + 4, 500, 3);
  }

  // Top frosted frosted-glass transom window bays
  for (let w = 0; w < 4; w++) {
    const wx = 26 + w * 122;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(wx - 3, 12, 102, 28);
    const gl = ctx.createLinearGradient(wx, 14, wx + 96, 38);
    gl.addColorStop(0, "#bae6fd");
    gl.addColorStop(1, "#7dd3fc");
    ctx.fillStyle = gl;
    ctx.fillRect(wx, 14, 96, 24);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Stratified quarry rock texture with mossy patina for open-world boulders.
 */
export function createRockSurfaceTexture() {
  const S = 256;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#646c75";
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 900; i++) {
    const x = seeded(i * 4 + 1) * S;
    const y = seeded(i * 4 + 2) * S;
    const w = 6 + seeded(i * 4 + 3) * 18;
    const h = 4 + seeded(i * 4 + 4) * 12;
    const shade = seeded(i * 7 + 5);
    ctx.fillStyle =
      shade > 0.72
        ? "rgba(86, 104, 68, 0.32)"
        : shade > 0.38
          ? "rgba(148, 156, 166, 0.3)"
          : "rgba(44, 49, 58, 0.35)";
    ctx.fillRect(x, y, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Alpha-cutout scalloped pine spruce bough texture so pine silhouettes look feathery & organic.
 */
export function createPineSprigAlphaTexture() {
  const S = 256;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");

  const cx = S / 2;
  const cy = S / 2;
  const branches = 14;
  for (let b = 0; b < branches; b++) {
    const ang = (b / branches) * Math.PI * 2 + (seeded(b * 7) - 0.5) * 0.2;
    const len = 84 + seeded(b * 11 + 3) * 34;
    for (let n = 0; n < 38; n++) {
      const t = n / 38;
      const dist = t * len;
      const bx = cx + Math.cos(ang) * dist;
      const by = cy + Math.sin(ang) * dist;
      const spread = (1 - t * 0.65) * 20;
      for (let side = -1; side <= 1; side += 2) {
        const nAng = ang + side * (0.62 + seeded(n * 5 + b) * 0.3);
        ctx.strokeStyle =
          t > 0.65
            ? "rgba(52, 132, 74, 0.92)"
            : t > 0.3
              ? "rgba(28, 86, 48, 0.95)"
              : "rgba(16, 52, 30, 0.98)";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(nAng) * spread, by + Math.sin(nAng) * spread);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crisp sculpted showroom/destination signpost banner texture with dynamic auto-fit width.
 */
export function createBannerSignTexture(badge, title, accent = "#38bdf8") {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#040917";
  ctx.fillRect(0, 0, 640, 192);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  ctx.strokeRect(7, 7, 626, 178);

  const grad = ctx.createLinearGradient(0, 0, 640, 0);
  grad.addColorStop(0, "rgba(56, 189, 248, 0.22)");
  grad.addColorStop(1, "rgba(15, 23, 42, 0.06)");
  ctx.fillStyle = grad;
  ctx.fillRect(11, 11, 618, 170);

  ctx.fillStyle = accent;
  ctx.font = "800 24px monospace";
  ctx.textAlign = "center";
  ctx.fillText(String(badge || "").slice(0, 36), 320, 62);

  ctx.fillStyle = "#ffffff";
  const text = String(title || "");
  let fontPx = 38;
  ctx.font = `800 ${fontPx}px sans-serif`;
  while (ctx.measureText(text).width > 580 && fontPx > 22) {
    fontPx -= 2;
    ctx.font = `800 ${fontPx}px sans-serif`;
  }
  ctx.fillText(text, 320, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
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
 * High-resolution 1024x640 illuminated architectural 3D monument info card texture
 * so EVERY portfolio section, internship, skill category, project, and contact fact
 * is physically legible directly on 3D billboards in the open world while driving.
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

  // Ultra-high-contrast obsidian sapphire panel so text pops cleanly in daylight & evening
  const bgGrad = ctx.createLinearGradient(0, 0, 1024, 640);
  bgGrad.addColorStop(0, "#020617");
  bgGrad.addColorStop(0.55, "#07142e");
  bgGrad.addColorStop(1, "#020617");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 640);

  const glow = ctx.createRadialGradient(840, 110, 10, 840, 110, 380);
  glow.addColorStop(0, `${accent}42`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 640);

  // Outer metallic/neon bevel frame
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 1008, 624);
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, 980, 596);

  // Badge pill
  ctx.fillStyle = `${accent}36`;
  ctx.fillRect(46, 42, 520, 44);
  ctx.fillStyle = accent;
  ctx.font = "800 23px monospace";
  ctx.textAlign = "left";
  ctx.fillText(badge.toUpperCase(), 62, 71);

  if (highlightRight) {
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(720, 42, 258, 44);
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "right";
    ctx.fillText(highlightRight, 962, 71);
    ctx.textAlign = "left";
  }

  // Title & Subtitle
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 44px sans-serif";
  const titleLines = wrapLines(ctx, title, 920).slice(0, 2);
  let y = 136;
  titleLines.forEach((tl) => {
    ctx.fillText(tl, 46, y);
    y += 48;
  });

  if (subtitle) {
    ctx.fillStyle = accent;
    ctx.font = "700 26px sans-serif";
    const subLines = wrapLines(ctx, subtitle, 920).slice(0, 2);
    subLines.forEach((sl) => {
      ctx.fillText(sl, 46, y + 4);
      y += 34;
    });
  }

  // Divider bar
  y += 10;
  ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
  ctx.fillRect(46, y, 932, 2);
  y += 34;

  // Content bullets / paragraphs
  ctx.font = "600 25px sans-serif";
  lines.slice(0, 7).forEach((entry) => {
    if (y > 536) return;
    const wrapped = wrapLines(ctx, entry, 900).slice(0, 2);
    ctx.fillStyle = accent;
    ctx.fillRect(48, y - 16, 11, 11);
    ctx.fillStyle = "#ffffff";
    wrapped.forEach((wl) => {
      ctx.fillText(wl, 72, y);
      y += 33;
    });
    y += 6;
  });

  // Bottom technology / tag pills
  if (tags.length > 0) {
    let tx = 46;
    const ty = 558;
    ctx.font = "700 20px monospace";
    tags.slice(0, 6).forEach((tag) => {
      const w = Math.min(230, ctx.measureText(tag).width + 30);
      if (tx + w > 978) return;
      ctx.fillStyle = `${accent}30`;
      ctx.fillRect(tx, ty, w, 38);
      ctx.strokeStyle = `${accent}aa`;
      ctx.lineWidth = 2;
      ctx.strokeRect(tx, ty, w, 38);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(tag.slice(0, 20), tx + 15, ty + 25);
      tx += w + 12;
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Compact illuminated floating label badge placed cleanly above each Skill hologram orb.
 */
export function createSkillPlateTexture(name, group, accent = "#22d3ee") {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgba(2, 6, 23, 0.96)";
  ctx.fillRect(0, 0, 384, 128);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 374, 118);

  ctx.fillStyle = accent;
  ctx.font = "800 22px monospace";
  ctx.textAlign = "center";
  ctx.fillText(String(group || "").toUpperCase().slice(0, 20), 192, 44);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 38px sans-serif";
  ctx.fillText(String(name || "").slice(0, 16), 192, 96);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
