import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createMistPuffTexture, createRockPbrMaps } from "./driving/drivingTextures";
import { createFoliageCanopyTexture } from "./realisticAssets";
import { SEASON_UNIFORMS } from "./driving/seasonalMaterial";

const seeded = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

function buildCragGeo(seed = 0, radius = 1, sx = 1, sy = 1, sz = 1) {
  const raw = new THREE.IcosahedronGeometry(radius, 2);
  const geo = mergeVertices(raw);
  raw.dispose();
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Stratified horizontal sedimentary rock ledges + craggy fissures
    const strata = 0.08 * Math.sin(y * 7.5 + seed);
    const n =
      1 +
      strata +
      0.22 * Math.sin(x * 2.8 + seed * 1.3) * Math.cos(z * 2.6 - seed * 0.7) +
      0.14 * Math.cos(y * 3.1 + x * 1.8 + seed);
    pos.setXYZ(i, x * n * sx, y * n * sy, z * n * sz);
  }
  geo.computeVertexNormals();
  return geo;
}

// Builds a curved parabolic falling-water sheet: flat top stream lip curving smoothly into vertical plunge
function buildCascadeCurtainGeo(width, height, depthOut, segW = 24, segH = 28) {
  const geo = new THREE.PlaneGeometry(width, height, segW, segH);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // +height/2 top .. -height/2 bottom
    const v = 1 - (y + height * 0.5) / height; // 0 top lip -> 1 bottom plunge
    const curveZ = depthOut * Math.pow(v, 0.58) + Math.sin(x * 1.45) * 0.14 * v;
    const rippleZ = Math.sin(x * 3.8 + v * 6.0) * 0.07 * (0.3 + v * 0.7);
    const flareX = x * (1 + v * 0.22);
    pos.setXYZ(i, flareX, y, curveZ + rippleZ);
  }
  geo.computeVertexNormals();
  return geo;
}

const WATERFALL_VERT = `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATERFALL_FRAG = `
  uniform float uTime;
  uniform float uAlpha;
  uniform float uRain;
  uniform float uSnow;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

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
    for (int i = 0; i < 4; i++) {
      v += a * vNoise(p);
      p *= vec2(2.02, 2.08);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float speed = (1.65 + uRain * 0.95) * (1.0 - uSnow * 0.65);
    float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
    float topFade = smoothstep(1.0, 0.93, vUv.y);
    float botFade = smoothstep(0.0, 0.08, vUv.y);

    // Multi-layered vertically stretched rushing aerated water streaks
    vec2 sUv1 = vec2(vUv.x * 7.5, vUv.y * 2.4 + uTime * speed);
    vec2 sUv2 = vec2(vUv.x * 13.0 + 1.9, vUv.y * 3.8 + uTime * speed * 1.42);
    vec2 sUv3 = vec2(vUv.x * 22.0 - 0.7, vUv.y * 5.2 + uTime * speed * 0.78);
    float n1 = fbm(sUv1);
    float n2 = fbm(sUv2);
    float n3 = vNoise(sUv3);

    float streaks = n1 * 0.52 + n2 * 0.34 + n3 * 0.14;

    // Aerated white foam concentrates heavily at crest lip, midway ledge, and bottom plunge
    float crestFoam = smoothstep(0.76, 0.97, vUv.y) * 0.85;
    float midSplash = exp(-pow((vUv.y - 0.44) / 0.11, 2.0)) * (0.45 + 0.45 * n2);
    float baseFoam = smoothstep(0.28, 0.0, vUv.y) * 0.95;
    float foam = clamp(smoothstep(0.42, 0.78, streaks) * 0.85 + crestFoam + midSplash + baseFoam + uSnow * 0.28, 0.0, 1.0);

    vec3 deepWater = mix(vec3(0.06, 0.36, 0.54), vec3(0.32, 0.56, 0.76), uSnow * 0.65);
    vec3 sunlitCyan = mix(vec3(0.22, 0.68, 0.82), vec3(0.62, 0.82, 0.94), uSnow * 0.65);
    vec3 foamWhite = mix(vec3(0.95, 0.98, 1.0), vec3(0.88, 0.94, 1.0), uSnow * 0.35);

    // Subtle sunlight Fresnel glisten along curved falling sheet
    float fresnel = pow(max(1.0 - max(dot(vNormalW, vViewDir), 0.0), 0.0), 2.5);
    vec3 col = mix(deepWater, sunlitCyan, streaks * 0.85 + fresnel * 0.35);
    col = mix(col, foamWhite, foam);

    // Slight darkening of water behind crevices during monsoon overcast
    col *= mix(1.0, 0.82, uRain * 0.55);

    float alpha = (0.46 + foam * 0.48) * edgeFade * (0.35 + 0.65 * topFade) * (0.28 + 0.72 * botFade) * uAlpha;
    if (alpha < 0.02) discard;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const SPLASH_POOL_FRAG = `
  uniform float uTime;
  uniform float uAlpha;
  uniform float uRain;
  varying vec2 vUv;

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

  void main() {
    vec2 c = vUv - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;

    float n = vNoise(c * 14.0 - normalize(c + vec2(0.0001)) * uTime * (1.8 + uRain));
    float ring1 = sin(d * 42.0 - uTime * 4.2) * 0.5 + 0.5;
    float coreFoam = smoothstep(0.32, 0.05, d) * (0.72 + n * 0.4);
    float outerRipple = smoothstep(0.49, 0.16, d) * smoothstep(0.5, 0.95, ring1 * n + 0.28) * 0.58;
    float mask = clamp(coreFoam + outerRipple, 0.0, 1.0) * smoothstep(0.5, 0.34, d);
    vec3 col = mix(vec3(0.58, 0.84, 0.94), vec3(0.96, 0.99, 1.0), coreFoam);
    gl_FragColor = vec4(col, mask * 0.86 * uAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Reusable Photorealistic Multi-Tier Alpine Waterfall:
 * - Stratified mossy granite cliff formation (360° solid crags for open-world fly-around)
 * - Dual cascading animated GLSL water curtains + curving top crest lip + rocky bounce shelf
 * - Expanding aerated white plunge-pool foam & concentric shock ripples
 * - Billowing upward mist spray sprites responding dynamically to Rain & Winter Snow
 * - Smooth fade control (`alphaRef` or static `1`) so Day/Night transition dissolves cleanly
 */
export function Waterfall3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  alphaRef = null,
  seasonal = false,
  mistCount = 26,
}) {
  const rootRef = useRef(null);
  const mainMatRef = useRef(null);
  const upperMatRef = useRef(null);
  const sideMatRef = useRef(null);
  const foamMatRef = useRef(null);
  const mistRef = useRef(null);
  const mistMatRef = useRef(null);

  const mistState = useRef(
    Array.from({ length: mistCount }, (_, i) => ({
      x: (seeded(i * 5 + 1) - 0.5) * 6.8,
      z: 2.1 + seeded(i * 5 + 2) * 2.8,
      age: seeded(i * 5 + 3),
      speed: 0.24 + seeded(i * 5 + 4) * 0.22,
      drift: (seeded(i * 7 + 9) - 0.5) * 0.9,
      size: 1.8 + seeded(i * 9 + 2) * 1.9,
    }))
  );

  const tmpDummy = useMemo(() => new THREE.Object3D(), []);

  const assets = useMemo(() => {
    const rock = createRockPbrMaps();
    const mossTex = createFoliageCanopyTexture("#1c4d24", "#327a34", "#6ab246", { opaque: true });
    const mistTex = createMistPuffTexture();

    const cliffGeos = [
      buildCragGeo(1.1, 3.8, 1.45, 1.45, 1.15),
      buildCragGeo(2.7, 3.2, 1.15, 1.65, 1.05),
      buildCragGeo(4.3, 2.5, 1.4, 0.72, 1.1),
      buildCragGeo(6.2, 2.0, 1.1, 0.92, 0.9),
    ];

    const mainCurtain = buildCascadeCurtainGeo(4.2, 7.6, 1.65, 24, 28);
    const upperCurtain = buildCascadeCurtainGeo(2.9, 2.8, 1.25, 16, 14);
    const sideCurtain = buildCascadeCurtainGeo(1.35, 6.2, 1.4, 14, 20);

    const rockMat = new THREE.MeshStandardMaterial({
      map: rock.map,
      bumpMap: rock.bumpMap,
      bumpScale: 0.24,
      color: "#b4b7b8",
      roughness: 0.9,
      metalness: 0.02,
      transparent: Boolean(alphaRef),
      opacity: 1,
    });

    const wetRockMat = new THREE.MeshStandardMaterial({
      map: rock.map,
      bumpMap: rock.bumpMap,
      bumpScale: 0.2,
      color: "#7c858c",
      roughness: 0.68,
      metalness: 0.06,
      transparent: Boolean(alphaRef),
      opacity: 1,
    });

    const mossMat = new THREE.MeshStandardMaterial({
      map: mossTex,
      color: "#c6deb8",
      roughness: 0.88,
      transparent: Boolean(alphaRef),
      opacity: 1,
    });

    return {
      rock,
      mossTex,
      mistTex,
      cliffGeos,
      mainCurtain,
      upperCurtain,
      sideCurtain,
      rockMat,
      wetRockMat,
      mossMat,
    };
  }, [alphaRef]);

  const uniformsMain = useMemo(
    () => ({
      uTime: { value: 0 },
      uAlpha: { value: 1 },
      uRain: { value: 0 },
      uSnow: { value: 0 },
    }),
    []
  );
  const uniformsUpper = useMemo(
    () => ({
      uTime: { value: 0 },
      uAlpha: { value: 1 },
      uRain: { value: 0 },
      uSnow: { value: 0 },
    }),
    []
  );
  const uniformsSide = useMemo(
    () => ({
      uTime: { value: 1.4 },
      uAlpha: { value: 1 },
      uRain: { value: 0 },
      uSnow: { value: 0 },
    }),
    []
  );
  const uniformsFoam = useMemo(
    () => ({
      uTime: { value: 0 },
      uAlpha: { value: 1 },
      uRain: { value: 0 },
    }),
    []
  );

  useEffect(() => {
    return () => {
      assets.rock.map.dispose();
      assets.rock.bumpMap.dispose();
      assets.mossTex.dispose();
      assets.mistTex.dispose();
      assets.cliffGeos.forEach((g) => g.dispose());
      assets.mainCurtain.dispose();
      assets.upperCurtain.dispose();
      assets.sideCurtain.dispose();
      assets.rockMat.dispose();
      assets.wetRockMat.dispose();
      assets.mossMat.dispose();
    };
  }, [assets]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const alpha = alphaRef ? THREE.MathUtils.clamp(alphaRef.current ?? 0, 0, 1) : 1;

    if (rootRef.current) {
      rootRef.current.visible = alpha > 0.01;
    }
    if (alpha <= 0.01) return;

    const rain = seasonal ? SEASON_UNIFORMS.uRain.value : 0;
    const snow = seasonal ? SEASON_UNIFORMS.uSnow.value : 0;

    [mainMatRef, upperMatRef, sideMatRef].forEach((ref) => {
      if (ref.current) {
        ref.current.uniforms.uTime.value = t;
        ref.current.uniforms.uAlpha.value = alpha;
        ref.current.uniforms.uRain.value = rain;
        ref.current.uniforms.uSnow.value = snow;
      }
    });

    if (foamMatRef.current) {
      foamMatRef.current.uniforms.uTime.value = t;
      foamMatRef.current.uniforms.uAlpha.value = alpha;
      foamMatRef.current.uniforms.uRain.value = rain;
    }

    if (alphaRef) {
      const settled = alpha >= 0.99;
      [assets.rockMat, assets.wetRockMat, assets.mossMat].forEach((m) => {
        m.transparent = !settled;
        m.depthWrite = settled;
        m.opacity = settled ? 1 : alpha;
      });
    }

    if (mistRef.current && mistMatRef.current) {
      const mistPower = (0.34 + rain * 0.24) * (1 - snow * 0.52) * alpha;
      mistMatRef.current.opacity = mistPower;
      mistState.current.forEach((p, i) => {
        p.age += dt * (p.speed + rain * 0.14);
        if (p.age >= 1) p.age = 0;
        const sc = p.size * (0.6 + p.age * 1.15) * Math.sin(p.age * Math.PI);
        tmpDummy.position.set(
          p.x + p.drift * p.age * 1.5,
          0.3 + p.age * 3.2,
          p.z + p.age * 1.4
        );
        tmpDummy.quaternion.copy(state.camera.quaternion);
        tmpDummy.scale.setScalar(Math.max(0.01, sc));
        tmpDummy.updateMatrix();
        mistRef.current.setMatrixAt(i, tmpDummy.matrix);
      });
      mistRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group
      ref={rootRef}
      position={position}
      rotation={rotation}
      scale={scale}
      userData={{ isCustomShader: true }}
    >
      {/* Wide Natural Stepped Sunlit Granite Cliffside (tapers smoothly into meadow shoulders!) */}
      <mesh
        geometry={assets.cliffGeos[0]}
        position={[0, 3.6, -3.6]}
        scale={[1.15, 0.92, 0.95]}
        material={assets.rockMat}
        castShadow
        receiveShadow
        userData={{ isCustomShader: true }}
      />
      <mesh
        geometry={assets.cliffGeos[1]}
        position={[-5.2, 2.8, -2.2]}
        rotation={[0, 0.35, 0.18]}
        scale={[1.25, 0.88, 1.0]}
        material={assets.rockMat}
        castShadow
        receiveShadow
        userData={{ isCustomShader: true }}
      />
      <mesh
        geometry={assets.cliffGeos[1]}
        position={[5.0, 2.4, -2.2]}
        rotation={[0, -0.45, -0.22]}
        scale={[1.18, 0.8, 0.95]}
        material={assets.rockMat}
        castShadow
        receiveShadow
        userData={{ isCustomShader: true }}
      />
      {/* Wide Low Tapered Flank Terraces Grounding Cliff Naturally Into Earth */}
      <mesh
        geometry={assets.cliffGeos[2]}
        position={[-8.6, 1.0, -0.8]}
        rotation={[0.08, 0.3, 0.24]}
        scale={[1.25, 0.95, 1.15]}
        material={assets.rockMat}
        castShadow
        receiveShadow
        userData={{ isCustomShader: true }}
      />
      <mesh
        geometry={assets.cliffGeos[2]}
        position={[8.4, 0.85, -0.6]}
        rotation={[0.06, -0.35, -0.22]}
        scale={[1.2, 0.88, 1.1]}
        material={assets.rockMat}
        castShadow
        receiveShadow
        userData={{ isCustomShader: true }}
      />
      {/* Upper Feeder Ridge */}
      <mesh
        geometry={assets.cliffGeos[2]}
        position={[-0.6, 7.1, -2.5]}
        scale={[1.2, 0.82, 0.9]}
        material={assets.rockMat}
        castShadow
        receiveShadow
        userData={{ isCustomShader: true }}
      />
      {/* Wet Granite Backing Behind Main Fall & Recessed Midway Shelf (never pokes through curtain!) */}
      <mesh
        geometry={assets.cliffGeos[3]}
        position={[0, 3.0, -0.35]}
        scale={[1.55, 1.45, 0.65]}
        material={assets.wetRockMat}
        receiveShadow
        userData={{ isCustomShader: true }}
      />
      <mesh
        geometry={assets.cliffGeos[2]}
        position={[0.3, 2.75, 0.55]}
        scale={[0.82, 0.38, 0.42]}
        material={assets.wetRockMat}
        receiveShadow
        userData={{ isCustomShader: true }}
      />
      {/* Foreground Shoreline Boulders Framing the Plunge Pool */}
      {[
        [-3.6, 0.45, 1.4, 0.9],
        [3.5, 0.35, 1.5, 0.85],
        [-2.8, 0.2, 2.6, 0.6],
        [2.9, 0.18, 2.8, 0.55],
      ].map(([bx, by, bz, bs], idx) => (
        <mesh
          key={idx}
          geometry={assets.cliffGeos[3]}
          position={[bx, by, bz]}
          rotation={[0.1, idx * 1.1, 0]}
          scale={bs}
          material={assets.wetRockMat}
          castShadow
          receiveShadow
          userData={{ isCustomShader: true }}
        />
      ))}

      {/* Lush Moss Cushions Crowning Cliff Lip & Flanking Ledges */}
      {[
        [-3.8, 6.2, -1.6, 1.45],
        [3.6, 5.7, -1.7, 1.35],
        [-1.9, 8.2, -1.8, 1.15],
        [1.9, 8.0, -1.9, 1.2],
        [-3.2, 1.3, 1.2, 0.85],
        [3.2, 1.1, 1.3, 0.82],
      ].map(([mx, my, mz, ms], idx) => (
        <mesh
          key={idx}
          geometry={assets.cliffGeos[3]}
          position={[mx, my, mz]}
          scale={[ms * 1.1, ms * 0.42, ms]}
          material={assets.mossMat}
          castShadow
          receiveShadow
          userData={{ isCustomShader: true }}
        />
      ))}

      {/* Upper Crest Feeder Pool Surface */}
      <mesh position={[0, 7.62, -0.35]} rotation={[-Math.PI / 2, 0, 0]} userData={{ isCustomShader: true }}>
        <circleGeometry args={[2.5, 24]} />
        <meshStandardMaterial color="#2a86a8" roughness={0.14} metalness={0.28} />
      </mesh>

      {/* Main Parabolic Cascading Water Curtain */}
      <mesh
        geometry={assets.mainCurtain}
        position={[0, 3.82, 0.8]}
        renderOrder={2}
        userData={{ isCustomShader: true }}
      >
        <shaderMaterial
          ref={mainMatRef}
          vertexShader={WATERFALL_VERT}
          fragmentShader={WATERFALL_FRAG}
          uniforms={uniformsMain}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Upper Feeder Cascade Sheet */}
      <mesh
        geometry={assets.upperCurtain}
        position={[0.15, 6.55, 0.35]}
        renderOrder={2}
        userData={{ isCustomShader: true }}
      >
        <shaderMaterial
          ref={upperMatRef}
          vertexShader={WATERFALL_VERT}
          fragmentShader={WATERFALL_FRAG}
          uniforms={uniformsUpper}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Secondary Side Ribbon Stream for Asymmetric Natural Realism */}
      <mesh
        geometry={assets.sideCurtain}
        position={[2.15, 3.15, 0.72]}
        rotation={[0, 0.22, 0]}
        renderOrder={2}
        userData={{ isCustomShader: true }}
      >
        <shaderMaterial
          ref={sideMatRef}
          vertexShader={WATERFALL_VERT}
          fragmentShader={WATERFALL_FRAG}
          uniforms={uniformsSide}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Aerated Plunge-Pool Foam & Concentric Ripple Rings on Water Surface */}
      <mesh
        position={[0, 0.08, 2.75]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={3}
        userData={{ isCustomShader: true }}
      >
        <circleGeometry args={[4.4, 36]} />
        <shaderMaterial
          ref={foamMatRef}
          vertexShader={`
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={SPLASH_POOL_FRAG}
          uniforms={uniformsFoam}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Billowing Rising Waterfall Mist Spray */}
      <instancedMesh
        ref={mistRef}
        args={[null, null, mistCount]}
        renderOrder={4}
        frustumCulled={false}
        userData={{ isCustomShader: true }}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          ref={mistMatRef}
          map={assets.mistTex}
          color="#f0f9ff"
          transparent
          opacity={0.34}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}
