import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SCENE_ART } from "../../constants/portfolioData";
import { DayWorldLife3D } from "./DayWorldLife3D";
import { createBarkPbrMaps, createGrassPbrMaps } from "./driving/drivingTextures";
import {
  createFireflyTexture,
  createFoliageCanopyTexture,
  createMoonPbrMaps,
  createPineBoughTexture,
  createPromenadePbrMaps,
  createRealisticEarthTexture,
  createRealisticRingTexture,
  createRealisticSaturnTexture,
  sampleDayTerrainY,
} from "./realisticAssets";

const seeded = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const smoothstep = (edge0, edge1, x) => {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

function lerpThreeStage(targetCol, colA, colMid, colB, t) {
  if (t <= 0.5) {
    return targetCol.copy(colA).lerp(colMid, t * 2);
  }
  return targetCol.copy(colMid).lerp(colB, (t - 0.5) * 2);
}

function collectFadeItems(group) {
  const items = [];
  if (!group) return items;
  group.traverse((obj) => {
    if (obj.isMesh && obj.material && !obj.userData?.isCustomShader) {
      const mat = obj.material;
      const baseOpacity =
        typeof obj.userData?.baseOpacity === "number" ? obj.userData.baseOpacity : 1;
      const isOpaqueSolid = Boolean(obj.userData?.isOpaqueSolid);
      items.push({ mat, baseOpacity, isOpaqueSolid });
    }
  });
  return items;
}

function applyCachedFade(items, group, alpha, prevAlphaRef) {
  if (!group) return;
  if (Math.abs(prevAlphaRef.current - alpha) < 0.0004) return;
  prevAlphaRef.current = alpha;

  const isVisible = alpha > 0.004;
  group.visible = isVisible;
  if (!isVisible) return;

  const isSettled = alpha >= 0.99;
  for (let i = 0; i < items.length; i++) {
    const { mat, baseOpacity, isOpaqueSolid } = items[i];
    if (isOpaqueSolid) {
      mat.transparent = !isSettled;
      mat.depthWrite = isSettled;
      mat.opacity = isSettled ? baseOpacity : baseOpacity * alpha;
    } else {
      mat.opacity = baseOpacity * alpha;
    }
  }
}

function createSunCoronaTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0.0, "rgba(255, 252, 230, 0.95)");
  grad.addColorStop(0.24, "rgba(253, 224, 130, 0.52)");
  grad.addColorStop(0.55, "rgba(251, 146, 60, 0.16)");
  grad.addColorStop(1.0, "rgba(251, 146, 60, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCylinderVerticalFadeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "rgba(0,0,0,0)");
  grad.addColorStop(0.18, "rgba(255,255,255,0.85)");
  grad.addColorStop(0.55, "rgba(255,255,255,1)");
  grad.addColorStop(0.88, "rgba(255,255,255,0.7)");
  grad.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);
  return new THREE.CanvasTexture(canvas);
}

function buildScallopedPineGeo(radius, height, segs = 20) {
  const geo = new THREE.ConeGeometry(radius, height, segs, 4, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    const hNorm = (y + height * 0.5) / height;
    const lobe = 1 + (1 - hNorm) * (0.2 * Math.sin(ang * 7 + 0.4) + 0.12 * Math.cos(ang * 11 - 0.5));
    const droop = (1 - hNorm) * -0.18 * Math.abs(Math.sin(ang * 7 + 0.4));
    if (r > 0.01) pos.setXYZ(i, x * lobe, y + droop, z * lobe);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildAsteroidGeo() {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const crag =
      1 +
      0.24 * Math.sin(x * 3.1 + 0.4) * Math.cos(z * 2.8 - 0.6) +
      0.14 * Math.cos(y * 3.9 + x * 1.9);
    pos.setXYZ(i, x * crag, y * crag * 0.88, z * crag);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildNightBollards() {
  const items = [];
  for (let z = -6; z >= -204; z -= 14) {
    if (Math.abs(z + 136) < 6) continue;
    items.push({ x: -3.55, z });
    items.push({ x: 3.55, z });
  }
  return items;
}

export function DualWorldEnvironment({ isDayMode, themeBlendRef, scrollProgressRef }) {
  const linearBlendRef = useRef(isDayMode ? 1 : 0);

  const bgColorRef = useRef(null);
  const fogRef = useRef(null);
  const skyShaderRef = useRef(null);
  const starShaderRef = useRef(null);
  const fresnelShaderRef = useRef(null);
  const waterShaderRef = useRef(null);
  const fireflyMatRef = useRef(null);
  const fireflyRef = useRef(null);
  const meteorsRef = useRef([]);

  const skyUniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color("#020512") },
      uMidColor: { value: new THREE.Color("#050c22") },
      uHorizonColor: { value: new THREE.Color("#091530") },
      uSunDir: { value: new THREE.Vector3(0.14, 0.16, -0.97).normalize() },
      uTwilightGlow: { value: 0 },
      uDayFactor: { value: 0 },
      uTime: { value: 0 },
    }),
    []
  );
  const starUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAlpha: { value: 1 },
      uPixelRatio: { value: 1.5 },
    }),
    []
  );
  const fresnelUniforms = useMemo(() => ({ uAlpha: { value: 1 } }), []);
  const waterUniforms = useMemo(
    () => ({ uTime: { value: 0 }, uAlpha: { value: 0 } }),
    []
  );

  const nightGroupRef = useRef(null);
  const dayGroupRef = useRef(null);
  const nightFadeItemsRef = useRef([]);
  const dayFadeItemsRef = useRef([]);
  const prevNightAlphaRef = useRef(-1);
  const prevDayAlphaRef = useRef(-1);

  const hemiRef = useRef(null);
  const sunLightRef = useRef(null);
  const rimLightRef = useRef(null);
  const sunOrbRef = useRef(null);
  const sunOrbMatRef = useRef(null);
  const sunCoronaMatRef = useRef(null);
  const dayVistaMeshRef = useRef(null);
  const dayVistaMatRef = useRef(null);
  const dayGrassMeshRef = useRef(null);
  const dayGrassMatRef = useRef(null);
  const waterMeshRef = useRef(null);
  const pathDayMeshRef = useRef(null);

  const heroBaseMatRef = useRef(null);
  const heroTopMatRef = useRef(null);
  const heroRingOuterMatRef = useRef(null);
  const heroRingInnerMatRef = useRef(null);
  const finaleBaseMatRef = useRef(null);
  const finaleTopMatRef = useRef(null);
  const finaleRingOuterMatRef = useRef(null);
  const finaleRingInnerMatRef = useRef(null);
  const lastSurfaceBlendRef = useRef(-1);

  const planet1Ref = useRef(null);
  const planet2Ref = useRef(null);
  const moonRef = useRef(null);
  const shipRef = useRef(null);
  const asteroidsRef = useRef(null);
  const birdsRef = useRef(null);
  const butterfliesRef = useRef(null);
  const pathDayMatRef = useRef(null);
  const curbLeftMatRef = useRef(null);
  const curbRightMatRef = useRef(null);

  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const nightGalaxyTex = loader.load(SCENE_ART.nightSpiralGalaxy);
    nightGalaxyTex.colorSpace = THREE.SRGBColorSpace;
    nightGalaxyTex.wrapS = THREE.MirroredRepeatWrapping;
    nightGalaxyTex.repeat.set(2, 1);

    const dayVistaTex = loader.load(SCENE_ART.daySunriseMountains);
    dayVistaTex.colorSpace = THREE.SRGBColorSpace;
    dayVistaTex.wrapS = THREE.MirroredRepeatWrapping;
    dayVistaTex.repeat.set(2, 1);

    const verticalFade = createCylinderVerticalFadeTexture();
    const bark = createBarkPbrMaps();
    const grass = createGrassPbrMaps(36);
    const pineTex = createPineBoughTexture();
    const leafDarkTex = createFoliageCanopyTexture("#103c20", "#1b6333", "#4ba346");
    const leafMidTex = createFoliageCanopyTexture("#154a28", "#237a40", "#65bf54");
    const leafWarmTex = createFoliageCanopyTexture("#274d1b", "#457d2b", "#92bf47");
    const earthTex = createRealisticEarthTexture();
    const saturnTex = createRealisticSaturnTexture();
    const ringTex = createRealisticRingTexture();
    const moon = createMoonPbrMaps();
    const pathNight = createPromenadePbrMaps(false);
    const pathDay = createPromenadePbrMaps(true);
    const sunCoronaTex = createSunCoronaTexture();
    const fireflyTex = createFireflyTexture();

    return {
      nightGalaxyTex,
      dayVistaTex,
      verticalFade,
      bark,
      grass,
      pineTex,
      leafDarkTex,
      leafMidTex,
      leafWarmTex,
      earthTex,
      saturnTex,
      ringTex,
      moon,
      pathNight,
      pathDay,
      sunCoronaTex,
      fireflyTex,
    };
  }, []);

  const geos = useMemo(() => {
    const pine0 = buildScallopedPineGeo(1.56, 1.95, 20);
    const pine1 = buildScallopedPineGeo(1.28, 1.7, 18);
    const pine2 = buildScallopedPineGeo(0.98, 1.45, 16);
    const pine3 = buildScallopedPineGeo(0.66, 1.18, 14);
    const asteroid = buildAsteroidGeo();

    const saturnRing = new THREE.RingGeometry(5.6, 9.4, 96);
    const pos = saturnRing.attributes.position;
    const uv = saturnRing.attributes.uv;
    const v3 = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i);
      const u = (v3.length() - 5.6) / (9.4 - 5.6);
      uv.setXY(i, u, 0.5);
    }

    const dayGrass = new THREE.PlaneGeometry(260, 310, 96, 96);
    dayGrass.rotateX(-Math.PI / 2);
    const gPos = dayGrass.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      const vx = gPos.getX(i);
      const vz = gPos.getZ(i);
      gPos.setY(i, sampleDayTerrainY(vx, vz - 110));
    }
    dayGrass.computeVertexNormals();

    return { pine0, pine1, pine2, pine3, asteroid, saturnRing, dayGrass };
  }, []);

  const starGeo = useMemo(() => {
    const count = 4600;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);

    const palette = [
      new THREE.Color("#cbe4ff"),
      new THREE.Color("#e8f2ff"),
      new THREE.Color("#ffffff"),
      new THREE.Color("#ffffff"),
      new THREE.Color("#fff4dc"),
      new THREE.Color("#ffe5b8"),
      new THREE.Color("#ffd09b"),
    ];

    for (let i = 0; i < count; i++) {
      const isMilkyWay = i >= 3000;
      let sx;
      let sy;
      let sz;

      if (isMilkyWay) {
        const tBand = seeded(i * 5 + 1) * Math.PI * 2;
        const spread = (seeded(i * 5 + 2) + seeded(i * 5 + 3) - 1) * 0.24;
        const rad = 185 + seeded(i * 5 + 4) * 75;
        const rawX = Math.cos(tBand) * rad;
        const rawY = Math.sin(tBand) * rad;
        const rawZ = spread * rad;
        const tilt = 0.66;
        sx = rawX * Math.cos(tilt) - rawZ * Math.sin(tilt);
        sy = Math.abs(rawY) * 0.88 - 8;
        sz = -95 + (rawX * Math.sin(tilt) + rawZ * Math.cos(tilt)) * 1.15;
      } else {
        const theta = seeded(i * 4 + 11) * Math.PI * 2;
        const cosPhi = -0.12 + seeded(i * 4 + 12) * 1.12;
        const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
        const rad = 165 + seeded(i * 4 + 13) * 110;
        sx = Math.cos(theta) * sinPhi * rad;
        sy = cosPhi * rad * 0.84;
        sz = -95 + Math.sin(theta) * sinPhi * rad * 1.25;
      }

      pos[i * 3] = sx;
      pos[i * 3 + 1] = sy;
      pos[i * 3 + 2] = sz;

      const c = palette[Math.floor(seeded(i * 7 + 3) * palette.length)];
      const dim = isMilkyWay ? 0.64 + seeded(i * 9) * 0.36 : 0.72 + seeded(i * 9) * 0.28;
      col[i * 3] = c.r * dim;
      col[i * 3 + 1] = c.g * dim;
      col[i * 3 + 2] = c.b * dim;

      const magRoll = seeded(i * 11 + 5);
      sizes[i] = isMilkyWay
        ? 1.1 + Math.pow(magRoll, 2.8) * 3.0
        : 1.4 + Math.pow(magRoll, 3.4) * 5.8;
      phases[i] = seeded(i * 13 + 7) * Math.PI * 2;
      speeds[i] = 1.1 + seeded(i * 17 + 9) * 2.4;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
    return geo;
  }, []);

  // Bioluminescent Night-Mode Fireflies / Stardust Motes along the promenade
  const fireflyGeo = useMemo(() => {
    const count = 160;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      pos[i * 3] = side * (3.2 + seeded(i * 5 + 1) * 14);
      pos[i * 3 + 1] = 0.55 + seeded(i * 5 + 2) * 5.5;
      pos[i * 3 + 2] = 6 - seeded(i * 5 + 3) * 224;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      textures.nightGalaxyTex.dispose();
      textures.dayVistaTex.dispose();
      textures.verticalFade.dispose();
      textures.bark.map.dispose();
      textures.bark.bumpMap.dispose();
      textures.grass.map.dispose();
      textures.grass.bumpMap.dispose();
      textures.pineTex.dispose();
      textures.leafDarkTex.dispose();
      textures.leafMidTex.dispose();
      textures.leafWarmTex.dispose();
      textures.earthTex.dispose();
      textures.saturnTex.dispose();
      textures.ringTex.dispose();
      textures.moon.map.dispose();
      textures.moon.bumpMap.dispose();
      textures.pathNight.map.dispose();
      textures.pathNight.bumpMap.dispose();
      textures.pathDay.map.dispose();
      textures.pathDay.bumpMap.dispose();
      textures.sunCoronaTex.dispose();
      textures.fireflyTex.dispose();
      Object.values(geos).forEach((g) => g.dispose());
      starGeo.dispose();
      fireflyGeo.dispose();
    };
  }, [textures, geos, starGeo, fireflyGeo]);

  const nightBollards = useMemo(() => buildNightBollards(), []);

  const trees = useMemo(() => {
    const speciesOrder = ["oak", "pine", "oak", "blossom", "pine"];
    return Array.from({ length: 56 }).map((_, i) => {
      const z = 10 - i * 4.5;
      const side = i % 2 === 0 ? -1 : 1;
      const clearHero = z > -20;
      const clearAbout = side < 0 && Math.abs(z + 26) < 9;
      const clearEdu = side > 0 && Math.abs(z + 52) < 9;
      const clearExp = side < 0 && Math.abs(z + 78) < 9;
      const clearSkills = side > 0 && Math.abs(z + 104) < 9;
      const clearProjects = Math.abs(z + 136) < 13;
      const clearCerts = side > 0 && Math.abs(z + 160) < 9;
      const clearContact = side < 0 && Math.abs(z + 186) < 9;
      const clearThankYou = Math.abs(z + 212) < 12;
      const baseDist =
        clearHero ||
        clearAbout ||
        clearEdu ||
        clearExp ||
        clearSkills ||
        clearProjects ||
        clearCerts ||
        clearContact ||
        clearThankYou
          ? 13.5
          : 9.2;
      const x = side * (baseDist + seeded(i * 3 + 5) * 18);
      const lakeAvoidDist = Math.hypot(x + 15, z + 52);
      const safeX = lakeAvoidDist < 12.2 ? -30 : x;
      return {
        x: safeX,
        y: sampleDayTerrainY(safeX, z),
        z,
        scale: 0.92 + seeded(i * 3 + 6) * 0.65,
        rot: seeded(i * 3 + 7) * Math.PI * 2,
        species: speciesOrder[i % speciesOrder.length],
        lean: (seeded(i * 5 + 19) - 0.5) * 0.08,
      };
    });
  }, []);

  const asteroids = useMemo(() => {
    return Array.from({ length: 26 }).map((_, i) => ({
      x: (i % 2 === 0 ? -1 : 1) * (10 + seeded(i * 7 + 21) * 24),
      y: 2 + seeded(i * 7 + 22) * 14,
      z: -10 - i * 8,
      scale: 0.35 + seeded(i * 7 + 23) * 0.6,
    }));
  }, []);

  const natureSpots = useMemo(() => {
    return Array.from({ length: 26 }).map((_, i) => ({
      x: (i % 2 === 0 ? -1 : 1) * (4.8 + seeded(i * 5 + 11) * 14),
      y: 1.4 + seeded(i * 5 + 12) * 3.5,
      z: 6 - i * 8,
      color: ["#f472b6", "#facc15", "#38bdf8", "#fb923c"][i % 4],
    }));
  }, []);

  const lakeBoulders = useMemo(
    () =>
      Array.from({ length: 12 }).map((_, i) => {
        const ang = (i / 12) * Math.PI * 2 + seeded(i * 3) * 0.25;
        const rad = 10.2 + seeded(i * 5 + 1) * 1.4;
        const x = -15 + Math.cos(ang) * rad;
        const z = -52 + Math.sin(ang) * rad;
        return {
          x,
          y: sampleDayTerrainY(x, z),
          z,
          s: 0.45 + seeded(i * 7) * 0.55,
          r: seeded(i * 11) * Math.PI,
        };
      }),
    []
  );

  const palette = useMemo(
    () => ({
      nightTop: new THREE.Color("#020612"),
      duskTop: new THREE.Color("#17204d"),
      dayTop: new THREE.Color("#1c6bc4"),

      nightMid: new THREE.Color("#061028"),
      duskMid: new THREE.Color("#5b346b"),
      dayMid: new THREE.Color("#5ca8ec"),

      nightHoriz: new THREE.Color("#0c1a38"),
      dawnHoriz: new THREE.Color("#f08a42"),
      dayHoriz: new THREE.Color("#c9e7fa"),

      nightFog: new THREE.Color("#050a1c"),
      dawnFog: new THREE.Color("#df925c"),
      dayFog: new THREE.Color("#b4daf2"),

      hemiNight: new THREE.Color("#93c5fd"),
      hemiDawn: new THREE.Color("#fed7aa"),
      hemiDay: new THREE.Color("#e0f2fe"),
      groundNight: new THREE.Color("#0b1224"),
      groundDawn: new THREE.Color("#3b2824"),
      groundDay: new THREE.Color("#415e2a"),

      sunNight: new THREE.Color("#cbd5e1"),
      sunDawn: new THREE.Color("#fb923c"),
      sunDay: new THREE.Color("#fff9ea"),

      curbNight: new THREE.Color("#1a2436"),
      curbDay: new THREE.Color("#a39e93"),
      sunOrbDawn: new THREE.Color("#fb923c"),
      sunOrbDay: new THREE.Color("#fef9c3"),

      vistaNight: new THREE.Color("#1e293b"),
      vistaDawn: new THREE.Color("#fdba74"),
      vistaDay: new THREE.Color("#ffffff"),

      grassNight: new THREE.Color("#182536"),
      grassDawn: new THREE.Color("#e4be8d"),
      grassDay: new THREE.Color("#7b9c5c"),

      daisBaseNight: new THREE.Color("#091128"),
      daisBaseDay: new THREE.Color("#eae8e2"),
      daisTopNight: new THREE.Color("#111b2f"),
      daisTopDay: new THREE.Color("#d9d6cf"),
      ringCyanNight: new THREE.Color("#38bdf8"),
      ringCyanDay: new THREE.Color("#0284c7"),
      ringPurpleNight: new THREE.Color("#a855f7"),
      ringGoldDay: new THREE.Color("#d97706"),
      ringGoldNight: new THREE.Color("#facc15"),
    }),
    []
  );

  useEffect(() => {
    nightFadeItemsRef.current = collectFadeItems(nightGroupRef.current);
    dayFadeItemsRef.current = collectFadeItems(dayGroupRef.current);
    prevNightAlphaRef.current = -1;
    prevDayAlphaRef.current = -1;
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const target = isDayMode ? 1 : 0;

    const step = dt / 3.2;
    if (Math.abs(target - linearBlendRef.current) <= step) {
      linearBlendRef.current = target;
    } else {
      linearBlendRef.current += Math.sign(target - linearBlendRef.current) * step;
    }
    const u = linearBlendRef.current;
    const b = u * u * u * (u * (u * 6 - 15) + 10);

    if (themeBlendRef) {
      themeBlendRef.current = b;
    }

    const nightAlpha = 1 - smoothstep(0.02, 0.74, b);
    const dayAlpha = smoothstep(0.24, 0.96, b);
    const terrainAlpha = smoothstep(0.14, 0.84, b);
    const sunArc = smoothstep(0.14, 0.94, b);
    const twilightGlow = Math.sin(b * Math.PI);

    const sunX = THREE.MathUtils.lerp(36, 22, sunArc);
    const sunY = THREE.MathUtils.lerp(-18, 34, sunArc);
    const sunZ = -185;

    if (skyShaderRef.current) {
      lerpThreeStage(
        skyShaderRef.current.uniforms.uTopColor.value,
        palette.nightTop,
        palette.duskTop,
        palette.dayTop,
        b
      );
      lerpThreeStage(
        skyShaderRef.current.uniforms.uMidColor.value,
        palette.nightMid,
        palette.duskMid,
        palette.dayMid,
        b
      );
      lerpThreeStage(
        skyShaderRef.current.uniforms.uHorizonColor.value,
        palette.nightHoriz,
        palette.dawnHoriz,
        palette.dayHoriz,
        b
      );
      skyShaderRef.current.uniforms.uSunDir.value
        .set(sunX, sunY, sunZ + 90)
        .normalize();
      skyShaderRef.current.uniforms.uTwilightGlow.value = twilightGlow;
      skyShaderRef.current.uniforms.uDayFactor.value = b;
      skyShaderRef.current.uniforms.uTime.value = t;
    }
    if (fresnelShaderRef.current) {
      fresnelShaderRef.current.uniforms.uAlpha.value = nightAlpha;
    }
    if (waterShaderRef.current) {
      waterShaderRef.current.uniforms.uTime.value = t;
      waterShaderRef.current.uniforms.uAlpha.value = terrainAlpha;
    }
    if (waterMeshRef.current) {
      waterMeshRef.current.visible = terrainAlpha > 0.004;
    }

    if (bgColorRef.current) {
      lerpThreeStage(bgColorRef.current, palette.nightTop, palette.duskTop, palette.dayTop, b);
    }
    if (fogRef.current) {
      lerpThreeStage(fogRef.current.color, palette.nightFog, palette.dawnFog, palette.dayFog, b);
      fogRef.current.density =
        THREE.MathUtils.lerp(0.0012, 0.0006, b) + twilightGlow * 0.0005;
    }

    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(0.95, 1.48, b) + twilightGlow * 0.14;
      lerpThreeStage(hemiRef.current.color, palette.hemiNight, palette.hemiDawn, palette.hemiDay, b);
      lerpThreeStage(
        hemiRef.current.groundColor,
        palette.groundNight,
        palette.groundDawn,
        palette.groundDay,
        b
      );
    }
    if (sunLightRef.current) {
      sunLightRef.current.intensity = THREE.MathUtils.lerp(1.2, 2.32, b);
      sunLightRef.current.position.set(
        THREE.MathUtils.lerp(28, 18, sunArc),
        THREE.MathUtils.lerp(4.5, 29, sunArc),
        THREE.MathUtils.lerp(-22, 20, b)
      );
      lerpThreeStage(
        sunLightRef.current.color,
        palette.sunNight,
        palette.sunDawn,
        palette.sunDay,
        b
      );
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity = THREE.MathUtils.lerp(2.0, 0.28, b);
    }

    applyCachedFade(nightFadeItemsRef.current, nightGroupRef.current, nightAlpha, prevNightAlphaRef);
    applyCachedFade(dayFadeItemsRef.current, dayGroupRef.current, dayAlpha, prevDayAlphaRef);
    if (starShaderRef.current) {
      starShaderRef.current.uniforms.uTime.value = t;
      starShaderRef.current.uniforms.uAlpha.value = nightAlpha;
      starShaderRef.current.uniforms.uPixelRatio.value = Math.min(state.gl.getPixelRatio(), 2);
    }

    // Night fireflies drifting softly
    if (fireflyRef.current && fireflyMatRef.current) {
      fireflyRef.current.visible = nightAlpha > 0.04;
      fireflyMatRef.current.opacity = nightAlpha * (0.58 + Math.sin(t * 2.2) * 0.14);
      fireflyRef.current.position.y = Math.sin(t * 0.7) * 0.28;
    }

    // Shooting stars streaking gracefully across Night sky
    meteorsRef.current.forEach((m, idx) => {
      if (!m) return;
      const period = 7.5 + idx * 3.4;
      const phase = ((t + idx * 2.9) % period) / period;
      const active = nightAlpha > 0.1 && phase < 0.14;
      m.visible = active;
      if (active) {
        const uM = phase / 0.14;
        const startX = -38 + idx * 36;
        const startY = 34 + idx * 8;
        const startZ = -135 - idx * 25;
        m.position.set(startX + uM * 56, startY - uM * 26, startZ);
        m.rotation.z = -0.42;
      }
    });

    if (sunOrbRef.current && sunOrbMatRef.current) {
      sunOrbRef.current.visible = sunArc > 0.02;
      sunOrbRef.current.position.set(sunX, sunY, sunZ);
      sunOrbMatRef.current.color.lerpColors(palette.sunOrbDawn, palette.sunOrbDay, sunArc);
      sunOrbMatRef.current.opacity = smoothstep(0.06, 0.36, sunArc);
    }
    if (sunCoronaMatRef.current) {
      sunCoronaMatRef.current.opacity =
        smoothstep(0.05, 0.4, sunArc) * (0.62 + twilightGlow * 0.34);
    }
    const vistaAlpha = smoothstep(0.08, 0.88, b);
    if (dayVistaMeshRef.current) dayVistaMeshRef.current.visible = vistaAlpha > 0.004;
    if (dayVistaMatRef.current) {
      dayVistaMatRef.current.opacity = vistaAlpha;
      lerpThreeStage(
        dayVistaMatRef.current.color,
        palette.vistaNight,
        palette.vistaDawn,
        palette.vistaDay,
        b
      );
    }
    if (dayGrassMeshRef.current) dayGrassMeshRef.current.visible = terrainAlpha > 0.004;
    if (dayGrassMatRef.current) {
      const grassSettled = terrainAlpha >= 0.99;
      dayGrassMatRef.current.transparent = !grassSettled;
      dayGrassMatRef.current.depthWrite = grassSettled;
      dayGrassMatRef.current.opacity = grassSettled ? 1 : terrainAlpha;
      lerpThreeStage(
        dayGrassMatRef.current.color,
        palette.grassNight,
        palette.grassDawn,
        palette.grassDay,
        b
      );
    }

    if (Math.abs(lastSurfaceBlendRef.current - b) > 0.0004) {
      lastSurfaceBlendRef.current = b;
      if (pathDayMeshRef.current) pathDayMeshRef.current.visible = b > 0.004;
      if (pathDayMatRef.current) {
        const pathSettled = b >= 0.99;
        pathDayMatRef.current.transparent = !pathSettled;
        pathDayMatRef.current.depthWrite = pathSettled;
        pathDayMatRef.current.opacity = pathSettled ? 1 : b;
      }
      [curbLeftMatRef.current, curbRightMatRef.current].forEach((cm) => {
        if (!cm) return;
        cm.color.lerpColors(palette.curbNight, palette.curbDay, b);
        cm.emissiveIntensity = (1 - b) * 0.25;
      });
      if (heroBaseMatRef.current) {
        heroBaseMatRef.current.color.lerpColors(palette.daisTopNight, palette.daisBaseDay, b);
        heroBaseMatRef.current.metalness = THREE.MathUtils.lerp(0.82, 0.14, b);
        heroBaseMatRef.current.roughness = THREE.MathUtils.lerp(0.28, 0.65, b);
      }
      if (heroTopMatRef.current) {
        heroTopMatRef.current.color.lerpColors(palette.daisTopNight, palette.daisTopDay, b);
        heroTopMatRef.current.metalness = THREE.MathUtils.lerp(0.75, 0.18, b);
      }
      if (heroRingOuterMatRef.current) {
        heroRingOuterMatRef.current.color.lerpColors(palette.ringCyanNight, palette.ringGoldDay, b);
      }
      if (heroRingInnerMatRef.current) {
        heroRingInnerMatRef.current.color.lerpColors(palette.ringPurpleNight, palette.ringCyanDay, b);
      }
      if (finaleBaseMatRef.current) {
        finaleBaseMatRef.current.color.lerpColors(palette.daisBaseNight, palette.daisBaseDay, b);
        finaleBaseMatRef.current.metalness = THREE.MathUtils.lerp(0.82, 0.14, b);
        finaleBaseMatRef.current.roughness = THREE.MathUtils.lerp(0.26, 0.58, b);
      }
      if (finaleTopMatRef.current) {
        finaleTopMatRef.current.color.lerpColors(palette.daisTopNight, palette.daisTopDay, b);
      }
      if (finaleRingOuterMatRef.current) {
        finaleRingOuterMatRef.current.color.lerpColors(palette.ringCyanNight, palette.ringGoldDay, b);
      }
      if (finaleRingInnerMatRef.current) {
        finaleRingInnerMatRef.current.color.lerpColors(palette.ringGoldNight, palette.ringCyanDay, b);
      }
    }

    if (planet1Ref.current) planet1Ref.current.rotation.y = t * 0.04;
    if (planet2Ref.current) planet2Ref.current.rotation.y = t * 0.035;
    if (moonRef.current) moonRef.current.rotation.y = t * 0.05;
    if (shipRef.current) {
      const sp = scrollProgressRef?.current || 0;
      shipRef.current.position.x = Math.sin(t * 0.36) * 16;
      shipRef.current.position.y = 7.8 + Math.cos(t * 0.65) * 1.4;
      shipRef.current.position.z = -18 - sp * 150;
      shipRef.current.rotation.z = Math.cos(t * 0.36) * -0.22;
      shipRef.current.rotation.y = Math.cos(t * 0.36) * 0.18;
    }
    if (asteroidsRef.current) {
      asteroidsRef.current.children.forEach((child, i) => {
        child.rotation.x = t * (0.2 + (i % 4) * 0.09);
        child.rotation.y = t * (0.18 + (i % 3) * 0.1);
      });
    }
    if (birdsRef.current) {
      birdsRef.current.children.forEach((bird, i) => {
        bird.position.x = ((t * (2.0 + i * 0.25) + i * 11) % 64) - 32;
        bird.position.y = 10.5 + Math.sin(t * 1.6 + i) * 1.2 + (i % 3) * 2.2;
        const flap = Math.sin(t * 7.8 + i * 2) * 0.48;
        if (bird.children[0]) bird.children[0].rotation.z = flap;
        if (bird.children[1]) bird.children[1].rotation.z = -flap;
      });
    }
    if (butterfliesRef.current) {
      butterfliesRef.current.children.forEach((bf, i) => {
        bf.position.y = 1.6 + Math.sin(t * 2.4 + i) * 0.45;
        bf.rotation.y = t * 0.8 + i;
      });
    }
  });

  return (
    <>
      <color ref={bgColorRef} attach="background" args={["#020612"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#050a1c", 0.0012]} />

      {/* Seamless 360 Volumetric Sky Dome: Night Aurora/Nebula <-> Dawn Glow <-> Day FBM Cumulus Clouds */}
      <mesh position={[0, 0, -90]} renderOrder={-10}>
        <sphereGeometry args={[440, 48, 32]} />
        <shaderMaterial
          ref={skyShaderRef}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
          uniforms={skyUniforms}
          vertexShader={`
            varying vec3 vLocalDir;
            void main() {
              vLocalDir = normalize(position);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform vec3 uTopColor;
            uniform vec3 uMidColor;
            uniform vec3 uHorizonColor;
            uniform vec3 uSunDir;
            uniform float uTwilightGlow;
            uniform float uDayFactor;
            uniform float uTime;
            varying vec3 vLocalDir;

            float hash21(vec2 p) {
              return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }
            float vNoise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              return mix(
                mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
                mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
                f.y
              );
            }
            float fbm(vec2 p) {
              float v = 0.0;
              float a = 0.5;
              mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
              for (int i = 0; i < 4; i++) {
                v += a * vNoise(p);
                p = rot * p * 2.03 + vec2(1.7, 9.2);
                a *= 0.5;
              }
              return v;
            }

            void main() {
              vec3 dir = normalize(vLocalDir);
              float h = max(dir.y, 0.0);

              vec3 lowerSky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));
              vec3 baseSky = mix(lowerSky, uTopColor, smoothstep(0.24, 0.95, h));

              float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
              float mieHalo = pow(sunDot, 5.0) * (0.28 * uTwilightGlow + 0.14 * uDayFactor);
              float solarCore = pow(sunDot, 36.0) * (0.45 * uDayFactor + 0.35 * uTwilightGlow);
              float horizonBand = pow(1.0 - clamp(abs(dir.y), 0.0, 1.0), 4.2) * uTwilightGlow * 0.42;

              vec3 dawnGlowColor = vec3(0.98, 0.58, 0.26);
              vec3 sunGlowColor = mix(dawnGlowColor, vec3(1.0, 0.96, 0.84), uDayFactor);
              vec3 finalSky = baseSky + dawnGlowColor * (mieHalo * 0.7 + horizonBand) + sunGlowColor * solarCore;

              // Subtle luminous Aurora Borealis & Galactic ribbon in Night Mode
              float nightAmt = 1.0 - smoothstep(0.05, 0.68, uDayFactor);
              if (nightAmt > 0.01 && dir.y > 0.03) {
                vec2 auv = dir.xz / (dir.y + 0.38);
                float curtain = sin(auv.x * 2.6 + uTime * 0.18 + fbm(auv * 1.4 + uTime * 0.04) * 3.1);
                float band = smoothstep(0.32, 0.96, curtain) * smoothstep(0.05, 0.26, dir.y) * smoothstep(0.82, 0.28, dir.y);
                vec3 auroraCol = mix(vec3(0.05, 0.65, 0.52), vec3(0.26, 0.38, 0.88), smoothstep(-0.8, 0.8, auv.x));
                finalSky += auroraCol * band * nightAmt * 0.22;
              }

              // Animated volumetric FBM cumulus cloud deck in Day & Twilight
              float cloudVis = smoothstep(0.08, 0.85, uDayFactor + uTwilightGlow * 0.55);
              if (cloudVis > 0.01 && dir.y > 0.02) {
                vec2 cuv = dir.xz / (dir.y + 0.2) * 1.4 + vec2(uTime * 0.012, uTime * 0.003);
                float cField = fbm(cuv * 1.15) * 0.7 + fbm(cuv * 2.5 - uTime * 0.005) * 0.3;
                float cAlpha = smoothstep(0.49, 0.78, cField) * smoothstep(0.02, 0.16, dir.y) * cloudVis;
                float cLit = fbm(cuv * 1.15 + uSunDir.xz * 0.18);
                float shade = clamp(0.55 + (cField - cLit) * 2.0 + pow(sunDot, 3.0) * 0.32, 0.0, 1.0);
                vec3 cTop = mix(vec3(1.0, 0.82, 0.66), vec3(0.99, 0.99, 1.0), uDayFactor);
                vec3 cBot = mix(vec3(0.54, 0.42, 0.52), vec3(0.68, 0.78, 0.89), uDayFactor);
                finalSky = mix(finalSky, mix(cBot, cTop, shade), cAlpha * 0.85);
              }

              gl_FragColor = vec4(finalSky, 1.0);
            }
          `}
        />
      </mesh>

      <hemisphereLight ref={hemiRef} args={["#93c5fd", "#0b1224", 0.95]} />
      <directionalLight
        ref={sunLightRef}
        position={[18, 28, 20]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.03}
        shadow-radius={3}
      />
      <directionalLight ref={rimLightRef} position={[-14, 10, -16]} color="#818cf8" intensity={1.8} />

      {/* Dual-Layer Bump-Mapped PBR Promenade (Sleek Dark Wet Slate <-> Warm Sandstone Cobblestone) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -110]} receiveShadow>
        <planeGeometry args={[6.4, 290]} />
        <meshStandardMaterial
          map={textures.pathNight.map}
          bumpMap={textures.pathNight.bumpMap}
          bumpScale={0.025}
          roughness={0.34}
          metalness={0.38}
          envMapIntensity={1.5}
        />
      </mesh>
      <mesh ref={pathDayMeshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, -110]} receiveShadow>
        <planeGeometry args={[6.4, 290]} />
        <meshStandardMaterial
          ref={pathDayMatRef}
          map={textures.pathDay.map}
          bumpMap={textures.pathDay.bumpMap}
          bumpScale={0.04}
          transparent
          opacity={isDayMode ? 1 : 0}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
          roughness={0.84}
          metalness={0.04}
        />
      </mesh>

      {[-3.32, 3.32].map((px, i) => (
        <mesh key={px} position={[px, 0.04, -110]} receiveShadow>
          <boxGeometry args={[0.24, 0.1, 290]} />
          <meshStandardMaterial
            ref={i === 0 ? curbLeftMatRef : curbRightMatRef}
            color="#1a2436"
            emissive="#0284c7"
            emissiveIntensity={0.25}
            roughness={0.55}
          />
        </mesh>
      ))}

      {/* Unified Smooth-Morph Hero & Finale Platforms */}
      <group position={[0, 0.04, 0]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[2.5, 2.85, 0.18, 64]} />
          <meshStandardMaterial ref={heroBaseMatRef} color="#0f172a" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.11, 0]} receiveShadow>
          <cylinderGeometry args={[2.05, 2.3, 0.1, 64]} />
          <meshStandardMaterial ref={heroTopMatRef} color="#0f172a" metalness={0.75} roughness={0.34} />
        </mesh>
        <mesh position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.92, 2.04, 64]} />
          <meshBasicMaterial ref={heroRingInnerMatRef} color="#a855f7" />
        </mesh>
        <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.38, 2.5, 64]} />
          <meshBasicMaterial ref={heroRingOuterMatRef} color="#38bdf8" />
        </mesh>
      </group>

      <group position={[0, 0.05, -212]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[3.2, 3.6, 0.22, 64]} />
          <meshStandardMaterial ref={finaleBaseMatRef} color="#091128" metalness={0.82} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.14, 0]} receiveShadow>
          <cylinderGeometry args={[2.55, 2.8, 0.12, 64]} />
          <meshStandardMaterial ref={finaleTopMatRef} color="#0f172a" metalness={0.45} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.4, 2.52, 64]} />
          <meshBasicMaterial ref={finaleRingInnerMatRef} color="#facc15" />
        </mesh>
        <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.1, 3.24, 64]} />
          <meshBasicMaterial ref={finaleRingOuterMatRef} color="#38bdf8" />
        </mesh>
      </group>

      {/* ================= NIGHT MODE: REALISTIC COSMOS, SHOOTING STARS, BOLLARDS & FIREFLIES ================= */}
      <group ref={nightGroupRef}>
        <mesh position={[0, 18, -90]} renderOrder={-8} userData={{ baseOpacity: 0.65 }}>
          <cylinderGeometry args={[245, 245, 130, 64, 1, true]} />
          <meshBasicMaterial
            map={textures.nightGalaxyTex}
            alphaMap={textures.verticalFade}
            side={THREE.BackSide}
            transparent
            opacity={0.65}
            depthWrite={false}
            fog={false}
          />
        </mesh>

        {/* Illuminated Low Promenade Bollards Guiding the Night Journey */}
        {nightBollards.map((b, idx) => (
          <group key={idx} position={[b.x, 0, b.z]}>
            <mesh position={[0, 0.34, 0]} userData={{ isOpaqueSolid: true }}>
              <cylinderGeometry args={[0.06, 0.075, 0.68, 10]} />
              <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.28} transparent />
            </mesh>
            <mesh position={[0, 0.56, 0]} userData={{ baseOpacity: 0.9 }}>
              <cylinderGeometry args={[0.056, 0.056, 0.14, 10]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.9} />
            </mesh>
          </group>
        ))}

        {/* Bioluminescent Floating Fireflies / Stardust Motes */}
        <points ref={fireflyRef} geometry={fireflyGeo} userData={{ isCustomShader: true }}>
          <pointsMaterial
            ref={fireflyMatRef}
            map={textures.fireflyTex}
            color="#bae6fd"
            size={0.42}
            transparent
            opacity={0.6}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>

        {/* Periodic Shooting Stars */}
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              meteorsRef.current[i] = el;
            }}
            visible={false}
            userData={{ baseOpacity: 0.88 }}
          >
            <boxGeometry args={[7.5, 0.09, 0.09]} />
            <meshBasicMaterial
              color="#e0f2fe"
              transparent
              opacity={0.88}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              fog={false}
            />
          </mesh>
        ))}

        <points geometry={starGeo} renderOrder={-7} userData={{ isCustomShader: true }}>
          <shaderMaterial
            ref={starShaderRef}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
            vertexColors
            uniforms={starUniforms}
            vertexShader={`
              attribute float aSize;
              attribute float aPhase;
              attribute float aSpeed;
              uniform float uTime;
              uniform float uPixelRatio;
              varying vec3 vColor;
              varying float vTwinkle;
              varying float vSize;
              void main() {
                vColor = color;
                vSize = aSize;
                vTwinkle = 0.7 + 0.3 * sin(uTime * aSpeed + aPhase);
                vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = clamp(aSize * uPixelRatio * (215.0 / max(-mvPos.z, 20.0)), 1.4, 16.0);
                gl_Position = projectionMatrix * mvPos;
              }
            `}
            fragmentShader={`
              uniform float uAlpha;
              varying vec3 vColor;
              varying float vTwinkle;
              varying float vSize;
              void main() {
                vec2 uv = gl_PointCoord - vec2(0.5);
                float d = length(uv);
                if (d > 0.5) discard;

                float core = exp(-d * 18.0);
                float halo = exp(-d * 5.8) * 0.45;
                float spikeMask = smoothstep(4.2, 6.8, vSize);
                float spikeX = exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 4.5);
                float spikeY = exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 4.5);
                float spikes = (spikeX + spikeY) * 0.55 * spikeMask;

                float intensity = (core + halo + spikes) * vTwinkle;
                vec3 starRGB = mix(vColor, vec3(1.0), core * 0.65);
                gl_FragColor = vec4(starRGB * intensity, clamp(intensity * uAlpha, 0.0, 1.0));
              }
            `}
          />
        </points>

        <group position={[-18, 12, -34]}>
          <mesh ref={planet1Ref} userData={{ isOpaqueSolid: true }}>
            <sphereGeometry args={[6.0, 48, 48]} />
            <meshStandardMaterial
              map={textures.earthTex}
              emissiveMap={textures.earthTex}
              emissive="#1e3a8a"
              emissiveIntensity={0.35}
              transparent
              roughness={0.78}
              fog={false}
            />
          </mesh>
          <mesh userData={{ isCustomShader: true }}>
            <sphereGeometry args={[6.28, 48, 48]} />
            <shaderMaterial
              ref={fresnelShaderRef}
              transparent
              side={THREE.BackSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              fog={false}
              uniforms={fresnelUniforms}
              vertexShader={`
                varying vec3 vNormal;
                void main() {
                  vNormal = normalize(normalMatrix * normal);
                  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
              `}
              fragmentShader={`
                uniform float uAlpha;
                varying vec3 vNormal;
                void main() {
                  float intensity = pow(0.62 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
                  gl_FragColor = vec4(0.22, 0.74, 0.97, 0.55 * uAlpha) * intensity;
                }
              `}
            />
          </mesh>
        </group>

        <group position={[19, 10, -48]}>
          <mesh ref={planet2Ref} userData={{ isOpaqueSolid: true }}>
            <sphereGeometry args={[4.2, 48, 48]} />
            <meshStandardMaterial map={textures.saturnTex} transparent roughness={0.72} fog={false} />
          </mesh>
          <mesh
            geometry={geos.saturnRing}
            rotation={[1.24, 0.25, 0]}
            userData={{ baseOpacity: 0.85 }}
          >
            <meshBasicMaterial
              map={textures.ringTex}
              side={THREE.DoubleSide}
              transparent
              opacity={0.85}
              depthWrite={false}
              fog={false}
            />
          </mesh>
        </group>

        {/* Realistic Cratered Bump-Mapped Moon */}
        <mesh ref={moonRef} position={[-11, 9.2, -78]} userData={{ isOpaqueSolid: true }}>
          <sphereGeometry args={[2.35, 40, 32]} />
          <meshStandardMaterial
            map={textures.moon.map}
            bumpMap={textures.moon.bumpMap}
            bumpScale={0.08}
            transparent
            roughness={0.94}
            fog={false}
          />
        </mesh>

        {/* Detailed Orbital Reconnaissance Craft */}
        <group ref={shipRef}>
          <mesh rotation={[0, 0, Math.PI / 2]} userData={{ isOpaqueSolid: true }}>
            <coneGeometry args={[0.3, 2.0, 18]} />
            <meshStandardMaterial color="#e2e8f0" transparent metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0.18, 0.14, 0]} userData={{ isOpaqueSolid: true }}>
            <sphereGeometry args={[0.18, 16, 12]} />
            <meshPhysicalMaterial color="#38bdf8" transparent opacity={0.85} roughness={0.08} metalness={0.5} />
          </mesh>
          <mesh position={[-0.25, 0, 0]} userData={{ isOpaqueSolid: true }}>
            <boxGeometry args={[0.72, 0.06, 2.15]} />
            <meshStandardMaterial color="#1e293b" transparent metalness={0.82} roughness={0.26} />
          </mesh>
          {[-0.65, 0.65].map((nz) => (
            <group key={nz} position={[-0.65, 0, nz]}>
              <mesh rotation={[0, 0, Math.PI / 2]} userData={{ isOpaqueSolid: true }}>
                <cylinderGeometry args={[0.09, 0.12, 0.65, 12]} />
                <meshStandardMaterial color="#475569" transparent metalness={0.85} roughness={0.24} />
              </mesh>
              <mesh position={[-0.36, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.075, 0.1, 0.24, 12]} />
                <meshBasicMaterial color="#38bdf8" transparent depthWrite={false} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Displaced Craggy Rocky Asteroids */}
        <group ref={asteroidsRef}>
          {asteroids.map((a, idx) => (
            <mesh
              key={idx}
              geometry={geos.asteroid}
              position={[a.x, a.y, a.z]}
              scale={a.scale}
              userData={{ isOpaqueSolid: true }}
            >
              <meshStandardMaterial color="#475569" transparent roughness={0.94} metalness={0.1} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ================= EARLY DAWN & SUNRISE HORIZON LAYERS ================= */}
      <mesh ref={dayVistaMeshRef} position={[0, 22, -90]} renderOrder={-8}>
        <cylinderGeometry args={[245, 245, 125, 64, 1, true]} />
        <meshBasicMaterial
          ref={dayVistaMatRef}
          map={textures.dayVistaTex}
          alphaMap={textures.verticalFade}
          side={THREE.BackSide}
          transparent
          opacity={0}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      <group ref={sunOrbRef} position={[24, -14, -185]} renderOrder={-7}>
        <mesh>
          <sphereGeometry args={[4.4, 32, 32]} />
          <meshBasicMaterial
            ref={sunOrbMatRef}
            color="#fef9c3"
            transparent
            opacity={0}
            depthWrite={false}
            fog={false}
          />
        </mesh>
        <mesh position={[0, 0, 0.2]}>
          <planeGeometry args={[32, 32]} />
          <meshBasicMaterial
            ref={sunCoronaMatRef}
            map={textures.sunCoronaTex}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      </group>

      {/* Bump-Mapped Rolling Meadow Terrain */}
      <mesh
        ref={dayGrassMeshRef}
        geometry={geos.dayGrass}
        position={[0, 0, -110]}
        renderOrder={-1}
        receiveShadow
      >
        <meshStandardMaterial
          ref={dayGrassMatRef}
          map={textures.grass.map}
          bumpMap={textures.grass.bumpMap}
          bumpScale={0.14}
          color="#7b9c5c"
          transparent
          opacity={0}
          depthWrite={false}
          roughness={0.92}
          metalness={0.02}
        />
      </mesh>

      {/* Animated Shimmering Alpine Lake */}
      <mesh
        ref={waterMeshRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-15, 0.03, -52]}
        renderOrder={0}
        userData={{ isCustomShader: true }}
      >
        <circleGeometry args={[10.5, 52]} />
        <shaderMaterial
          ref={waterShaderRef}
          transparent
          depthWrite={false}
          uniforms={waterUniforms}
          vertexShader={`
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform float uTime;
            uniform float uAlpha;
            varying vec2 vUv;
            void main() {
              float dist = length(vUv - vec2(0.5));
              float edgeFade = smoothstep(0.5, 0.42, dist);
              float wave1 = sin(vUv.x * 34.0 + uTime * 2.0) * cos(vUv.y * 30.0 - uTime * 1.5);
              float wave2 = sin((vUv.x + vUv.y) * 24.0 - uTime * 1.3);
              vec3 shallow = vec3(0.08, 0.52, 0.68);
              vec3 deep = vec3(0.04, 0.3, 0.56);
              vec3 sky = vec3(0.62, 0.86, 0.98);
              float shimmer = smoothstep(0.55, 0.95, (wave1 + wave2) * 0.5 + 0.35) * 0.18;
              vec3 water = mix(deep, shallow, smoothstep(0.25, 0.48, dist));
              vec3 col = mix(water, sky, 0.34 + wave1 * 0.12) + vec3(shimmer);
              gl_FragColor = vec4(col, uAlpha * edgeFade);
            }
          `}
        />
      </mesh>

      {/* ================= DAY MODE LIVING FLORA & SKY LIFE ================= */}
      <group ref={dayGroupRef}>
        {/* Natural Shoreline Boulders Around Lake */}
        {lakeBoulders.map((b, idx) => (
          <mesh
            key={idx}
            geometry={geos.asteroid}
            position={[b.x, b.y + 0.12, b.z]}
            rotation={[0.2, b.r, 0.1]}
            scale={[b.s * 1.2, b.s * 0.65, b.s]}
            userData={{ isOpaqueSolid: true }}
            receiveShadow
            castShadow
          >
            <meshStandardMaterial color="#757a82" roughness={0.94} />
          </mesh>
        ))}

        {trees.map((tr, i) => {
          const isPine = tr.species === "pine";
          const canopyTex =
            tr.species === "blossom"
              ? textures.leafWarmTex
              : i % 2 === 0
                ? textures.leafDarkTex
                : textures.leafMidTex;
          return (
            <group
              key={i}
              position={[tr.x, tr.y, tr.z]}
              scale={tr.scale}
              rotation={[tr.lean, tr.rot, tr.lean * 0.6]}
            >
              <mesh position={[0, 0.22, 0]} userData={{ isOpaqueSolid: true }} receiveShadow>
                <cylinderGeometry args={[0.24, 0.36, 0.44, 9]} />
                <meshStandardMaterial
                  map={textures.bark.map}
                  bumpMap={textures.bark.bumpMap}
                  bumpScale={0.07}
                  roughness={0.96}
                />
              </mesh>
              <mesh
                position={[0, 1.38, 0]}
                userData={{ isOpaqueSolid: true }}
                castShadow
                receiveShadow
              >
                <cylinderGeometry args={[0.11, 0.24, 2.55, 9]} />
                <meshStandardMaterial
                  map={textures.bark.map}
                  bumpMap={textures.bark.bumpMap}
                  bumpScale={0.07}
                  roughness={0.94}
                />
              </mesh>

              {isPine ? (
                <group>
                  {[
                    [geos.pine0, 1.85, "#b8d6bd", 0],
                    [geos.pine1, 2.85, "#d2ebd5", 0.5],
                    [geos.pine2, 3.75, "#eaf8eb", 1.1],
                    [geos.pine3, 4.55, "#ffffff", 1.7],
                  ].map(([geo, ty, tint, yRot], k) => (
                    <mesh
                      key={k}
                      geometry={geo}
                      position={[0, ty, 0]}
                      rotation={[0, yRot, 0]}
                      userData={{ isOpaqueSolid: true }}
                      castShadow
                      receiveShadow
                    >
                      <meshStandardMaterial
                        map={textures.pineTex}
                        color={tint}
                        roughness={0.88}
                      />
                    </mesh>
                  ))}
                </group>
              ) : (
                <group>
                  {[
                    [-0.36, 2.25, 0.14, 0.46, 0.2],
                    [0.34, 2.38, -0.16, -0.44, -0.22],
                  ].map(([bx, by, bz, rz, rx], bIdx) => (
                    <mesh
                      key={bIdx}
                      position={[bx, by, bz]}
                      rotation={[rx, 0, rz]}
                      userData={{ isOpaqueSolid: true }}
                      castShadow
                    >
                      <cylinderGeometry args={[0.045, 0.085, 1.05, 7]} />
                      <meshStandardMaterial
                        map={textures.bark.map}
                        bumpMap={textures.bark.bumpMap}
                        bumpScale={0.06}
                        roughness={0.95}
                      />
                    </mesh>
                  ))}
                  {[
                    [0, 3.35, 0, 1.08, "#ffffff"],
                    [-0.68, 2.88, 0.36, 0.84, "#dff4e2"],
                    [0.66, 2.95, -0.28, 0.82, "#effaef"],
                    [0.08, 3.85, 0.22, 0.78, "#ffffff"],
                  ].map(([fx, fy, fz, fRad, tint], fIdx) => (
                    <mesh
                      key={fIdx}
                      position={[fx, fy, fz]}
                      userData={{ isOpaqueSolid: true }}
                      castShadow
                      receiveShadow
                    >
                      <dodecahedronGeometry args={[fRad, 1]} />
                      <meshStandardMaterial
                        map={canopyTex}
                        color={tint}
                        roughness={0.88}
                      />
                    </mesh>
                  ))}
                  {[
                    [0, 3.15, 0.78, 2.55, 0.22],
                    [0.72, 3.1, -0.42, 2.35, 1.9],
                    [-0.68, 3.05, -0.45, 2.35, -1.8],
                  ].map(([lx, ly, lz, ls, ry], lIdx) => (
                    <mesh
                      key={lIdx}
                      position={[lx, ly, lz]}
                      rotation={[0, ry, 0]}
                      userData={{ isOpaqueSolid: true }}
                    >
                      <planeGeometry args={[ls, ls]} />
                      <meshStandardMaterial
                        map={canopyTex}
                        alphaTest={0.52}
                        roughness={0.9}
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                  ))}
                </group>
              )}

              <mesh position={[0.78, 0.14, 0.45]} userData={{ isOpaqueSolid: true }}>
                <dodecahedronGeometry args={[0.14, 0]} />
                <meshStandardMaterial
                  color={i % 2 === 0 ? "#f472b6" : "#facc15"}
                  roughness={0.75}
                />
              </mesh>
            </group>
          );
        })}

        <group ref={birdsRef}>
          {Array.from({ length: 8 }).map((_, i) => (
            <group key={i} position={[0, 11.2, -18 - i * 16]}>
              <mesh
                position={[-0.24, 0, 0]}
                rotation={[0, 0.22, 0.25]}
                userData={{ isOpaqueSolid: true }}
              >
                <boxGeometry args={[0.48, 0.03, 0.12]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
              <mesh
                position={[0.24, 0, 0]}
                rotation={[0, -0.22, -0.25]}
                userData={{ isOpaqueSolid: true }}
              >
                <boxGeometry args={[0.48, 0.03, 0.12]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
            </group>
          ))}
        </group>

        <group ref={butterfliesRef}>
          {natureSpots.map((bf, i) => (
            <mesh key={i} position={[bf.x, bf.y, bf.z]} renderOrder={3}>
              <octahedronGeometry args={[0.12, 0]} />
              <meshBasicMaterial color={bf.color} transparent depthWrite={false} />
            </mesh>
          ))}
        </group>

        <DayWorldLife3D />
      </group>
    </>
  );
}
