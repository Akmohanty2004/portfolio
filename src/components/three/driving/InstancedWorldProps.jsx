import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  HOME_GARAGE,
  PROP_PLACEMENTS,
  ROAD_SAMPLES,
  ROAD_WIDTH,
  WORLD_DESTINATIONS,
  sampleOpenWorldTerrainY,
} from "../../../constants/drivingWorldData";
import { createFoliageCanopyTexture, createPineBoughTexture } from "../realisticAssets";
import {
  createBarkHeightMap,
  createBarkPbrMaps,
  createGrassTuftTexture,
  createPineSprigAlphaTexture,
  createRockHeightMap,
  createRockPbrMaps,
} from "./drivingTextures";
import { applySeasonalShader } from "./seasonalMaterial";
import { applyParallaxOcclusionShader } from "./pbrShaders";

const OAK_TINTS = ["#ffffff", "#e7f6dc", "#d9f0c7", "#eef5cf", "#f0e7be"];
const PINE_TINTS = ["#ffffff", "#d8eadc", "#c8e0cf", "#e3efe0"];
const ROCK_TINTS = ["#8b939c", "#747c85", "#9ca3af", "#7f857b"];
const FLOWER_TINTS = ["#ffffff", "#fef08a", "#fbcfe8", "#dbeafe", "#d9f99d"];

const seeded = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

function createLampPoolTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0.0, "rgba(254, 240, 185, 0.58)");
  g.addColorStop(0.45, "rgba(251, 191, 36, 0.2)");
  g.addColorStop(1.0, "rgba(251, 191, 36, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an organic scalloped drooping alpine spruce whorl (not a flat smooth cone!).
 */
function buildScallopedSpruceTierGeo(radius, height, radialSegs = 22) {
  const geo = new THREE.ConeGeometry(radius, height, radialSegs, 5, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    // Relative height 0 (bottom skirt) .. 1 (apex)
    const hNorm = (y + height * 0.5) / height;
    const branchLobe =
      1 +
      (1 - hNorm) *
        (0.22 * Math.sin(ang * 7 + 0.5) + 0.14 * Math.cos(ang * 11 - 0.8) + 0.08 * Math.sin(ang * 15));
    const droopY = (1 - hNorm) * -0.26 * Math.abs(Math.sin(ang * 7 + 0.5));
    const flare = Math.pow(1 - hNorm * 0.12, 0.8);
    if (r > 0.01) {
      pos.setXYZ(i, x * branchLobe * flare, y + droopY, z * branchLobe * flare);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Multi-lobe organic foliage geometry catching directional sunlight & snow cleanly.
 */
function distToTurnoutSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

function buildCurvedOakTrunkGeo() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.6, 0),
    new THREE.Vector3(0.08, -0.55, -0.05),
    new THREE.Vector3(-0.04, 0.55, 0.06),
    new THREE.Vector3(0.04, 1.55, -0.02),
  ]);
  const geo = new THREE.TubeGeometry(curve, 12, 0.25, 10, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const hNorm = THREE.MathUtils.clamp((y + 1.6) / 3.15, 0, 1);
    const flare = hNorm < 0.25 ? 1 + (0.25 - hNorm) * 2.1 : 1.0 - (hNorm - 0.25) * 0.42;
    const ang = Math.atan2(z, x);
    const rootRib = hNorm < 0.28 ? 1 + (0.28 - hNorm) * 0.72 * Math.pow(Math.abs(Math.sin(ang * 2.5)), 1.6) : 1.0;
    pos.setXYZ(i, x * flare * rootRib, y, z * flare * rootRib);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildOrganicCanopyGeo() {
  const raw = new THREE.IcosahedronGeometry(1.48, 3);
  const geo = mergeVertices(raw);
  raw.dispose();
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      1 +
      0.21 * Math.sin(x * 2.5 + y * 1.9) +
      0.16 * Math.cos(z * 2.8 - y * 2.2) +
      0.11 * Math.sin((x + z) * 3.5) +
      0.06 * Math.cos((x - y + z) * 5.2);
    pos.setXYZ(i, x * n * 1.15, y * n * 0.84, z * n * 1.15);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Photogrammetry-style stratified granite boulder with multi-octave crags,
 * sedimentary ledge shelves, flat weathered base, and baked crevice AO vertex colors.
 */
function buildDisplacedBoulderGeo(detail = 3) {
  const raw = new THREE.IcosahedronGeometry(1.15, detail);
  const geo = mergeVertices(raw);
  raw.dispose();
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const strata = Math.sin(y * 5.2 + x * 1.4) * 0.085;
    const ridgeA = 0.24 * Math.sin(x * 2.7 + 0.7) * Math.cos(z * 2.5 - 0.4);
    const ridgeB = 0.14 * Math.cos(y * 3.6 + x * 2.1 - z * 1.6);
    const micro = 0.055 * Math.sin((x + y + z) * 7.4);
    const crag = 1 + strata + ridgeA + ridgeB + micro;
    const flatBottom = y < -0.1 ? 0.52 : 1.0;
    const nx = x * crag;
    const ny = y * crag * flatBottom;
    const nz = z * crag;
    pos.setXYZ(i, nx, ny, nz);

    // Bake realistic dark crevice AO + slight mossy top patina into vertex color
    const ao = THREE.MathUtils.clamp(0.68 + (crag - 0.82) * 0.85, 0.48, 1.08);
    const mossTop = THREE.MathUtils.smoothstep(ny, 0.35, 0.95) * Math.max(0, Math.sin(nx * 2.4 + nz * 2.1));
    tmpCol.setRGB(ao * (1 - mossTop * 0.14), ao * (1 + mossTop * 0.08), ao * (1 - mossTop * 0.18));
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildStreetlightArmGeo() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 6.35, 0),
    new THREE.Vector3(-0.35, 6.72, 0),
    new THREE.Vector3(-0.92, 6.92, 0),
    new THREE.Vector3(-1.5, 6.9, 0),
  ]);
  return new THREE.TubeGeometry(curve, 12, 0.055, 8, false);
}

/**
 * Photorealistic GPU-Instanced World Props synchronized directly with shared world colliders:
 * - Scalloped drooping Alpine Spruces & Multi-limb Broadleaf Oaks with dynamic seasonal foliage
 *   & top-facing Winter snow-blanket shader accumulation
 * - Craggy granite boulders with mossy bump maps & snow caps
 * - Cobra-head highway LED streetlights + road reflective delineator guideposts
 * - Meadow grass & wildflower tufts
 */
export function InstancedWorldProps({ timeOfDayRef, seasonStateRef, graphicsQuality }) {
  const qualityMult = graphicsQuality === "low" ? 0.55 : graphicsQuality === "medium" ? 0.8 : 1;

  const textures = useMemo(() => {
    const bark = createBarkPbrMaps();
    const barkHeight = createBarkHeightMap();
    const pineCore = createPineBoughTexture();
    const pineSprig = createPineSprigAlphaTexture();
    const canopyCore = createFoliageCanopyTexture("#1b4d26", "#2f7d38", "#6fbf4d", { opaque: true });
    const canopySpray = createFoliageCanopyTexture("#1b4d26", "#31823a", "#78c652", { opaque: false });
    const grassTuft = createGrassTuftTexture();
    const rock = createRockPbrMaps();
    const rockHeight = createRockHeightMap();
    const lampPool = createLampPoolTexture();
    return { bark, barkHeight, pineCore, pineSprig, canopyCore, canopySpray, grassTuft, rock, rockHeight, lampPool };
  }, []);

  const geos = useMemo(
    () => ({
      pineLow: buildScallopedSpruceTierGeo(2.2, 2.75, 24),
      pineMid: buildScallopedSpruceTierGeo(1.68, 2.45, 22),
      pineTop: buildScallopedSpruceTierGeo(1.12, 2.0, 20),
      oakTrunk: buildCurvedOakTrunkGeo(),
      oakCanopy: buildOrganicCanopyGeo(),
      boulder: buildDisplacedBoulderGeo(graphicsQuality === "low" ? 2 : 3),
      lampArm: buildStreetlightArmGeo(),
    }),
    [graphicsQuality]
  );

  const materials = useMemo(() => {
    const pomLayers = graphicsQuality === "low" ? 4 : graphicsQuality === "medium" ? 8 : 12;
    const barkMat =
      graphicsQuality === "low"
        ? applySeasonalShader(
            new THREE.MeshStandardMaterial({
              map: textures.bark.map,
              bumpMap: textures.bark.bumpMap,
              bumpScale: 0.08,
              roughness: 0.94,
            }),
            { kind: "architecture", snowStrength: 0.4, wetStrength: 0.7 }
          )
        : applyParallaxOcclusionShader(
            new THREE.MeshStandardMaterial({
              map: textures.bark.map,
              roughness: 0.92,
              metalness: 0.02,
            }),
            {
              heightMap: textures.barkHeight,
              pomScale: 0.042,
              layers: Math.max(6, pomLayers - 2),
              uvRepeat: [2, 3],
              maxDist: 44,
              normalStrength: 3.6,
              kind: "architecture",
              snowStrength: 0.4,
              wetStrength: 0.72,
            }
          );
    const pineCoreMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({ map: textures.pineCore, roughness: 0.85 }),
      { kind: "foliage", snowStrength: 1.0, wetStrength: 0.65, translucency: true, wind: true }
    );
    const pineSprigMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: textures.pineSprig,
        alphaTest: 0.34,
        side: THREE.DoubleSide,
        roughness: 0.86,
      }),
      { kind: "foliage", snowStrength: 0.95, wetStrength: 0.6, translucency: true, wind: true }
    );
    const oakCanopyMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({ map: textures.canopyCore, roughness: 0.84 }),
      { kind: "foliage", snowStrength: 0.82, wetStrength: 0.6, translucency: true, wind: true }
    );
    const oakSprayMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: textures.canopySpray,
        alphaTest: 0.36,
        side: THREE.DoubleSide,
        roughness: 0.84,
      }),
      { kind: "foliage", snowStrength: 0.86, wetStrength: 0.55, translucency: true, wind: true }
    );
    const rockMat =
      graphicsQuality === "low"
        ? applySeasonalShader(
            new THREE.MeshStandardMaterial({
              map: textures.rock.map,
              bumpMap: textures.rock.bumpMap,
              bumpScale: 0.14,
              vertexColors: true,
              roughness: 0.9,
              metalness: 0.05,
            }),
            { kind: "architecture", snowStrength: 1.0, wetStrength: 0.74 }
          )
        : applyParallaxOcclusionShader(
            new THREE.MeshStandardMaterial({
              map: textures.rock.map,
              vertexColors: true,
              roughness: 0.88,
              metalness: 0.05,
            }),
            {
              heightMap: textures.rockHeight,
              pomScale: 0.058,
              layers: pomLayers,
              uvRepeat: [1.5, 1.5],
              maxDist: 62,
              normalStrength: 4.1,
              kind: "architecture",
              snowStrength: 1.0,
              wetStrength: 0.74,
            }
          );
    const lampBaseMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.85 }),
      { kind: "architecture", snowStrength: 0.85, wetStrength: 0.6 }
    );
    const lampHousingMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({ color: "#1e293b", metalness: 0.78, roughness: 0.25 }),
      { kind: "architecture", snowStrength: 0.9, wetStrength: 0.6 }
    );
    const tuftMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: textures.grassTuft,
        alphaTest: 0.35,
        roughness: 0.88,
        side: THREE.DoubleSide,
      }),
      { kind: "foliage", snowStrength: 0.95, wetStrength: 0.5 }
    );
    return {
      barkMat,
      pineCoreMat,
      pineSprigMat,
      oakCanopyMat,
      oakSprayMat,
      rockMat,
      lampBaseMat,
      lampHousingMat,
      tuftMat,
    };
  }, [textures, graphicsQuality]);

  // Build roadside reflective delineator guideposts + meadow grass/wildflower tuft placements
  const placements = useMemo(() => {
    const guidePosts = [];
    const step = 4;
    const isOnTurnout = (px, pz) => {
      if (
        distToTurnoutSeg(
          px,
          pz,
          HOME_GARAGE.roadPoint[0],
          HOME_GARAGE.roadPoint[1],
          HOME_GARAGE.garageParkPos[0],
          HOME_GARAGE.garageParkPos[2]
        ) < 9.5
      ) {
        return true;
      }
      return WORLD_DESTINATIONS.some(
        (d) =>
          distToTurnoutSeg(
            px,
            pz,
            d.roadPoint[0],
            d.roadPoint[1],
            d.stopPos[0],
            d.stopPos[2]
          ) < 9.2
      );
    };
    for (let i = 0; i < ROAD_SAMPLES.length; i += step) {
      const s = ROAD_SAMPLES[i];
      const sideX = -s.tz;
      const sideZ = s.tx;
      const offset = ROAD_WIDTH * 0.5 + 1.15;
      if (i % 8 === 0) {
        const px = s.x + sideX * offset;
        const pz = s.z + sideZ * offset;
        if (!isOnTurnout(px, pz)) {
          guidePosts.push({ x: px, z: pz, yaw: Math.atan2(s.tx, s.tz) });
        }
      }
      const ox = s.x - sideX * offset;
      const oz = s.z - sideZ * offset;
      if (!isOnTurnout(ox, oz)) {
        guidePosts.push({ x: ox, z: oz, yaw: Math.atan2(s.tx, s.tz) + Math.PI });
      }
    }

    const tuftCount = Math.round(280 * qualityMult);
    const tufts = [];
    for (let i = 0; i < tuftCount; i++) {
      const base =
        i % 2 === 0
          ? PROP_PLACEMENTS.oaks[i % Math.max(1, PROP_PLACEMENTS.oaks.length)]
          : PROP_PLACEMENTS.pines[i % Math.max(1, PROP_PLACEMENTS.pines.length)];
      if (!base) continue;
      const ang = seeded(i * 11 + 3) * Math.PI * 2;
      const dist = 2.4 + seeded(i * 13 + 7) * 5.2;
      const x = base.x + Math.cos(ang) * dist;
      const z = base.z + Math.sin(ang) * dist;
      const y = sampleOpenWorldTerrainY(x, z);
      tufts.push({
        x,
        y,
        z,
        scale: 0.65 + seeded(i * 17 + 1) * 0.75,
        rot: seeded(i * 19 + 5) * Math.PI * 2,
      });
    }

    return {
      pines: PROP_PLACEMENTS.pines.slice(0, Math.round(PROP_PLACEMENTS.pines.length * qualityMult)),
      oaks: PROP_PLACEMENTS.oaks.slice(0, Math.round(PROP_PLACEMENTS.oaks.length * qualityMult)),
      boulders: PROP_PLACEMENTS.boulders.slice(
        0,
        Math.round(PROP_PLACEMENTS.boulders.length * qualityMult)
      ),
      lamps: PROP_PLACEMENTS.lamps,
      studs: PROP_PLACEMENTS.studs,
      guidePosts,
      tufts,
    };
  }, [qualityMult]);

  useEffect(() => {
    return () => {
      textures.bark.map.dispose();
      textures.bark.bumpMap.dispose();
      textures.barkHeight.dispose();
      textures.pineCore.dispose();
      textures.pineSprig.dispose();
      textures.canopyCore.dispose();
      textures.canopySpray.dispose();
      textures.grassTuft.dispose();
      textures.rock.map.dispose();
      textures.rock.bumpMap.dispose();
      textures.rockHeight.dispose();
      textures.lampPool.dispose();
      Object.values(geos).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [textures, geos, materials]);

  const pineTrunkRef = useRef(null);
  const pineLowRef = useRef(null);
  const pineMidRef = useRef(null);
  const pineTopRef = useRef(null);
  const pineBoughARef = useRef(null);
  const pineBoughBRef = useRef(null);

  const oakTrunkRef = useRef(null);
  const oakRootRef = useRef(null);
  const oakBranchLRef = useRef(null);
  const oakBranchRRef = useRef(null);
  const oakCrownLowRef = useRef(null);
  const oakCrownTopRef = useRef(null);
  const oakCrownSideRef = useRef(null);
  const oakSprayARef = useRef(null);
  const oakSprayBRef = useRef(null);

  const boulderRef = useRef(null);
  const tuftRef = useRef(null);

  const lampBaseRef = useRef(null);
  const lampPoleRef = useRef(null);
  const lampArmRef = useRef(null);
  const lampHousingRef = useRef(null);
  const lampBulbRef = useRef(null);
  const lampPoolRef = useRef(null);
  const lampBulbMatRef = useRef(null);
  const lampPoolMatRef = useRef(null);
  const studRef = useRef(null);
  const guidePostRef = useRef(null);
  const guideReflectorRef = useRef(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    // 1. Scalloped Drooping Alpine Spruce / Pine Trees
    dummy.rotation.order = "XYZ";
    placements.pines.forEach((p, idx) => {
      col.set(PINE_TINTS[idx % PINE_TINTS.length]);

      dummy.position.set(p.x, p.y + 1.9 * p.scale, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      pineTrunkRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, p.y + 2.7 * p.scale, p.z);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      pineLowRef.current?.setMatrixAt(idx, dummy.matrix);
      pineLowRef.current?.setColorAt(idx, col);

      dummy.position.set(p.x, p.y + 4.28 * p.scale, p.z);
      dummy.rotation.set(0, p.rot + 0.72, 0);
      dummy.updateMatrix();
      pineMidRef.current?.setMatrixAt(idx, dummy.matrix);
      pineMidRef.current?.setColorAt(idx, col);

      dummy.position.set(p.x, p.y + 5.75 * p.scale, p.z);
      dummy.rotation.set(0, p.rot + 1.45, 0);
      dummy.updateMatrix();
      pineTopRef.current?.setMatrixAt(idx, dummy.matrix);
      pineTopRef.current?.setColorAt(idx, col);

      dummy.position.set(p.x, p.y + 2.35 * p.scale, p.z);
      dummy.rotation.set(-Math.PI / 2 + 0.08, 0, p.rot);
      dummy.scale.setScalar(p.scale * 4.5);
      dummy.updateMatrix();
      pineBoughARef.current?.setMatrixAt(idx, dummy.matrix);
      pineBoughARef.current?.setColorAt(idx, col);

      dummy.position.set(p.x, p.y + 3.92 * p.scale, p.z);
      dummy.rotation.set(-Math.PI / 2 - 0.06, 0, p.rot + 0.9);
      dummy.scale.setScalar(p.scale * 3.4);
      dummy.updateMatrix();
      pineBoughBRef.current?.setMatrixAt(idx, dummy.matrix);
      pineBoughBRef.current?.setColorAt(idx, col);
    });
    [pineTrunkRef, pineLowRef, pineMidRef, pineTopRef, pineBoughARef, pineBoughBRef].forEach((r) => {
      if (r.current) {
        r.current.instanceMatrix.needsUpdate = true;
        if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
      }
    });

    // 2. Multi-Limb Organic Broadleaf Oaks (3 asymmetrical canopy clusters + botanical sprays)
    dummy.rotation.order = "YXZ";
    placements.oaks.forEach((o, idx) => {
      col.set(OAK_TINTS[idx % OAK_TINTS.length]);
      const cosR = Math.cos(o.rot);
      const sinR = Math.sin(o.rot);

      dummy.position.set(o.x, o.y + 0.35 * o.scale, o.z);
      dummy.rotation.set(0, o.rot, 0);
      dummy.scale.setScalar(o.scale);
      dummy.updateMatrix();
      oakRootRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(o.x, o.y + 1.65 * o.scale, o.z);
      dummy.rotation.set(0.04, o.rot, -0.03);
      dummy.scale.setScalar(o.scale);
      dummy.updateMatrix();
      oakTrunkRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(o.x + cosR * 0.55 * o.scale, o.y + 2.9 * o.scale, o.z - sinR * 0.55 * o.scale);
      dummy.rotation.set(0.18, o.rot, -0.52);
      dummy.scale.setScalar(o.scale);
      dummy.updateMatrix();
      oakBranchLRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(o.x - cosR * 0.52 * o.scale, o.y + 3.05 * o.scale, o.z + sinR * 0.52 * o.scale);
      dummy.rotation.set(-0.18, o.rot, 0.5);
      dummy.scale.setScalar(o.scale);
      dummy.updateMatrix();
      oakBranchRRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(o.x - cosR * 0.42 * o.scale, o.y + 3.68 * o.scale, o.z + sinR * 0.42 * o.scale);
      dummy.rotation.set(0.1, o.rot, 0);
      dummy.scale.setScalar(o.scale * 1.15);
      dummy.updateMatrix();
      oakCrownLowRef.current?.setMatrixAt(idx, dummy.matrix);
      oakCrownLowRef.current?.setColorAt(idx, col);

      dummy.position.set(o.x + cosR * 0.48 * o.scale, o.y + 4.38 * o.scale, o.z - sinR * 0.48 * o.scale);
      dummy.rotation.set(-0.1, o.rot + 1.2, 0.08);
      dummy.scale.setScalar(o.scale * 1.02);
      dummy.updateMatrix();
      oakCrownTopRef.current?.setMatrixAt(idx, dummy.matrix);
      oakCrownTopRef.current?.setColorAt(idx, col);

      dummy.position.set(o.x + sinR * 0.65 * o.scale, o.y + 3.85 * o.scale, o.z + cosR * 0.65 * o.scale);
      dummy.rotation.set(0.14, o.rot + 2.3, -0.09);
      dummy.scale.setScalar(o.scale * 0.88);
      dummy.updateMatrix();
      oakCrownSideRef.current?.setMatrixAt(idx, dummy.matrix);
      oakCrownSideRef.current?.setColorAt(idx, col);

      dummy.position.set(o.x, o.y + 4.2 * o.scale, o.z);
      dummy.rotation.set(0, o.rot + 0.35, 0);
      dummy.scale.setScalar(o.scale * 5.4);
      dummy.updateMatrix();
      oakSprayARef.current?.setMatrixAt(idx, dummy.matrix);
      oakSprayARef.current?.setColorAt(idx, col);

      dummy.position.set(o.x, o.y + 4.2 * o.scale, o.z);
      dummy.rotation.set(0, o.rot + 1.92, 0);
      dummy.scale.setScalar(o.scale * 5.2);
      dummy.updateMatrix();
      oakSprayBRef.current?.setMatrixAt(idx, dummy.matrix);
      oakSprayBRef.current?.setColorAt(idx, col);
    });
    [
      oakRootRef,
      oakTrunkRef,
      oakBranchLRef,
      oakBranchRRef,
      oakCrownLowRef,
      oakCrownTopRef,
      oakCrownSideRef,
      oakSprayARef,
      oakSprayBRef,
    ].forEach((r) => {
      if (r.current) {
        r.current.instanceMatrix.needsUpdate = true;
        if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
      }
    });

    // 3. Sculpted Quarry Boulders
    dummy.rotation.order = "XYZ";
    placements.boulders.forEach((b, idx) => {
      col.set(ROCK_TINTS[idx % ROCK_TINTS.length]);
      dummy.position.set(b.x, b.y + 0.1 * b.scale, b.z);
      dummy.rotation.set(b.rot * 0.25, b.rot, b.rot * 0.15);
      dummy.scale.set(b.scale * 1.28, b.scale * 0.78, b.scale * 1.05);
      dummy.updateMatrix();
      boulderRef.current?.setMatrixAt(idx, dummy.matrix);
      boulderRef.current?.setColorAt(idx, col);
    });
    if (boulderRef.current) {
      boulderRef.current.instanceMatrix.needsUpdate = true;
      if (boulderRef.current.instanceColor) boulderRef.current.instanceColor.needsUpdate = true;
    }

    // 4. Unified Cobra-Head Streetlights
    placements.lamps.forEach((l, idx) => {
      dummy.rotation.set(0, l.yaw, 0);
      dummy.scale.setScalar(1);

      dummy.position.set(l.x, 0.24, l.z);
      dummy.updateMatrix();
      lampBaseRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(l.x, 3.3, l.z);
      dummy.updateMatrix();
      lampPoleRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(l.x, 0, l.z);
      dummy.updateMatrix();
      lampArmRef.current?.setMatrixAt(idx, dummy.matrix);

      const cosY = Math.cos(l.yaw);
      const sinY = Math.sin(l.yaw);
      const headX = l.x - cosY * 1.68;
      const headZ = l.z + sinY * 1.68;

      dummy.position.set(headX, 6.9, headZ);
      dummy.updateMatrix();
      lampHousingRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(headX, 6.79, headZ);
      dummy.updateMatrix();
      lampBulbRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(headX, 0.08, headZ);
      dummy.rotation.set(-Math.PI / 2, 0, l.yaw);
      dummy.updateMatrix();
      lampPoolRef.current?.setMatrixAt(idx, dummy.matrix);
    });
    [lampBaseRef, lampPoleRef, lampArmRef, lampHousingRef, lampBulbRef, lampPoolRef].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true;
    });

    // 5. Highway Amber Reflector Studs
    placements.studs.forEach((s, idx) => {
      dummy.position.set(s.x, 0.062, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      studRef.current?.setMatrixAt(idx, dummy.matrix);
    });
    if (studRef.current) studRef.current.instanceMatrix.needsUpdate = true;

    // 6. Roadside Reflective Delineator Guideposts
    placements.guidePosts.forEach((g, idx) => {
      const py = sampleOpenWorldTerrainY(g.x, g.z);
      dummy.position.set(g.x, py + 0.42, g.z);
      dummy.rotation.set(0, g.yaw, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      guidePostRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(g.x, py + 0.72, g.z);
      dummy.updateMatrix();
      guideReflectorRef.current?.setMatrixAt(idx, dummy.matrix);
    });
    if (guidePostRef.current) guidePostRef.current.instanceMatrix.needsUpdate = true;
    if (guideReflectorRef.current) guideReflectorRef.current.instanceMatrix.needsUpdate = true;

    // 7. Meadow Wildflower & Grass Tufts
    placements.tufts.forEach((tf, idx) => {
      col.set(FLOWER_TINTS[idx % FLOWER_TINTS.length]);
      dummy.position.set(tf.x, tf.y + 0.24 * tf.scale, tf.z);
      dummy.rotation.set(0, tf.rot, 0);
      dummy.scale.set(tf.scale, tf.scale, tf.scale);
      dummy.updateMatrix();
      tuftRef.current?.setMatrixAt(idx, dummy.matrix);
      tuftRef.current?.setColorAt(idx, col);
    });
    if (tuftRef.current) {
      tuftRef.current.instanceMatrix.needsUpdate = true;
      if (tuftRef.current.instanceColor) tuftRef.current.instanceColor.needsUpdate = true;
    }
  }, [placements]);

  useFrame(() => {
    const tod = timeOfDayRef?.current ?? 0.2;
    const rain = seasonStateRef?.current?.rain || 0;
    const snow = seasonStateRef?.current?.snow || 0;
    const duskFactor = THREE.MathUtils.clamp(
      THREE.MathUtils.smoothstep(tod, 0.45, 0.85) + rain * 0.65 + snow * 0.3,
      0,
      1
    );
    if (lampBulbMatRef.current) {
      lampBulbMatRef.current.emissiveIntensity = 0.45 + duskFactor * 4.4;
    }
    if (lampPoolMatRef.current) {
      lampPoolMatRef.current.opacity = 0.04 + duskFactor * 0.5;
    }
  });

  return (
    <group>
      {/* Realistic Scalloped Drooping Alpine Spruce / Pine Trees */}
      {placements.pines.length > 0 && (
        <group>
          <instancedMesh
            ref={pineTrunkRef}
            args={[null, null, placements.pines.length]}
            material={materials.barkMat}
            castShadow
          >
            <cylinderGeometry args={[0.14, 0.34, 4.0, 9]} />
          </instancedMesh>
          <instancedMesh
            ref={pineLowRef}
            args={[geos.pineLow, null, placements.pines.length]}
            material={materials.pineCoreMat}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={pineMidRef}
            args={[geos.pineMid, null, placements.pines.length]}
            material={materials.pineCoreMat}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={pineTopRef}
            args={[geos.pineTop, null, placements.pines.length]}
            material={materials.pineCoreMat}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={pineBoughARef}
            args={[null, null, placements.pines.length]}
            material={materials.pineSprigMat}
          >
            <planeGeometry args={[1, 1]} />
          </instancedMesh>
          <instancedMesh
            ref={pineBoughBRef}
            args={[null, null, placements.pines.length]}
            material={materials.pineSprigMat}
          >
            <planeGeometry args={[1, 1]} />
          </instancedMesh>
        </group>
      )}

      {/* Multi-Limb Sculpted Broadleaf Oaks + 3 Organic Canopy Clusters & Botanical Sprays */}
      {placements.oaks.length > 0 && (
        <group>
          <instancedMesh
            ref={oakRootRef}
            args={[null, null, placements.oaks.length]}
            material={materials.barkMat}
            receiveShadow
          >
            <cylinderGeometry args={[0.28, 0.52, 0.72, 9]} />
          </instancedMesh>
          <instancedMesh
            ref={oakTrunkRef}
            args={[geos.oakTrunk, null, placements.oaks.length]}
            material={materials.barkMat}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={oakBranchLRef}
            args={[null, null, placements.oaks.length]}
            material={materials.barkMat}
            castShadow
          >
            <cylinderGeometry args={[0.07, 0.14, 1.8, 7]} />
          </instancedMesh>
          <instancedMesh
            ref={oakBranchRRef}
            args={[null, null, placements.oaks.length]}
            material={materials.barkMat}
            castShadow
          >
            <cylinderGeometry args={[0.07, 0.14, 1.8, 7]} />
          </instancedMesh>
          <instancedMesh
            ref={oakCrownLowRef}
            args={[geos.oakCanopy, null, placements.oaks.length]}
            material={materials.oakCanopyMat}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={oakCrownTopRef}
            args={[geos.oakCanopy, null, placements.oaks.length]}
            material={materials.oakCanopyMat}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={oakCrownSideRef}
            args={[geos.oakCanopy, null, placements.oaks.length]}
            material={materials.oakCanopyMat}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={oakSprayARef}
            args={[null, null, placements.oaks.length]}
            material={materials.oakSprayMat}
          >
            <planeGeometry args={[1, 1]} />
          </instancedMesh>
          <instancedMesh
            ref={oakSprayBRef}
            args={[null, null, placements.oaks.length]}
            material={materials.oakSprayMat}
          >
            <planeGeometry args={[1, 1]} />
          </instancedMesh>
        </group>
      )}

      {/* Craggy Displaced Granite Boulders with Bump Maps & Snow Caps */}
      {placements.boulders.length > 0 && (
        <instancedMesh
          ref={boulderRef}
          args={[geos.boulder, null, placements.boulders.length]}
          material={materials.rockMat}
          castShadow
          receiveShadow
        />
      )}

      {/* Meadow Grass Blade Tuft Cards */}
      {placements.tufts.length > 0 && (
        <instancedMesh
          ref={tuftRef}
          args={[null, null, placements.tufts.length]}
          material={materials.tuftMat}
          receiveShadow
        >
          <planeGeometry args={[0.92, 0.65]} />
        </instancedMesh>
      )}

      {/* Cobra-Head Highway Streetlights with Snow-Capped Hoods & Evening Road Glow Pools */}
      <instancedMesh
        ref={lampBaseRef}
        args={[null, null, placements.lamps.length]}
        material={materials.lampBaseMat}
        receiveShadow
        castShadow
      >
        <cylinderGeometry args={[0.24, 0.3, 0.5, 8]} />
      </instancedMesh>
      <instancedMesh ref={lampPoleRef} args={[null, null, placements.lamps.length]} castShadow>
        <cylinderGeometry args={[0.065, 0.125, 6.2, 10]} />
        <meshStandardMaterial color="#27313d" metalness={0.82} roughness={0.28} />
      </instancedMesh>
      <instancedMesh ref={lampArmRef} args={[geos.lampArm, null, placements.lamps.length]} castShadow>
        <meshStandardMaterial color="#27313d" metalness={0.82} roughness={0.28} />
      </instancedMesh>
      <instancedMesh
        ref={lampHousingRef}
        args={[null, null, placements.lamps.length]}
        material={materials.lampHousingMat}
        castShadow
      >
        <boxGeometry args={[0.92, 0.14, 0.42]} />
      </instancedMesh>
      <instancedMesh ref={lampBulbRef} args={[null, null, placements.lamps.length]}>
        <boxGeometry args={[0.72, 0.06, 0.32]} />
        <meshStandardMaterial
          ref={lampBulbMatRef}
          color="#fef3c7"
          emissive="#fbbf24"
          emissiveIntensity={0.45}
          roughness={0.18}
        />
      </instancedMesh>
      <instancedMesh ref={lampPoolRef} args={[null, null, placements.lamps.length]}>
        <planeGeometry args={[12.5, 12.5]} />
        <meshBasicMaterial
          ref={lampPoolMatRef}
          map={textures.lampPool}
          transparent
          opacity={0.04}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>

      {/* Cat-Eye Reflective Road Studs */}
      <instancedMesh ref={studRef} args={[null, null, placements.studs.length]}>
        <boxGeometry args={[0.16, 0.045, 0.24]} />
        <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.0} />
      </instancedMesh>

      {/* Scenic Parkway Reflective Delineator Guideposts */}
      {placements.guidePosts.length > 0 && (
        <>
          <instancedMesh ref={guidePostRef} args={[null, null, placements.guidePosts.length]} castShadow>
            <boxGeometry args={[0.11, 0.85, 0.05]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.62} />
          </instancedMesh>
          <instancedMesh ref={guideReflectorRef} args={[null, null, placements.guidePosts.length]}>
            <boxGeometry args={[0.09, 0.14, 0.065]} />
            <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.1} />
          </instancedMesh>
        </>
      )}
    </group>
  );
}
