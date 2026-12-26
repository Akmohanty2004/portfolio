import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  ROAD_LENGTH_METERS,
  ROAD_WIDTH,
  WORLD_DESTINATIONS,
  distanceToRoad,
  getRoadCurve,
  sampleOpenWorldTerrainY,
} from "../../../constants/drivingWorldData";
import {
  createAsphaltHeightMap,
  createAsphaltTextures,
  createGrassPbrMaps,
  createPaverHeightMap,
  createPlazaPaverPbrMaps,
  createStuccoPbrMaps,
  createWaterNormalMap,
} from "./drivingTextures";
import { SEASON_UNIFORMS, applySeasonalShader } from "./seasonalMaterial";
import { applyParallaxOcclusionShader } from "./pbrShaders";

const SKY_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// Volumetric procedural Rayleigh/Mie sky dome + animated drifting FBM cloud decks
const SKY_FRAG = `
  varying vec3 vWorldPos;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunGlow;
  uniform vec3 uCloudLight;
  uniform vec3 uCloudShade;
  uniform float uOvercast;
  uniform float uTime;

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float vNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * vNoise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldPos - cameraPosition);
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 sunD = normalize(uSunDir);

    // Atmospheric sky scattering gradient
    vec3 skyCol = mix(uHorizon, uZenith, pow(max(h, 0.0001), 0.52));

    // Warm horizon Mie glow & crisp solar corona
    float sunAmt = max(dot(dir, sunD), 0.0);
    float horizonGlow = pow(max(1.0 - h, 0.0001), 4.0) * 0.28;
    skyCol += uSunGlow * (pow(max(sunAmt, 0.0001), 6.0) * (0.42 - uOvercast * 0.28) + horizonGlow * 0.42);
    skyCol += vec3(1.0, 0.97, 0.88) * smoothstep(0.9968, 0.9994, sunAmt) * (1.25 - uOvercast * 0.98);

    // Projected volumetric cloud dome (dense overcast blanket during rain/winter, wispy cumulus otherwise)
    if (dir.y > 0.015) {
      vec2 cuv = dir.xz / (dir.y + 0.19) * 1.45;
      vec2 driftA = vec2(uTime * 0.014, uTime * 0.004);
      vec2 driftB = vec2(uTime * 0.008, -uTime * 0.003);

      float cBase = fbm(cuv * 1.15 + driftA);
      float cDetail = fbm(cuv * 2.65 + driftB);
      float cloudField = cBase * 0.68 + cDetail * 0.32;

      float coverage = mix(0.49, 0.24, uOvercast);
      float cloudAlpha = smoothstep(coverage, coverage + mix(0.32, 0.44, uOvercast), cloudField);
      cloudAlpha *= smoothstep(0.015, 0.16, dir.y); // Soft horizon dissolve

      // Self-shadowing offset toward sun direction for sunlit puff tops & shaded undersides
      vec2 sunStep = sunD.xz * 0.22;
      float cLitSample = fbm((cuv + sunStep) * 1.15 + driftA);
      float lightFactor = clamp(0.55 + (cloudField - cLitSample) * 1.9 + pow(max(sunAmt, 0.0001), 3.0) * 0.35, 0.0, 1.0);
      vec3 cloudCol = mix(uCloudShade, uCloudLight, lightFactor);

      // Subtle silver-lining glow around sun through cloud edges
      cloudCol += uSunGlow * pow(max(sunAmt, 0.0001), 5.0) * (1.0 - cloudAlpha * 0.5) * (0.28 - uOvercast * 0.14);

      skyCol = mix(skyCol, cloudCol, cloudAlpha * mix(0.86, 0.96, uOvercast));
    }

    // Subtle lower horizon bounce blend to eliminate hard line behind valleys
    float belowMask = smoothstep(0.02, -0.06, dir.y);
    skyCol = mix(skyCol, uHorizon * 0.92, belowMask);

    gl_FragColor = vec4(skyCol, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function buildRoadGeometry(curve, segments, width, yOffset, uRepeat) {
  const halfW = width / 2;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t % 1);
    const tan = curve.getTangentAt(t % 1).normalize();
    const sideX = -tan.z;
    const sideZ = tan.x;

    positions.push(pt.x + sideX * halfW, yOffset, pt.z + sideZ * halfW);
    positions.push(pt.x - sideX * halfW, yOffset, pt.z - sideZ * halfW);
    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, t * uRepeat, 1, t * uRepeat);

    if (i < segments) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function buildSlopedShoulderGeometry(
  curve,
  segments,
  innerHalfW,
  outerHalfW,
  innerY,
  outerY,
  uRepeat = 140
) {
  const positions = [];
  const uvs = [];
  const indices = [];

  [-1, 1].forEach((sideSign, sIdx) => {
    const baseVert = sIdx * (segments + 1) * 2;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const pt = curve.getPointAt(t % 1);
      const tan = curve.getTangentAt(t % 1).normalize();
      const sideX = -tan.z * sideSign;
      const sideZ = tan.x * sideSign;

      positions.push(pt.x + sideX * innerHalfW, innerY, pt.z + sideZ * innerHalfW);
      positions.push(pt.x + sideX * outerHalfW, outerY, pt.z + sideZ * outerHalfW);
      uvs.push(0, t * uRepeat, 1, t * uRepeat);

      if (i < segments) {
        const a = baseVert + i * 2;
        const b = baseVert + i * 2 + 1;
        const c = baseVert + (i + 1) * 2;
        const d = baseVert + (i + 1) * 2 + 1;
        if (sideSign === 1) {
          indices.push(a, b, c, b, d, c);
        } else {
          indices.push(a, c, b, b, c, d);
        }
      }
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const SEASON_PALETTES = {
  spring: {
    zenith: new THREE.Color("#226bc4"),
    horizon: new THREE.Color("#c5e4f8"),
    sunGlow: new THREE.Color("#fff1bd"),
    cloudLight: new THREE.Color("#ffffff"),
    cloudShade: new THREE.Color("#b4c9de"),
    fog: new THREE.Color("#cbe3f4"),
    lake: new THREE.Color("#198bb8"),
  },
  summer: {
    zenith: new THREE.Color("#2c5899"),
    horizon: new THREE.Color("#f5c799"),
    sunGlow: new THREE.Color("#ffe0a1"),
    cloudLight: new THREE.Color("#fff5e6"),
    cloudShade: new THREE.Color("#d0b69d"),
    fog: new THREE.Color("#ebd2b8"),
    lake: new THREE.Color("#1592ad"),
  },
  rain: {
    zenith: new THREE.Color("#334459"),
    horizon: new THREE.Color("#7f8fa2"),
    sunGlow: new THREE.Color("#cbd5e1"),
    cloudLight: new THREE.Color("#9aa8b8"),
    cloudShade: new THREE.Color("#3d4c5e"),
    fog: new THREE.Color("#768699"),
    lake: new THREE.Color("#3f6a82"),
  },
  winter: {
    zenith: new THREE.Color("#3c5a7e"),
    horizon: new THREE.Color("#dae4ef"),
    sunGlow: new THREE.Color("#f4f6fa"),
    cloudLight: new THREE.Color("#f5f8fc"),
    cloudShade: new THREE.Color("#9db0c6"),
    fog: new THREE.Color("#d5e0ec"),
    lake: new THREE.Color("#5c7d96"),
  },
};

/**
 * Open-World Environment Terrain, Wet-Reflective Puddle Roadway, Normal-Mapped Lake,
 * Winter Shore Ice, Distant Peaks & Volumetric Animated Cloud Sky Dome.
 */
export function OpenWorldTerrain({ seasonStateRef, graphicsQuality }) {
  const fogRef = useRef(null);
  const lakeRef = useRef(null);
  const iceRimMatRef = useRef(null);
  const skyMatRef = useRef(null);
  const asphaltMatRef = useRef(null);
  const waterNormalRef = useRef(null);

  const skyUniforms = useMemo(
    () => ({
      uZenith: { value: SEASON_PALETTES.spring.zenith.clone() },
      uHorizon: { value: SEASON_PALETTES.spring.horizon.clone() },
      uSunDir: { value: new THREE.Vector3(0.45, 0.52, -0.76).normalize() },
      uSunGlow: { value: SEASON_PALETTES.spring.sunGlow.clone() },
      uCloudLight: { value: SEASON_PALETTES.spring.cloudLight.clone() },
      uCloudShade: { value: SEASON_PALETTES.spring.cloudShade.clone() },
      uOvercast: { value: 0 },
      uTime: { value: 0 },
    }),
    []
  );

  const textures = useMemo(() => {
    const asphalt = createAsphaltTextures();
    const repeatLen = ROAD_LENGTH_METERS / 10;
    asphalt.map.repeat.set(1, repeatLen);
    asphalt.bumpMap.repeat.set(1, repeatLen);
    asphalt.roughnessMap.repeat.set(1, repeatLen);
    const asphaltHeight = createAsphaltHeightMap();

    const grass = createGrassPbrMaps(76);
    const paver = createPlazaPaverPbrMaps(6);
    const paverHeight = createPaverHeightMap(6);
    const concrete = createStuccoPbrMaps("#9aa1a9", 1);
    const waterNormal = createWaterNormalMap(8);

    return { asphalt, asphaltHeight, grass, paver, paverHeight, concrete, waterNormal, repeatLen };
  }, []);

  const materials = useMemo(() => {
    const pomLayers = graphicsQuality === "low" ? 4 : graphicsQuality === "medium" ? 8 : 12;
    const terrainMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: textures.grass.map,
        bumpMap: textures.grass.bumpMap,
        bumpScale: 0.16,
        vertexColors: true,
        roughness: 0.9,
        metalness: 0.02,
      }),
      { kind: "terrain", snowStrength: 1.0, wetStrength: 0.65, translucency: false, wind: false }
    );

    const asphaltMat =
      graphicsQuality === "low"
        ? applySeasonalShader(
            new THREE.MeshStandardMaterial({
              map: textures.asphalt.map,
              bumpMap: textures.asphalt.bumpMap,
              bumpScale: 0.016,
              roughnessMap: textures.asphalt.roughnessMap,
              roughness: 0.78,
              metalness: 0.08,
              envMapIntensity: 1.55,
            }),
            { kind: "road", snowStrength: 0.96, wetStrength: 0.88, translucency: false, wind: false }
          )
        : applyParallaxOcclusionShader(
            new THREE.MeshStandardMaterial({
              map: textures.asphalt.map,
              roughnessMap: textures.asphalt.roughnessMap,
              roughness: 0.76,
              metalness: 0.08,
              envMapIntensity: 1.65,
            }),
            {
              heightMap: textures.asphaltHeight,
              pomScale: 0.005,
              layers: Math.max(5, pomLayers - 3),
              uvRepeat: [1, textures.repeatLen],
              maxDist: 36,
              normalStrength: 0.85,
              kind: "road",
              snowStrength: 0.96,
              wetStrength: 0.88,
            }
          );

    const shoulderMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        color: "#6b727a",
        bumpMap: textures.concrete.bumpMap,
        bumpScale: 0.04,
        roughness: 0.94,
        metalness: 0.02,
      }),
      { kind: "architecture", snowStrength: 1.0, wetStrength: 0.65, translucency: false, wind: false }
    );

    const curbMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: textures.concrete.map,
        bumpMap: textures.concrete.bumpMap,
        bumpScale: 0.03,
        roughness: 0.84,
        metalness: 0.04,
      }),
      { kind: "architecture", snowStrength: 0.95, wetStrength: 0.6, translucency: false, wind: false }
    );

    const paverMat =
      graphicsQuality === "low"
        ? applySeasonalShader(
            new THREE.MeshStandardMaterial({
              map: textures.paver.map,
              bumpMap: textures.paver.bumpMap,
              bumpScale: 0.035,
              roughness: 0.76,
              metalness: 0.05,
            }),
            { kind: "architecture", snowStrength: 0.85, wetStrength: 0.72, translucency: false, wind: false }
          )
        : applyParallaxOcclusionShader(
            new THREE.MeshStandardMaterial({
              map: textures.paver.map,
              roughness: 0.74,
              metalness: 0.05,
              envMapIntensity: 1.35,
            }),
            {
              heightMap: textures.paverHeight,
              pomScale: 0.036,
              layers: pomLayers,
              uvRepeat: [6, 6],
              maxDist: 52,
              normalStrength: 3.9,
              kind: "architecture",
              snowStrength: 0.85,
              wetStrength: 0.72,
            }
          );

    const shoreMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        color: "#7f796d",
        bumpMap: textures.concrete.bumpMap,
        bumpScale: 0.06,
        roughness: 0.95,
      }),
      { kind: "architecture", snowStrength: 0.95, wetStrength: 0.7, translucency: false, wind: false }
    );

    return { terrainMat, asphaltMat, shoulderMat, curbMat, paverMat, shoreMat };
  }, [textures, graphicsQuality]);

  const geometries = useMemo(() => {
    const curve = getRoadCurve();
    const segs = 480;
    const halfW = ROAD_WIDTH / 2;
    const repeatLen = ROAD_LENGTH_METERS / 10;
    const curbRepeat = ROAD_LENGTH_METERS / 4;
    const asphaltGeo = buildRoadGeometry(curve, segs, ROAD_WIDTH, 0.048, repeatLen);
    const curbGeo = buildSlopedShoulderGeometry(
      curve,
      segs,
      halfW - 0.05,
      halfW + 0.44,
      0.055,
      0.04,
      curbRepeat
    );
    const shoulderGeo = buildSlopedShoulderGeometry(
      curve,
      segs,
      halfW + 0.42,
      halfW + 2.6,
      0.038,
      -0.2,
      curbRepeat
    );

    const size = 680;
    const res = graphicsQuality === "low" ? 80 : 120;
    const terrainGeo = new THREE.PlaneGeometry(size, size, res, res);
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const colGrass = new THREE.Color("#5a9445");
    const colMeadow = new THREE.Color("#7cb456");
    const colMoss = new THREE.Color("#427238");
    const colGravel = new THREE.Color("#9ca2a8");
    const colRock = new THREE.Color("#6b727a");
    const colSnow = new THREE.Color("#eef3f9");
    const tmp = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      let vy = sampleOpenWorldTerrainY(vx, vz);
      const r = Math.hypot(vx, vz);

      // Subtle craggy ridges on distant alpine peaks beyond 228m (capped smoothly for natural horizon)
      if (r > 228) {
        const ridge =
          (Math.sin(vx * 0.04 + vz * 0.028) * 3.4 +
            Math.cos(vx * 0.075 - vz * 0.062) * 2.1 +
            Math.abs(Math.sin(Math.atan2(vz, vx) * 11)) * 4.0) *
          THREE.MathUtils.smoothstep(r, 228, 290);
        vy = Math.min(46, vy + ridge);
      }

      posAttr.setY(i, vy);

      const { dist: rd } = distanceToRoad(vx, vz);
      const gravelBlend = Math.max(0, 1 - Math.max(0, rd - ROAD_WIDTH * 0.5) / 5.2);

      if (vy > 21) {
        const snowMix = THREE.MathUtils.clamp((vy - 21) / 14, 0, 1);
        tmp.lerpColors(colRock, colSnow, snowMix);
      } else if (vy > 8.5 || r > 222) {
        const rockMix = THREE.MathUtils.clamp((vy - 7.0) / 13.5, 0, 1);
        tmp.lerpColors(colGrass, colRock, rockMix);
      } else {
        const n1 = 0.5 + 0.5 * Math.sin(vx * 0.08 + Math.cos(vz * 0.055) * 2.2);
        const n2 = 0.5 + 0.5 * Math.cos(vx * 0.032 - vz * 0.041);
        tmp.lerpColors(colGrass, colMeadow, n1 * 0.72);
        tmp.lerp(colMoss, n2 * 0.34);
      }
      if (gravelBlend > 0) {
        tmp.lerp(colGravel, gravelBlend * 0.85);
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    terrainGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    return { asphaltGeo, curbGeo, shoulderGeo, terrainGeo };
  }, [graphicsQuality]);

  useEffect(() => {
    waterNormalRef.current = textures.waterNormal;
    return () => {
      waterNormalRef.current = null;
      textures.asphalt.map.dispose();
      textures.asphalt.bumpMap.dispose();
      textures.asphalt.roughnessMap.dispose();
      textures.asphaltHeight.dispose();
      textures.grass.map.dispose();
      textures.grass.bumpMap.dispose();
      textures.paver.map.dispose();
      textures.paver.bumpMap.dispose();
      textures.paverHeight.dispose();
      textures.concrete.map.dispose();
      textures.concrete.bumpMap.dispose();
      textures.waterNormal.dispose();
      Object.values(materials).forEach((m) => m.dispose());
      geometries.asphaltGeo.dispose();
      geometries.curbGeo.dispose();
      geometries.shoulderGeo.dispose();
      geometries.terrainGeo.dispose();
    };
  }, [textures, materials, geometries]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = seasonStateRef?.current || { from: "spring", to: "spring", blend: 0, rain: 0, snow: 0 };
    const palA = SEASON_PALETTES[s.from] || SEASON_PALETTES.spring;
    const palB = SEASON_PALETTES[s.to] || palA;
    const k = s.blend || 0;

    const u = skyMatRef.current?.uniforms;
    if (u) {
      u.uZenith.value.lerpColors(palA.zenith, palB.zenith, k);
      u.uHorizon.value.lerpColors(palA.horizon, palB.horizon, k);
      u.uSunGlow.value.lerpColors(palA.sunGlow, palB.sunGlow, k);
      u.uCloudLight.value.lerpColors(palA.cloudLight, palB.cloudLight, k);
      u.uCloudShade.value.lerpColors(palA.cloudShade, palB.cloudShade, k);
      u.uOvercast.value = THREE.MathUtils.clamp(s.rain * 0.96 + s.snow * 0.72, 0, 1);
      u.uTime.value = state.clock.elapsedTime;
      // Sync sky dome sun disc exactly with live seasonal CSM sun direction!
      u.uSunDir.value.copy(SEASON_UNIFORMS.uSunDir.value);
    }

    if (fogRef.current) {
      fogRef.current.color.lerpColors(palA.fog, palB.fog, k);
      const stormHaze = Math.max(s.rain * 0.85, s.snow * 1.0);
      fogRef.current.near = THREE.MathUtils.lerp(128, 48, stormHaze);
      fogRef.current.far = THREE.MathUtils.lerp(420, 215, stormHaze);
    }

    // Subtle rain gloss boost alongside shader puddle mask
    if (asphaltMatRef.current) {
      asphaltMatRef.current.metalness = THREE.MathUtils.lerp(0.08, 0.45, s.rain);
    }

    // Animated lake wave normal scrolling + Winter shore ice freeze
    const wn = waterNormalRef.current;
    if (wn) {
      wn.offset.x += dt * (0.018 + s.rain * 0.032) * (1 - s.snow * 0.85);
      wn.offset.y += dt * (0.012 + s.rain * 0.022) * (1 - s.snow * 0.85);
    }

    if (lakeRef.current) {
      lakeRef.current.material.color.lerpColors(palA.lake, palB.lake, k);
      lakeRef.current.material.roughness = THREE.MathUtils.lerp(
        0.06 + s.rain * 0.08,
        0.38,
        s.snow
      );
      lakeRef.current.material.normalScale.setScalar(
        THREE.MathUtils.lerp(0.32 + s.rain * 0.28, 0.07, s.snow)
      );
    }

    if (iceRimMatRef.current) {
      iceRimMatRef.current.opacity = THREE.MathUtils.clamp(s.snow * 0.86, 0, 0.86);
    }
  });

  const spurs = useMemo(() => {
    return WORLD_DESTINATIONS.map((dest) => {
      const start = new THREE.Vector3(dest.roadPoint[0], 0.022, dest.roadPoint[1]);
      const end = new THREE.Vector3(dest.stopPos[0], 0.022, dest.stopPos[2]);
      const mid = start.clone().lerp(end, 0.5);
      const len = start.distanceTo(end) + 2.4;
      const yaw = Math.atan2(end.x - start.x, end.z - start.z);
      return { id: dest.id, pos: [mid.x, 0.022, mid.z], len, yaw, stopPos: dest.stopPos };
    });
  }, []);

  const iceAlphaTex = useMemo(() => {
    const S = 256;
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(S / 2, S / 2, S * 0.22, S / 2, S / 2, S * 0.5);
    g.addColorStop(0.0, "rgba(255,255,255,0.0)");
    g.addColorStop(0.55, "rgba(255,255,255,0.35)");
    g.addColorStop(0.84, "rgba(255,255,255,0.92)");
    g.addColorStop(1.0, "rgba(255,255,255,0.98)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }, []);

  useEffect(() => () => iceAlphaTex.dispose(), [iceAlphaTex]);

  return (
    <>
      <fog ref={fogRef} attach="fog" args={["#cbe3f4", 128, 420]} />
      <group>
        {/* Volumetric Procedural Sky Dome with Animated FBM Clouds */}
        <mesh frustumCulled={false}>
          <sphereGeometry args={[580, 48, 32]} />
          <shaderMaterial
            ref={skyMatRef}
            vertexShader={SKY_VERT}
            fragmentShader={SKY_FRAG}
            uniforms={skyUniforms}
            side={THREE.BackSide}
            depthWrite={false}
          />
        </mesh>

        {/* Sculpted Open-World Alpine Valley Terrain with Seasonal Snow Shader */}
        <mesh geometry={geometries.terrainGeo} material={materials.terrainMat} receiveShadow />

        {/* Gravel Shoreline, Natural Translucent Alpine Lake & Feathered Winter Ice Rim */}
        <mesh
          position={[-10, -0.84, 5]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={materials.shoreMat}
          receiveShadow
        >
          <ringGeometry args={[32.5, 42.5, 56]} />
        </mesh>
        <mesh ref={lakeRef} position={[-10, -0.82, 5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[37.8, 64]} />
          <meshPhysicalMaterial
            color="#198bb8"
            emissive="#0a4a69"
            emissiveIntensity={0.28}
            normalMap={textures.waterNormal}
            normalScale={new THREE.Vector2(0.32, 0.32)}
            roughness={0.09}
            metalness={0.18}
            transparent
            opacity={0.9}
            clearcoat={1}
            clearcoatRoughness={0.05}
            envMapIntensity={1.65}
          />
        </mesh>
        <mesh position={[-10, -0.79, 5]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[37.4, 64]} />
          <meshStandardMaterial
            ref={iceRimMatRef}
            color="#ddeaf6"
            alphaMap={iceAlphaTex}
            roughness={0.26}
            metalness={0.14}
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>

        {/* Graded Gravel Shoulder Embankment & Rolled Concrete Road Curbs (with Snow Drifts!) */}
        <mesh geometry={geometries.shoulderGeo} material={materials.shoulderMat} receiveShadow />
        <mesh geometry={geometries.curbGeo} material={materials.curbMat} receiveShadow />

        {/* Primary Two-Lane Paved Asphalt Parkway with Wet Puddle & Snow-Margin Shaders */}
        <mesh
          ref={(m) => {
            if (m) asphaltMatRef.current = m.material;
          }}
          geometry={geometries.asphaltGeo}
          material={materials.asphaltMat}
          receiveShadow
        />

        {/* 7 Smooth Paved Destination Turnout Aprons & Plazas */}
        {spurs.map((s) => (
          <group key={s.id}>
            <mesh position={s.pos} rotation={[0, s.yaw, 0]} material={materials.paverMat} receiveShadow>
              <boxGeometry args={[10.8, 0.04, s.len]} />
            </mesh>
            <mesh
              position={[s.stopPos[0], 0.044, s.stopPos[2]]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={materials.paverMat}
              receiveShadow
            >
              <circleGeometry args={[14.0, 48]} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
}
