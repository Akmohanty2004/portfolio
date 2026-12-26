import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { SEASON_UNIFORMS } from "./seasonalMaterial";

const SMOKE_VERT = /* glsl */ `
attribute vec4 aMeta; // x = lifeNorm (0..1), y = seed, z = kind (0 smoke, 1 spray, 2 snow, 3 exhaust), w = brakeGlow
varying vec2 vUv;
varying vec4 vMeta;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vMeta = aMeta;
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

// Volumetric-lit procedural FBM smoke shader with pseudo-3D normal lighting & Henyey-Greenstein sun scatter!
const SMOKE_FRAG = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uTime;
varying vec2 vUv;
varying vec4 vMeta;
varying vec3 vWorldPos;

float smHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float smNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(smHash(i), smHash(i + vec2(1.0, 0.0)), f.x),
    mix(smHash(i + vec2(0.0, 1.0)), smHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float smFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * smNoise(p);
    p = rot * p * 2.04 + vec2(3.1, 1.7);
    a *= 0.5;
  }
  return v;
}

void main() {
  float life = vMeta.x;
  float seed = vMeta.y;
  float kind = vMeta.z;
  float brakeGlow = vMeta.w;

  if (life >= 0.999) discard;

  vec2 p = vUv * 2.0 - 1.0;
  float dist = length(p);
  if (dist > 1.0) discard;

  // Swirl billow noise evolving over puff lifetime
  float swirlAng = seed * 6.283 + life * 1.6;
  mat2 sRot = mat2(cos(swirlAng), -sin(swirlAng), sin(swirlAng), cos(swirlAng));
  vec2 np = sRot * p * 1.9 + vec2(seed * 9.3, life * 0.85 - uTime * 0.14);
  float n = smFbm(np);

  // Volumetric sphere silhouette sculpted by billowing FBM edges
  float radial = smoothstep(1.0, 0.12, dist + (n - 0.5) * 0.56);
  float density = radial * smoothstep(0.0, 0.14, life) * pow(max(1.0 - life, 0.0), 1.45);
  if (density < 0.02) discard;

  // Compute pseudo-3D normal pointing outward from billowing cloud puff
  float z = sqrt(max(0.0, 1.0 - dist * dist));
  vec3 pseudoN = normalize(vec3(p.x + (n - 0.5) * 0.5, p.y + (n - 0.5) * 0.42, z));
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  vec3 sunD = normalize(uSunDir);

  // View-aligned directional light wrap + Henyey-Greenstein forward scattering rim
  float sunDot = dot(pseudoN, normalize(vec3(sunD.x, sunD.y + 0.3, sunD.z)));
  float diffuse = clamp(sunDot * 0.5 + 0.55, 0.28, 1.0);
  float hgBacklit = pow(clamp(dot(-viewDir, sunD), 0.0, 1.0), 3.2) * (1.0 - radial * 0.48);

  // Base optical tint by particle kind (0: rubber tire smoke, 1: rain spray, 2: winter snow, 3: exhaust steam)
  vec3 baseLight = kind > 1.5
    ? vec3(0.95, 0.97, 1.0)
    : kind > 0.5
      ? vec3(0.84, 0.89, 0.94)
      : vec3(0.92, 0.91, 0.89);
  vec3 baseShadow = kind > 1.5
    ? vec3(0.56, 0.66, 0.79)
    : vec3(0.39, 0.44, 0.52);

  vec3 col = mix(baseShadow, baseLight * uSunColor, diffuse);
  // Warm bright backlit rim when sunlight cuts through billowing smoke!
  col += uSunColor * hgBacklit * (0.68 - 0.25 * kind * 0.2);
  // Subtle crimson brake-light bounce on smoke behind braking tires
  col += vec3(0.95, 0.16, 0.12) * brakeGlow * smoothstep(0.65, 0.0, dist) * 0.36;

  float baseAlpha = kind > 2.5 ? 0.28 : kind > 1.5 ? 0.52 : kind > 0.5 ? 0.45 : 0.62;
  gl_FragColor = vec4(col, density * baseAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function stepSmokeInstances(mesh, pool, count, dt, dummy, camQuat) {
  const metaAttr = mesh.geometry.attributes.aMeta;
  const metaArr = metaAttr.array;

  for (let i = 0; i < count; i++) {
    const p = pool[i];
    if (p.life < 1.0) {
      p.life += dt / p.maxLife;
      if (p.life > 1.0) p.life = 1.0;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vx *= Math.exp(-1.5 * dt);
      p.vz *= Math.exp(-1.5 * dt);
      p.vy += dt * 0.35;
      p.rot += p.rotSpeed * dt;

      const expand = p.size * (0.65 + p.life * 2.35);
      dummy.position.set(p.x, p.y, p.z);
      dummy.quaternion.copy(camQuat);
      dummy.rotateZ(p.rot);
      dummy.scale.setScalar(expand);
    } else {
      dummy.position.set(0, -120, 0);
      dummy.scale.setScalar(0.001);
    }
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);

    metaArr[i * 4] = p.life;
    metaArr[i * 4 + 1] = p.seed;
    metaArr[i * 4 + 2] = p.kind;
    metaArr[i * 4 + 3] = p.brakeGlow;
  }

  mesh.instanceMatrix.needsUpdate = true;
  metaAttr.needsUpdate = true;
}

/**
 * 3D Volumetric-Lit Tire Smoke, Drift Billows, Rain Spray, Snow Rooster Tails
 * & Cold-Weather Exhaust Condensation for BOTH Car (dual rear tires) and Superbike (single rear slick)!
 */
export function VolumetricTireSmoke3D({
  carPhysRef,
  telemetryRef,
  vehicleTypeRef,
  seasonStateRef,
  graphicsQuality,
}) {
  const { camera } = useThree();
  const meshRef = useRef(null);
  const count = graphicsQuality === "low" ? 28 : graphicsQuality === "medium" ? 48 : 72;

  const poolRef = useRef([]);
  const cursorRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const exhaustTimerRef = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1.4, 1.4);
    const meta = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      meta[i * 4] = 1.0; // dead initially
    }
    g.setAttribute("aMeta", new THREE.InstancedBufferAttribute(meta, 4));
    return g;
  }, [count]);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SMOKE_VERT,
        fragmentShader: SMOKE_FRAG,
        uniforms: {
          uSunDir: SEASON_UNIFORMS.uSunDir,
          uSunColor: SEASON_UNIFORMS.uSunColor,
          uTime: SEASON_UNIFORMS.uTime,
        },
        transparent: true,
        depthWrite: false,
      }),
    []
  );

  useEffect(() => {
    poolRef.current = Array.from({ length: count }, (_, i) => ({
      x: 0,
      y: -80,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 1.0,
      maxLife: 1.2,
      size: 0.6,
      rot: i * 1.1,
      rotSpeed: 0.6,
      seed: ((i * 37.3) % 100) / 100,
      kind: 0,
      brakeGlow: 0,
    }));
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [count, geo, mat]);

  const spawn = (x, y, z, vx, vy, vz, size, maxLife, kind, brakeGlow) => {
    const pool = poolRef.current;
    if (!pool.length) return;
    const p = pool[cursorRef.current % pool.length];
    cursorRef.current += 1;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = 0;
    p.maxLife = maxLife;
    p.size = size;
    p.rot = Math.random() * Math.PI * 2;
    p.rotSpeed = (Math.random() - 0.5) * 1.4;
    p.seed = Math.random();
    p.kind = kind;
    p.brakeGlow = brakeGlow;
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const mesh = meshRef.current;
    const cp = carPhysRef?.current;
    const tel = telemetryRef?.current;
    if (!mesh || !cp || !tel) return;

    const s = seasonStateRef?.current || { rain: 0, snow: 0 };
    const isBike = vehicleTypeRef?.current === "bike";
    const spd = Math.abs(cp.speed || 0);
    const steer = Math.abs(cp.steer || 0);
    const braking = Boolean(tel.braking);
    const fwdX = Math.sin(cp.yaw);
    const fwdZ = Math.cos(cp.yaw);
    const sideX = Math.cos(cp.yaw);
    const sideZ = -Math.sin(cp.yaw);

    // Slip triggers realistic tire smoke on BOTH car & superbike!
    const hardLaunch = spd > 2.2 && spd < 14 && (tel.pitch || 0) < -0.015;
    const drifting = steer > 0.2 && spd > (isBike ? 9.5 : 8.0);
    const lockup = braking && spd > 5.0;
    const weatherWake = Math.max(s.rain, s.snow) > 0.14 && spd > 4.0;
    const tireSlip = hardLaunch || drifting || lockup || weatherWake;

    spawnTimerRef.current += dt;
    const spawnInterval = drifting || lockup ? 0.032 : hardLaunch ? 0.048 : 0.068;
    if (tireSlip && spawnTimerRef.current >= spawnInterval && tel.occupied) {
      spawnTimerRef.current = 0;
      const wheelOffsets = isBike ? [0] : [-0.88, 0.88];
      const rearDist = isBike ? 0.84 : 1.48;
      const kind = s.snow > 0.22 ? 2 : s.rain > 0.22 ? 1 : 0;
      const smokeScale = (drifting || lockup ? 1.15 : 0.72) * (isBike ? 0.78 : 1.0);
      const brakeGlow = braking ? 1.0 : 0.0;

      for (let i = 0; i < wheelOffsets.length; i++) {
        const ws = wheelOffsets[i];
        spawn(
          cp.x + sideX * ws - fwdX * rearDist + (Math.random() - 0.5) * 0.18,
          cp.y + 0.24,
          cp.z + sideZ * ws - fwdZ * rearDist + (Math.random() - 0.5) * 0.18,
          -fwdX * Math.min(3.5, spd * 0.12) + sideX * ((Math.random() - 0.5) * 1.1),
          0.65 + Math.random() * 0.85,
          -fwdZ * Math.min(3.5, spd * 0.12) + sideZ * ((Math.random() - 0.5) * 1.1),
          (0.48 + Math.random() * 0.3) * smokeScale,
          0.95 + Math.random() * 0.65,
          kind,
          brakeGlow
        );
      }
    }

    // Subtle exhaust steam condensation puff (especially crisp in Winter/Rain cold air!)
    exhaustTimerRef.current += dt;
    if (tel.occupied && exhaustTimerRef.current > (s.snow > 0.15 ? 0.12 : 0.24)) {
      exhaustTimerRef.current = 0;
      if (isBike) {
        spawn(
          cp.x - sideX * 0.22 - fwdX * 0.72,
          cp.y + 0.56,
          cp.z - sideZ * 0.22 - fwdZ * 0.72,
          -fwdX * 1.4,
          0.45,
          -fwdZ * 1.4,
          0.2 + s.snow * 0.18,
          0.55 + s.snow * 0.35,
          3,
          0
        );
      } else {
        [-0.5, 0.5].forEach((ex) => {
          spawn(
            cp.x + sideX * ex - fwdX * 2.34,
            cp.y + 0.28,
            cp.z + sideZ * ex - fwdZ * 2.34,
            -fwdX * 1.6,
            0.38,
            -fwdZ * 1.6,
            0.22 + s.snow * 0.22,
            0.6 + s.snow * 0.4,
            3,
            braking ? 0.45 : 0
          );
        });
      }
    }

    stepSmokeInstances(mesh, poolRef.current, count, dt, dummy, camera.quaternion);
  });

  return (
    <instancedMesh ref={meshRef} args={[geo, mat, count]} frustumCulled={false} renderOrder={4} />
  );
}
