import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SCENE_ART } from "../../constants/portfolioData";
import {
  createFoliageCanopyTexture,
  createPathwayTexture,
  createRealisticCloudTexture,
  createRealisticEarthTexture,
  createRealisticRingTexture,
  createRealisticSaturnTexture,
  createStarSpriteTexture,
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
      items.push({ mat, baseOpacity });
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

  for (let i = 0; i < items.length; i++) {
    const { mat, baseOpacity } = items[i];
    mat.opacity = baseOpacity * alpha;
  }
}

/**
 * Soft radial bloom texture for the rising/setting sun halo.
 */
function createSunCoronaTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0.0, "rgba(255, 252, 230, 0.95)");
  grad.addColorStop(0.24, "rgba(253, 224, 130, 0.55)");
  grad.addColorStop(0.55, "rgba(251, 146, 60, 0.18)");
  grad.addColorStop(1.0, "rgba(251, 146, 60, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Vertical-feathered alpha mask so a 360 sky cylinder blends smoothly into zenith & floor with zero seams.
 */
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

export function DualWorldEnvironment({ isDayMode, themeBlendRef, scrollProgressRef }) {
  const linearBlendRef = useRef(isDayMode ? 1 : 0);

  const bgColorRef = useRef(null);
  const fogRef = useRef(null);
  const skyShaderRef = useRef(null);
  const fresnelShaderRef = useRef(null);
  const waterShaderRef = useRef(null);

  const skyUniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color("#020512") },
      uMidColor: { value: new THREE.Color("#050c22") },
      uHorizonColor: { value: new THREE.Color("#091530") },
      uSunDir: { value: new THREE.Vector3(0.14, 0.16, -0.97).normalize() },
      uTwilightGlow: { value: 0 },
      uDayFactor: { value: 0 },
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

  const starsMatRef = useRef(null);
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
  const cloudsRef = useRef(null);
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
    const sprite = createStarSpriteTexture();
    const cloudTex = createRealisticCloudTexture();
    const leafDarkTex = createFoliageCanopyTexture("#14532d", "#22c55e");
    const leafMidTex = createFoliageCanopyTexture("#166534", "#4ade80");
    const earthTex = createRealisticEarthTexture();
    const saturnTex = createRealisticSaturnTexture();
    const ringTex = createRealisticRingTexture();
    const pathNightTex = createPathwayTexture(false);
    const pathDayTex = createPathwayTexture(true);
    const sunCoronaTex = createSunCoronaTexture();

    return {
      nightGalaxyTex,
      dayVistaTex,
      verticalFade,
      sprite,
      cloudTex,
      leafDarkTex,
      leafMidTex,
      earthTex,
      saturnTex,
      ringTex,
      pathNightTex,
      pathDayTex,
      sunCoronaTex,
    };
  }, []);

  const saturnRingGeo = useMemo(() => {
    const geo = new THREE.RingGeometry(5.6, 9.4, 96);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const v3 = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i);
      const u = (v3.length() - 5.6) / (9.4 - 5.6);
      uv.setXY(i, u, 0.5);
    }
    return geo;
  }, []);

  const dayGrassGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(260, 310, 48, 72);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const roadDist = Math.max(0, Math.abs(vx) - 4.2);
      const undulate =
        (Math.sin(vx * 0.08) * 1.4 + Math.cos(vz * 0.05) * 1.2 + Math.pow(roadDist / 24, 1.35) * 3.5) *
        Math.min(roadDist / 5, 1);
      pos.setY(i, undulate - 0.14);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const starGeo = useMemo(() => {
    const count = 2400;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color("#ffffff"),
      new THREE.Color("#e0f2fe"),
      new THREE.Color("#bae6fd"),
      new THREE.Color("#c084fc"),
      new THREE.Color("#fde68a"),
    ];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (seeded(i * 3 + 1) - 0.5) * 240;
      pos[i * 3 + 1] = -4 + seeded(i * 3 + 2) * 110;
      pos[i * 3 + 2] = 35 - seeded(i * 3 + 3) * 290;
      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return geo;
  }, []);

  const clouds = useMemo(() => {
    return Array.from({ length: 18 }).map((_, i) => ({
      x: (i % 2 === 0 ? -1 : 1) * (12 + seeded(i * 4 + 1) * 65),
      y: 16 + seeded(i * 4 + 2) * 18,
      z: -15 - i * 11.5,
      scaleX: 16 + seeded(i * 4 + 3) * 14,
      scaleY: 7 + seeded(i * 4 + 4) * 5,
    }));
  }, []);

  const trees = useMemo(() => {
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
          : 7.8;
      return {
        x: side * (baseDist + seeded(i * 3 + 5) * 18),
        z,
        scale: 0.9 + seeded(i * 3 + 6) * 0.65,
        rot: seeded(i * 3 + 7) * Math.PI,
      };
    });
  }, []);

  const asteroids = useMemo(() => {
    return Array.from({ length: 24 }).map((_, i) => ({
      x: (i % 2 === 0 ? -1 : 1) * (10 + seeded(i * 7 + 21) * 22),
      y: 2 + seeded(i * 7 + 22) * 12,
      z: -10 - i * 8,
      scale: 0.35 + seeded(i * 7 + 23) * 0.55,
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

  // Pre-allocated 3-Stage Color Palette (Deep Night <-> Golden Twilight/Dawn <-> Crisp Day)
  const palette = useMemo(
    () => ({
      nightTop: new THREE.Color("#020512"),
      duskTop: new THREE.Color("#17204d"),
      dayTop: new THREE.Color("#1d6fe8"),

      nightMid: new THREE.Color("#050c22"),
      duskMid: new THREE.Color("#5b346b"),
      dayMid: new THREE.Color("#4fa3f5"),

      nightHoriz: new THREE.Color("#091530"),
      dawnHoriz: new THREE.Color("#f97316"),
      dayHoriz: new THREE.Color("#bae6fd"),

      nightFog: new THREE.Color("#04091a"),
      dawnFog: new THREE.Color("#fb923c"),
      dayFog: new THREE.Color("#7dd3fc"),

      hemiNight: new THREE.Color("#93c5fd"),
      hemiDawn: new THREE.Color("#fed7aa"),
      hemiDay: new THREE.Color("#e0f2fe"),
      groundNight: new THREE.Color("#0b1224"),
      groundDawn: new THREE.Color("#3b2824"),
      groundDay: new THREE.Color("#3f6212"),

      sunNight: new THREE.Color("#cbd5e1"),
      sunDawn: new THREE.Color("#fb923c"),
      sunDay: new THREE.Color("#fffbeb"),

      curbNight: new THREE.Color("#1e293b"),
      curbDay: new THREE.Color("#94a3b8"),
      sunOrbDawn: new THREE.Color("#fb923c"),
      sunOrbDay: new THREE.Color("#fef9c3"),

      vistaNight: new THREE.Color("#1e293b"),
      vistaDawn: new THREE.Color("#fdba74"),
      vistaDay: new THREE.Color("#ffffff"),

      grassNight: new THREE.Color("#0b1917"),
      grassDawn: new THREE.Color("#4b632c"),
      grassDay: new THREE.Color("#3f7d3a"),

      cloudDawn: new THREE.Color("#fdba74"),
      cloudDay: new THREE.Color("#ffffff"),

      daisBaseNight: new THREE.Color("#091128"),
      daisBaseDay: new THREE.Color("#f1f5f9"),
      daisTopNight: new THREE.Color("#0f172a"),
      daisTopDay: new THREE.Color("#e2e8f0"),
      ringCyanNight: new THREE.Color("#38bdf8"),
      ringCyanDay: new THREE.Color("#0284c7"),
      ringPurpleNight: new THREE.Color("#a855f7"),
      ringGoldDay: new THREE.Color("#eab308"),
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

    // 3.2s linear ramp shaped with C2 quintic smootherstep for ultra-smooth sunrise/sunset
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
    const sunY = THREE.MathUtils.lerp(-18, 32, sunArc);
    const sunZ = -175;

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
        THREE.MathUtils.lerp(0.001, 0.00038, b) + twilightGlow * 0.00048;
    }

    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(0.95, 1.58, b) + twilightGlow * 0.14;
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
      sunLightRef.current.intensity = THREE.MathUtils.lerp(1.25, 2.38, b);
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
      rimLightRef.current.intensity = THREE.MathUtils.lerp(2.0, 0.25, b);
    }

    // Smooth cached cross-dissolve of Night & Day 3D world layers (zero traversal/depth snap)
    applyCachedFade(nightFadeItemsRef.current, nightGroupRef.current, nightAlpha, prevNightAlphaRef);
    applyCachedFade(dayFadeItemsRef.current, dayGroupRef.current, dayAlpha, prevDayAlphaRef);
    if (starsMatRef.current) starsMatRef.current.opacity = nightAlpha * 0.95;

    // Animated rising / setting sun orb + radial atmospheric corona + dawn mountain/grass/cloud lighting
    if (sunOrbRef.current && sunOrbMatRef.current) {
      sunOrbRef.current.visible = sunArc > 0.02;
      sunOrbRef.current.position.set(sunX, sunY, sunZ);
      sunOrbMatRef.current.color.lerpColors(palette.sunOrbDawn, palette.sunOrbDay, sunArc);
      sunOrbMatRef.current.opacity = smoothstep(0.06, 0.36, sunArc);
    }
    if (sunCoronaMatRef.current) {
      sunCoronaMatRef.current.opacity =
        smoothstep(0.05, 0.4, sunArc) * (0.65 + twilightGlow * 0.35);
    }
    const vistaAlpha = smoothstep(0.08, 0.88, b);
    if (dayVistaMeshRef.current) {
      dayVistaMeshRef.current.visible = vistaAlpha > 0.004;
    }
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
    if (dayGrassMeshRef.current) {
      dayGrassMeshRef.current.visible = terrainAlpha > 0.004;
    }
    if (dayGrassMatRef.current) {
      dayGrassMatRef.current.opacity = terrainAlpha;
      lerpThreeStage(
        dayGrassMatRef.current.color,
        palette.grassNight,
        palette.grassDawn,
        palette.grassDay,
        b
      );
    }

    // Smooth dual-layer road, curbs & unified Hero/Finale platforms
    if (Math.abs(lastSurfaceBlendRef.current - b) > 0.0004) {
      lastSurfaceBlendRef.current = b;
      if (pathDayMeshRef.current) {
        pathDayMeshRef.current.visible = b > 0.004;
      }
      if (pathDayMatRef.current) {
        pathDayMatRef.current.opacity = b;
      }
      [curbLeftMatRef.current, curbRightMatRef.current].forEach((cm) => {
        if (!cm) return;
        cm.color.lerpColors(palette.curbNight, palette.curbDay, b);
        cm.emissiveIntensity = (1 - b) * 0.25;
      });

      if (heroBaseMatRef.current) {
        heroBaseMatRef.current.color.lerpColors(
          palette.daisTopNight,
          palette.daisBaseDay,
          b
        );
        heroBaseMatRef.current.metalness = THREE.MathUtils.lerp(0.85, 0.14, b);
        heroBaseMatRef.current.roughness = THREE.MathUtils.lerp(0.28, 0.62, b);
      }
      if (heroTopMatRef.current) {
        heroTopMatRef.current.color.lerpColors(palette.daisTopNight, palette.daisTopDay, b);
        heroTopMatRef.current.metalness = THREE.MathUtils.lerp(0.75, 0.18, b);
      }
      if (heroRingOuterMatRef.current) {
        heroRingOuterMatRef.current.color.lerpColors(
          palette.ringCyanNight,
          palette.ringGoldDay,
          b
        );
      }
      if (heroRingInnerMatRef.current) {
        heroRingInnerMatRef.current.color.lerpColors(
          palette.ringPurpleNight,
          palette.ringCyanDay,
          b
        );
      }

      if (finaleBaseMatRef.current) {
        finaleBaseMatRef.current.color.lerpColors(
          palette.daisBaseNight,
          palette.daisBaseDay,
          b
        );
        finaleBaseMatRef.current.metalness = THREE.MathUtils.lerp(0.85, 0.14, b);
        finaleBaseMatRef.current.roughness = THREE.MathUtils.lerp(0.26, 0.55, b);
      }
      if (finaleTopMatRef.current) {
        finaleTopMatRef.current.color.lerpColors(
          palette.daisTopNight,
          palette.daisTopDay,
          b
        );
      }
      if (finaleRingOuterMatRef.current) {
        finaleRingOuterMatRef.current.color.lerpColors(
          palette.ringCyanNight,
          palette.ringGoldDay,
          b
        );
      }
      if (finaleRingInnerMatRef.current) {
        finaleRingInnerMatRef.current.color.lerpColors(
          palette.ringGoldNight,
          palette.ringCyanDay,
          b
        );
      }
    }

    if (planet1Ref.current) planet1Ref.current.rotation.y = t * 0.04;
    if (planet2Ref.current) planet2Ref.current.rotation.y = t * 0.035;
    if (moonRef.current) moonRef.current.rotation.y = t * 0.06;
    if (shipRef.current) {
      const sp = scrollProgressRef?.current || 0;
      shipRef.current.position.x = Math.sin(t * 0.4) * 16;
      shipRef.current.position.y = 7.5 + Math.cos(t * 0.7) * 1.4;
      shipRef.current.position.z = -18 - sp * 150;
      shipRef.current.rotation.z = Math.cos(t * 0.4) * -0.25;
    }
    if (asteroidsRef.current) {
      asteroidsRef.current.children.forEach((child, i) => {
        child.rotation.x = t * (0.25 + (i % 4) * 0.1);
        child.rotation.y = t * (0.2 + (i % 3) * 0.12);
      });
    }
    if (birdsRef.current) {
      birdsRef.current.children.forEach((bird, i) => {
        bird.position.x = ((t * (1.8 + i * 0.25) + i * 11) % 60) - 30;
        bird.position.y = 10 + Math.sin(t * 1.6 + i) * 1.2 + (i % 3) * 2.2;
        const flap = Math.sin(t * 8 + i * 2) * 0.45;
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
    if (cloudsRef.current && dayAlpha > 0.01) {
      const cloudDay = smoothstep(0.26, 0.88, b);
      cloudsRef.current.children.forEach((cl, i) => {
        cl.position.x += Math.sin(t * 0.06 + i) * 0.008;
        if (cl.material) {
          cl.material.color.lerpColors(palette.cloudDawn, palette.cloudDay, cloudDay);
        }
      });
    }
  });

  return (
    <>
      <color ref={bgColorRef} attach="background" args={["#020512"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#04091a", 0.001]} />

      {/* Seamless 360 Atmospheric Sky Dome with Solar Scatter & Twilight Band */}
      <mesh position={[0, 0, -90]} renderOrder={-10}>
        <sphereGeometry args={[320, 48, 32]} />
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
            varying vec3 vLocalDir;
            void main() {
              vec3 dir = normalize(vLocalDir);
              float h = max(dir.y, 0.0);

              vec3 lowerSky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));
              vec3 baseSky = mix(lowerSky, uTopColor, smoothstep(0.24, 0.95, h));

              float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
              float mieHalo = pow(sunDot, 5.0) * (0.28 * uTwilightGlow + 0.14 * uDayFactor);
              float solarCore = pow(sunDot, 36.0) * (0.45 * uDayFactor + 0.35 * uTwilightGlow);
              float horizonBand = pow(1.0 - clamp(abs(dir.y), 0.0, 1.0), 4.2) * uTwilightGlow * 0.42;

              vec3 dawnGlowColor = vec3(1.0, 0.56, 0.22);
              vec3 sunGlowColor = mix(dawnGlowColor, vec3(1.0, 0.96, 0.84), uDayFactor);

              vec3 finalSky = baseSky
                + dawnGlowColor * (mieHalo * 0.7 + horizonBand)
                + sunGlowColor * solarCore;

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
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight ref={rimLightRef} position={[-14, 10, -16]} color="#818cf8" intensity={1.8} />

      {/* Dual-Layer Smooth Crossfade Road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -110]} receiveShadow>
        <planeGeometry args={[6.4, 290]} />
        <meshStandardMaterial map={textures.pathNightTex} roughness={0.68} metalness={0.22} />
      </mesh>
      <mesh ref={pathDayMeshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, -110]} receiveShadow>
        <planeGeometry args={[6.4, 290]} />
        <meshStandardMaterial
          ref={pathDayMatRef}
          map={textures.pathDayTex}
          transparent
          opacity={isDayMode ? 1 : 0}
          depthWrite={false}
          roughness={0.78}
          metalness={0.08}
        />
      </mesh>

      {[-3.32, 3.32].map((px, i) => (
        <mesh key={px} position={[px, 0.04, -110]} receiveShadow>
          <boxGeometry args={[0.24, 0.1, 290]} />
          <meshStandardMaterial
            ref={i === 0 ? curbLeftMatRef : curbRightMatRef}
            color="#1e293b"
            emissive="#0284c7"
            emissiveIntensity={0.25}
            roughness={0.55}
          />
        </mesh>
      ))}

      {/* Unified Smooth-Morph Hero & Finale Platforms (Zero Z-Fighting Overlap) */}
      <group position={[0, 0.04, 0]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[2.5, 2.85, 0.18, 64]} />
          <meshStandardMaterial ref={heroBaseMatRef} color="#0f172a" metalness={0.85} roughness={0.28} />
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
          <meshStandardMaterial ref={finaleBaseMatRef} color="#091128" metalness={0.85} roughness={0.26} />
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

      {/* ================= NIGHT MODE: CRISP SEAMLESS 360 SPACE UNIVERSE ================= */}
      <group ref={nightGroupRef}>
        <mesh
          position={[0, 18, -90]}
          renderOrder={-8}
          userData={{ baseOpacity: 0.78 }}
        >
          <cylinderGeometry args={[230, 230, 130, 64, 1, true]} />
          <meshBasicMaterial
            map={textures.nightGalaxyTex}
            alphaMap={textures.verticalFade}
            side={THREE.BackSide}
            transparent
            opacity={0.78}
            depthWrite={false}
            fog={false}
          />
        </mesh>

        <points geometry={starGeo} renderOrder={-6}>
          <pointsMaterial
            ref={starsMatRef}
            size={0.58}
            map={textures.sprite}
            vertexColors
            transparent
            opacity={0.95}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </points>

        <group position={[-18, 12, -34]}>
          <mesh ref={planet1Ref}>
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
          <mesh ref={planet2Ref}>
            <sphereGeometry args={[4.2, 48, 48]} />
            <meshStandardMaterial map={textures.saturnTex} transparent roughness={0.72} fog={false} />
          </mesh>
          <mesh
            geometry={saturnRingGeo}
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

        <mesh ref={moonRef} position={[-11, 8.5, -78]}>
          <sphereGeometry args={[2.1, 32, 32]} />
          <meshStandardMaterial color="#cbd5e1" transparent roughness={0.92} fog={false} />
        </mesh>

        <group ref={shipRef}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.32, 1.7, 16]} />
            <meshStandardMaterial color="#cbd5e1" transparent metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[-0.2, 0, 0]}>
            <boxGeometry args={[0.5, 0.06, 1.9]} />
            <meshStandardMaterial color="#1e293b" transparent metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[-0.9, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.14, 0.2, 0.25, 16]} />
            <meshBasicMaterial color="#38bdf8" transparent />
          </mesh>
        </group>

        <group ref={asteroidsRef}>
          {asteroids.map((a, idx) => (
            <mesh key={idx} position={[a.x, a.y, a.z]} scale={a.scale}>
              <dodecahedronGeometry args={[1, 0]} />
              <meshStandardMaterial color="#334155" transparent roughness={0.92} metalness={0.15} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ================= EARLY DAWN & SUNRISE HORIZON LAYERS ================= */}
      {/* Mountain Horizon Vista (Emerges early as dawn silhouette -> sunlit peaks) */}
      <mesh ref={dayVistaMeshRef} position={[0, 22, -90]} renderOrder={-8}>
        <cylinderGeometry args={[230, 230, 125, 64, 1, true]} />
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

      {/* Rising / Setting Radiant Sun Orb + Soft Atmospheric Corona Bloom */}
      <group ref={sunOrbRef} position={[24, -14, -175]} renderOrder={-7}>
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
          <planeGeometry args={[30, 30]} />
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

      {/* Rolling Valley Grass Terrain + Shimmering Alpine Lake */}
      <mesh
        ref={dayGrassMeshRef}
        geometry={dayGrassGeo}
        position={[0, 0, -110]}
        renderOrder={1}
        receiveShadow
      >
        <meshStandardMaterial
          ref={dayGrassMatRef}
          color="#3f7d3a"
          transparent
          opacity={0}
          depthWrite={false}
          roughness={0.94}
        />
      </mesh>

      <mesh
        ref={waterMeshRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-15, 0.02, -52]}
        renderOrder={1}
        userData={{ isCustomShader: true }}
      >
        <circleGeometry args={[10.5, 48]} />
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
              float r = sin(vUv.x * 32.0 + uTime * 2.2) * cos(vUv.y * 28.0 - uTime * 1.8);
              vec3 deep = vec3(0.03, 0.35, 0.62);
              vec3 sky = vec3(0.45, 0.78, 0.96);
              vec3 col = mix(deep, sky, 0.38 + r * 0.14);
              gl_FragColor = vec4(col, uAlpha);
            }
          `}
        />
      </mesh>

      {/* ================= DAY MODE LIVING FLORA & SKY LIFE ================= */}
      <group ref={dayGroupRef}>
        <group ref={cloudsRef}>
          {clouds.map((cl, idx) => (
            <mesh
              key={idx}
              position={[cl.x, cl.y, cl.z]}
              renderOrder={-4}
              userData={{ baseOpacity: 0.92 }}
            >
              <planeGeometry args={[cl.scaleX, cl.scaleY]} />
              <meshBasicMaterial
                map={textures.cloudTex}
                transparent
                opacity={0.92}
                depthWrite={false}
                fog={false}
              />
            </mesh>
          ))}
        </group>

        {trees.map((tr, i) => (
          <group key={i} position={[tr.x, 0, tr.z]} scale={tr.scale} rotation={[0, tr.rot, 0]}>
            <mesh position={[0, 1.35, 0]} renderOrder={2} castShadow>
              <cylinderGeometry args={[0.13, 0.24, 2.7, 8]} />
              <meshStandardMaterial color="#4a3121" transparent roughness={0.95} />
            </mesh>
            {[
              [0, 3.05, 0, 3.1, textures.leafDarkTex],
              [-0.45, 2.55, 0.25, 2.35, textures.leafMidTex],
              [0.45, 2.65, -0.2, 2.25, textures.leafMidTex],
              [0, 3.85, 0.1, 2.45, textures.leafMidTex],
            ].map(([lx, ly, lz, ls, ltex], k) => (
              <mesh key={k} position={[lx, ly, lz]} rotation={[0, k * 0.9, 0]} renderOrder={2}>
                <planeGeometry args={[ls, ls]} />
                <meshStandardMaterial
                  map={ltex}
                  transparent
                  alphaTest={0.22}
                  depthWrite={false}
                  roughness={0.9}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}
            <mesh position={[0.75, 0.14, 0.45]} renderOrder={2}>
              <dodecahedronGeometry args={[0.14, 0]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#f472b6" : "#facc15"} transparent roughness={0.75} />
            </mesh>
          </group>
        ))}

        <group ref={birdsRef}>
          {Array.from({ length: 8 }).map((_, i) => (
            <group key={i} position={[0, 11, -18 - i * 16]}>
              <mesh position={[-0.22, 0, 0]} rotation={[0, 0, 0.25]}>
                <boxGeometry args={[0.45, 0.04, 0.16]} />
                <meshStandardMaterial color="#1e293b" transparent />
              </mesh>
              <mesh position={[0.22, 0, 0]} rotation={[0, 0, -0.25]}>
                <boxGeometry args={[0.45, 0.04, 0.16]} />
                <meshStandardMaterial color="#1e293b" transparent />
              </mesh>
            </group>
          ))}
        </group>

        <group ref={butterfliesRef}>
          {natureSpots.map((bf, i) => (
            <mesh key={i} position={[bf.x, bf.y, bf.z]} renderOrder={3}>
              <octahedronGeometry args={[0.13, 0]} />
              <meshBasicMaterial color={bf.color} transparent />
            </mesh>
          ))}
        </group>
      </group>
    </>
  );
}
