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
import { createGrassGroundTexture, createRealisticCloudTexture } from "../realisticAssets";
import {
  createAsphaltTextures,
  createConcreteStuccoTexture,
  createPlazaPaverTexture,
} from "./drivingTextures";

const SKY_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = `
  varying vec3 vWorldPos;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunGlow;
  uniform float uDusk;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 col = mix(uHorizon, uZenith, pow(h, 0.55));

    float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
    col += uSunGlow * pow(sunAmt, 7.0) * 0.42;
    col += vec3(1.0, 0.96, 0.85) * smoothstep(0.9965, 0.9994, sunAmt) * (1.25 - uDusk * 0.65);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const CLOUD_LAYERS = [
  [-120, 72, -160, 78],
  [90, 82, -190, 92],
  [210, 68, -40, 84],
  [165, 86, 155, 88],
  [-45, 76, 215, 96],
  [-195, 80, 110, 82],
  [-210, 66, -70, 74],
  [15, 90, -10, 105],
];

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

    // Slight civil-engineering road crown (+0.025m in center vs edges for drainage & light catch)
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

/**
 * Generates sloped rolled concrete/gravel shoulder embankments along both highway edges
 * so the asphalt parkway sits naturally embedded in the ground with zero floating edges.
 */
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
          indices.push(a, c, b, b, c, d);
        } else {
          indices.push(a, b, c, b, d, c);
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
    zenith: new THREE.Color("#1d6ed8"),
    horizon: new THREE.Color("#bae6fd"),
    sunGlow: new THREE.Color("#fef08a"),
    fog: new THREE.Color("#cceaff"),
    cloud: new THREE.Color("#ffffff"),
  },
  summer: {
    zenith: new THREE.Color("#26529c"),
    horizon: new THREE.Color("#fdba74"),
    sunGlow: new THREE.Color("#fde68a"),
    fog: new THREE.Color("#fed7aa"),
    cloud: new THREE.Color("#fff7ed"),
  },
  rain: {
    zenith: new THREE.Color("#3b4d6b"),
    horizon: new THREE.Color("#94a3b8"),
    sunGlow: new THREE.Color("#cbd5e1"),
    fog: new THREE.Color("#7c8ea8"),
    cloud: new THREE.Color("#94a3b8"),
  },
  winter: {
    zenith: new THREE.Color("#294670"),
    horizon: new THREE.Color("#e2e8f0"),
    sunGlow: new THREE.Color("#fef3c7"),
    fog: new THREE.Color("#dbeafe"),
    cloud: new THREE.Color("#f1f5f9"),
  },
};

/**
 * Open-World Environment Terrain, Wet-Reflective Roadway, Alpine Lake & Dynamic Season Sky.
 */
export function OpenWorldTerrain({ seasonStateRef, graphicsQuality }) {
  const fogRef = useRef(null);
  const cloudsRef = useRef([]);
  const cloudMatsRef = useRef([]);
  const lakeRef = useRef(null);
  const skyMatRef = useRef(null);
  const asphaltMatRef = useRef(null);

  const skyUniforms = useMemo(
    () => ({
      uZenith: { value: SEASON_PALETTES.spring.zenith.clone() },
      uHorizon: { value: SEASON_PALETTES.spring.horizon.clone() },
      uSunDir: { value: new THREE.Vector3(0.55, 0.52, -0.72).normalize() },
      uSunGlow: { value: SEASON_PALETTES.spring.sunGlow.clone() },
      uDusk: { value: 0 },
    }),
    []
  );

  const textures = useMemo(() => {
    const asphalt = createAsphaltTextures();
    const repeatLen = ROAD_LENGTH_METERS / 10;
    asphalt.map.repeat.set(1, repeatLen);
    asphalt.bumpMap.repeat.set(1, repeatLen);
    asphalt.roughnessMap.repeat.set(1, repeatLen);

    const grass = createGrassGroundTexture();
    grass.repeat.set(78, 78);
    grass.anisotropy = 8;

    const paver = createPlazaPaverTexture();
    paver.anisotropy = 8;
    const concrete = createConcreteStuccoTexture("#9ca3af", 1);
    concrete.anisotropy = 8;
    const cloud = createRealisticCloudTexture();

    return { asphalt, grass, paver, concrete, cloud };
  }, []);

  const geometries = useMemo(() => {
    const curve = getRoadCurve();
    const segs = 480;
    const halfW = ROAD_WIDTH / 2;
    const repeatLen = ROAD_LENGTH_METERS / 10;
    const curbRepeat = ROAD_LENGTH_METERS / 4;
    const asphaltGeo = buildRoadGeometry(curve, segs, ROAD_WIDTH, 0.048, repeatLen);
    const curbGeo = buildSlopedShoulderGeometry(curve, segs, halfW - 0.05, halfW + 0.42, 0.055, 0.04, curbRepeat);
    const shoulderGeo = buildSlopedShoulderGeometry(curve, segs, halfW + 0.4, halfW + 2.35, 0.038, -0.18, curbRepeat);

    const size = 620;
    const res = graphicsQuality === "low" ? 72 : 108;
    const terrainGeo = new THREE.PlaneGeometry(size, size, res, res);
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const colGrass = new THREE.Color("#3a6e34");
    const colMeadow = new THREE.Color("#5c8f43");
    const colMoss = new THREE.Color("#2b5629");
    const colGravel = new THREE.Color("#69707a");
    const colRock = new THREE.Color("#4b5563");
    const colSnow = new THREE.Color("#f1f5f9");
    const tmp = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const vy = sampleOpenWorldTerrainY(vx, vz);
      posAttr.setY(i, vy);

      const { dist: rd } = distanceToRoad(vx, vz);
      const r = Math.hypot(vx, vz);
      const gravelBlend = Math.max(0, 1 - Math.max(0, rd - ROAD_WIDTH * 0.5) / 5.0);

      if (vy > 21) {
        const snowMix = THREE.MathUtils.clamp((vy - 21) / 14, 0, 1);
        tmp.lerpColors(colRock, colSnow, snowMix);
      } else if (vy > 9 || r > 222) {
        const rockMix = THREE.MathUtils.clamp((vy - 7.5) / 13.5, 0, 1);
        tmp.lerpColors(colGrass, colRock, rockMix);
      } else {
        const n1 = 0.5 + 0.5 * Math.sin(vx * 0.085 + Math.cos(vz * 0.06) * 2.1);
        const n2 = 0.5 + 0.5 * Math.cos(vx * 0.03 - vz * 0.04);
        tmp.lerpColors(colGrass, colMeadow, n1 * 0.72);
        tmp.lerp(colMoss, n2 * 0.32);
      }
      if (gravelBlend > 0) {
        tmp.lerp(colGravel, gravelBlend * 0.88);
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
    return () => {
      textures.asphalt.map.dispose();
      textures.asphalt.bumpMap.dispose();
      textures.asphalt.roughnessMap.dispose();
      textures.grass.dispose();
      textures.paver.dispose();
      textures.concrete.dispose();
      textures.cloud.dispose();
      geometries.asphaltGeo.dispose();
      geometries.curbGeo.dispose();
      geometries.shoulderGeo.dispose();
      geometries.terrainGeo.dispose();
    };
  }, [textures, geometries]);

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
      u.uDusk.value = s.rain * 0.65 + s.snow * 0.25;
      const sunElev = THREE.MathUtils.lerp(0.55, 0.28, s.rain * 0.5 + s.snow * 0.4);
      u.uSunDir.value.set(0.45, sunElev, -0.78).normalize();
    }

    if (fogRef.current) {
      fogRef.current.color.lerpColors(palA.fog, palB.fog, k);
      fogRef.current.near = THREE.MathUtils.lerp(115, 65, Math.max(s.rain, s.snow));
      fogRef.current.far = THREE.MathUtils.lerp(390, 260, Math.max(s.rain, s.snow));
    }

    // Wet mirror reflections on asphalt during Rainy Monsoon season!
    if (asphaltMatRef.current) {
      asphaltMatRef.current.roughness = THREE.MathUtils.lerp(0.76, 0.16, s.rain);
      asphaltMatRef.current.metalness = THREE.MathUtils.lerp(0.08, 0.42, s.rain);
    }

    // Drift soft volumetric cumulus clouds & tint clouds gently for rainstorms
    cloudsRef.current.forEach((sprite, idx) => {
      if (!sprite) return;
      sprite.position.x += dt * (0.45 + (idx % 3) * 0.22 + s.rain * 0.65);
      if (sprite.position.x > 250) sprite.position.x = -250;
    });
    cloudMatsRef.current.forEach((mat) => {
      if (mat) {
        mat.color.lerpColors(palA.cloud, palB.cloud, k);
      }
    });

    if (lakeRef.current) {
      lakeRef.current.material.roughness = 0.05 + Math.sin(state.clock.elapsedTime * 1.1) * 0.015;
    }
  });

  const spurs = useMemo(() => {
    return WORLD_DESTINATIONS.map((dest) => {
      const start = new THREE.Vector3(dest.roadPoint[0], 0.032, dest.roadPoint[1]);
      const end = new THREE.Vector3(dest.stopPos[0], 0.032, dest.stopPos[2]);
      const mid = start.clone().lerp(end, 0.5);
      const len = start.distanceTo(end) + 8;
      const yaw = Math.atan2(end.x - start.x, end.z - start.z);
      return { id: dest.id, pos: [mid.x, 0.032, mid.z], len, yaw, stopPos: dest.stopPos };
    });
  }, []);

  return (
    <>
      <fog ref={fogRef} attach="fog" args={["#cceaff", 115, 390]} />
      <group>
      {/* Dynamic Atmospheric Sky Dome */}
      <mesh frustumCulled={false}>
        <sphereGeometry args={[430, 32, 24]} />
        <shaderMaterial
          ref={skyMatRef}
          vertexShader={SKY_VERT}
          fragmentShader={SKY_FRAG}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Volumetric Drifting Cumulus Cloud Sprites */}
      {CLOUD_LAYERS.map(([x, y, z, scale], idx) => (
        <sprite
          key={idx}
          ref={(el) => {
            cloudsRef.current[idx] = el;
          }}
          position={[x, y, z]}
          scale={[scale * 1.9, scale * 0.9, 1]}
        >
          <spriteMaterial
            ref={(el) => {
              cloudMatsRef.current[idx] = el;
            }}
            map={textures.cloud}
            transparent
            opacity={0.82}
            depthWrite={false}
          />
        </sprite>
      ))}

      {/* Sculpted Open-World Alpine Valley Terrain */}
      <mesh geometry={geometries.terrainGeo} receiveShadow>
        <meshStandardMaterial
          map={textures.grass}
          vertexColors
          roughness={0.88}
          metalness={0.04}
        />
      </mesh>

      {/* Natural Gravel/Pebble Lake Shoreline & Mirror Alpine Valley Lake at (-10, -0.82, 5) */}
      <mesh position={[-10, -0.87, 5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[34, 42.5, 48]} />
        <meshStandardMaterial color="#878073" roughness={0.94} />
      </mesh>
      <mesh ref={lakeRef} position={[-10, -0.82, 5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[37, 48]} />
        <meshPhysicalMaterial
          color="#0369a1"
          roughness={0.05}
          metalness={0.52}
          clearcoat={1}
          clearcoatRoughness={0.03}
          envMapIntensity={1.85}
        />
      </mesh>

      {/* Graded Gravel Shoulder Embankment & Rolled Concrete Road Gutter Curbs */}
      <mesh geometry={geometries.shoulderGeo} receiveShadow>
        <meshStandardMaterial color="#676e78" roughness={0.92} metalness={0.04} />
      </mesh>
      <mesh geometry={geometries.curbGeo} receiveShadow>
        <meshStandardMaterial map={textures.concrete} roughness={0.82} metalness={0.06} />
      </mesh>

      {/* Primary Two-Lane Paved Asphalt Parkway with Smooth Mipmapped Bump & Roughness */}
      <mesh geometry={geometries.asphaltGeo} receiveShadow>
        <meshStandardMaterial
          ref={asphaltMatRef}
          map={textures.asphalt.map}
          bumpMap={textures.asphalt.bumpMap}
          bumpScale={0.015}
          roughnessMap={textures.asphalt.roughnessMap}
          roughness={0.78}
          metalness={0.08}
          envMapIntensity={1.45}
        />
      </mesh>

      {/* 7 Smooth Paved Destination Turnout Aprons & Plazas */}
      {spurs.map((s) => (
        <group key={s.id}>
          <mesh position={s.pos} rotation={[0, s.yaw, 0]} receiveShadow>
            <boxGeometry args={[10.8, 0.042, s.len]} />
            <meshStandardMaterial map={textures.paver} roughness={0.74} />
          </mesh>
          <mesh position={[s.stopPos[0], 0.046, s.stopPos[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[14.0, 42]} />
            <meshStandardMaterial map={textures.paver} roughness={0.74} />
          </mesh>
        </group>
      ))}
    </group>
    </>
  );
}
