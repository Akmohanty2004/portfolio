import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { SEASON_UNIFORMS } from "./seasonalMaterial";

const POST_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * Single Unified Post-FX Pass (zero extra npm dependencies, zero double tonemapping!):
 * 1. Exhaust & Hot-Tarmac Heat Haze Refraction Distortion
 * 2. Per-Object / Vehicle-Locked Motion Blur (fast scenery streaks while car & bike stay RAZOR SHARP!)
 * 3. Screen-Space Volumetric Crepuscular God Rays (sunbeams occluded by real depth buffer)
 * 4. Soft optical highlight bloom on sun/sparkles + ACESFilmic Tone Mapping + sRGB Output
 */
const POST_FRAG = /* glsl */ `
#include <packing>

uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tMask;
uniform mat4 uCurInvViewProj;
uniform mat4 uPrevViewProj;
uniform vec2 uSunScreenPos;
uniform float uSunVisibility;
uniform vec3 uSunColor;
uniform float uGodRayStrength;
uniform float uBlurStrength;
uniform float uTime;
uniform float uHeatHazeRoad;
uniform vec2 uExhaustScreenPos[2];
uniform float uExhaustStrength;
uniform float uNear;
uniform float uFar;
uniform float uExposure;
uniform float uGodRaySteps;
varying vec2 vUv;

float readDepth01(vec2 uv) {
  return texture2D(tDepth, clamp(uv, 0.001, 0.999)).x;
}

float linearizeDepth(float d) {
  float viewZ = perspectiveDepthToViewZ(d, uNear, uFar);
  return clamp((-viewZ - uNear) / (uFar - uNear), 0.0, 1.0);
}

vec3 reconstructWorldPos(vec2 uv, float depth01) {
  vec4 ndc = vec4(uv * 2.0 - 1.0, depth01 * 2.0 - 1.0, 1.0);
  vec4 wp = uCurInvViewProj * ndc;
  return wp.xyz / max(abs(wp.w), 1e-5);
}

vec3 acesFilm(vec3 x) {
  x *= uExposure;
  float a = 2.51;
  float b = 0.03;
  float c = 2.43;
  float d = 0.59;
  float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

vec3 linearToSrgb(vec3 c) {
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(vec3(0.0031308), c));
}

void main() {
  vec2 uv = vUv;

  // 1. Heat Haze Refraction (tailpipe exhaust shimmer + distant Summer tarmac mirage)
  vec2 hazeOffset = vec2(0.0);
  float baseDepth01 = readDepth01(uv);
  float baseLinDepth = linearizeDepth(baseDepth01);

  if (uExhaustStrength > 0.01) {
    for (int i = 0; i < 2; i++) {
      vec2 ep = uExhaustScreenPos[i];
      if (ep.x < -0.2 || ep.x > 1.2 || ep.y < -0.2 || ep.y > 1.2) continue;
      vec2 delta = uv - ep;
      // Rising teardrop plume cone above exhaust tip
      float dy = delta.y;
      if (dy > -0.01 && dy < 0.095) {
        float plumeW = 0.018 + dy * 0.28;
        float horiz = exp(-(delta.x * delta.x) / max(plumeW * plumeW, 0.0001));
        float vert = smoothstep(-0.01, 0.02, dy) * smoothstep(0.095, 0.02, dy);
        float w = horiz * vert;
        float waveX = sin(uv.y * 145.0 - uTime * 19.0 + float(i) * 2.1);
        float waveY = cos(uv.x * 120.0 + uTime * 14.0);
        hazeOffset += vec2(waveX * 0.0022, waveY * 0.0014) * w * uExhaustStrength;
      }
    }
  }

  // Hot asphalt distant mirage haze in Spring/Summer
  if (uHeatHazeRoad > 0.01 && baseLinDepth > 0.04 && baseLinDepth < 0.72 && uv.y < 0.56) {
    float horizonBand = smoothstep(0.04, 0.2, baseLinDepth) * smoothstep(0.56, 0.28, uv.y) * smoothstep(0.08, 0.25, uv.y);
    float mWaveX = sin(uv.y * 170.0 - uTime * 9.5 + sin(uv.x * 24.0) * 1.4);
    float mWaveY = cos(uv.x * 55.0 - uTime * 5.2);
    hazeOffset += vec2(mWaveX * 0.0014, mWaveY * 0.0009) * horizonBand * uHeatHazeRoad;
  }

  vec2 sampleUv = clamp(uv + hazeOffset, 0.001, 0.999);
  float centerMask = texture2D(tMask, sampleUv).r;
  // Dilate mask check so background motion blur never bleeds across sharp vehicle/taillight edges
  float maskHalo = max(
    centerMask,
    max(
      max(texture2D(tMask, sampleUv + vec2(0.0075, 0.0)).r, texture2D(tMask, sampleUv - vec2(0.0075, 0.0)).r),
      max(
        max(texture2D(tMask, sampleUv + vec2(0.0, 0.009)).r, texture2D(tMask, sampleUv - vec2(0.0, 0.009)).r),
        max(texture2D(tMask, sampleUv + vec2(0.006, 0.007)).r, texture2D(tMask, sampleUv - vec2(0.006, 0.007)).r)
      )
    )
  );

  // 2. Per-Object / Vehicle-Locked Motion Blur (asphalt & trees smear, car & bike STAY SHARP!)
  vec3 color = texture2D(tColor, sampleUv).rgb;
  if (uBlurStrength > 0.005 && maskHalo < 0.45 && baseDepth01 < 0.9995) {
    vec3 worldP = reconstructWorldPos(sampleUv, baseDepth01);
    vec4 prevClip = uPrevViewProj * vec4(worldP, 1.0);
    vec2 prevUv = (prevClip.xy / max(abs(prevClip.w), 1e-5)) * 0.5 + 0.5;
    vec2 vel = (sampleUv - prevUv) * uBlurStrength;
    float velLen = length(vel);
    if (velLen > 0.0012) {
      float maxVel = 0.032;
      if (velLen > maxVel) vel = vel * (maxVel / velLen);
      vec3 accum = color;
      float wSum = 1.0;
      const int SAMPLES = 8;
      for (int i = 1; i <= SAMPLES; i++) {
        float t = (float(i) / float(SAMPLES)) - 0.5;
        vec2 tapUv = clamp(sampleUv + vel * t * 1.45, 0.001, 0.999);
        float tapMask = texture2D(tMask, tapUv).r;
        // Reject taps landing on the sharp vehicle so it never ghosts into background!
        float w = 1.0 - step(0.5, tapMask);
        accum += texture2D(tColor, tapUv).rgb * w;
        wSum += w;
      }
      color = accum / max(wSum, 1.0);
    }
  }

  // 3. Volumetric Screen-Space God Rays (Crepuscular Sunbeams occluded by trees/mountains/buildings)
  if (uGodRayStrength > 0.01 && uSunVisibility > 0.01) {
    vec2 rayDelta = (uSunScreenPos - sampleUv) * (0.92 / max(uGodRaySteps, 1.0));
    // Interleaved gradient jitter eliminates banding rings
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec2 marchUv = sampleUv + rayDelta * jitter;
    float illumDecay = 1.0;
    vec3 shafts = vec3(0.0);
    for (int s = 0; s < 26; s++) {
      if (float(s) >= uGodRaySteps) break;
      marchUv += rayDelta;
      if (marchUv.x < 0.0 || marchUv.x > 1.0 || marchUv.y < 0.0 || marchUv.y > 1.0) break;
      float dTap = readDepth01(marchUv);
      float linD = linearizeDepth(dTap);
      // Sky pixels (far depth) emit clean sunlit beam energy; trees/cliffs/vehicles occlude it!
      float skyMask = smoothstep(0.66, 0.96, linD);
      vec3 tapCol = texture2D(tColor, marchUv).rgb;
      float lum = dot(tapCol, vec3(0.299, 0.587, 0.114));
      shafts += tapCol * skyMask * smoothstep(0.45, 1.25, lum) * illumDecay;
      illumDecay *= 0.935;
    }
    color += (shafts / max(uGodRaySteps, 1.0)) * uSunColor * uGodRayStrength * uSunVisibility * 1.65;
  }

  // 4. Subtle Soft HDR Optical Glare on Sun Glints / Sparkles / Headlights
  vec3 hi = max(color - vec3(1.18), vec3(0.0));
  color += hi * 0.14;

  // 5. ACESFilmic Tone Mapping + Linear-to-sRGB (single authoritative output pass!)
  gl_FragColor = vec4(linearToSrgb(acesFilm(color)), 1.0);
}
`;

function executePostFxFrame(
  renderer,
  worldScene,
  cam,
  targets,
  postMat,
  quadScene,
  quadCam,
  prevViewProj,
  curViewProj,
  hasPrevRef,
  tmpVec,
  tmpCamDir,
  prevClearColor,
  elapsedTime,
  csm,
  cp,
  isBike,
  s,
  graphicsQuality
) {
  csm?.update?.();

  const prevTone = renderer.toneMapping;
  const prevAutoClear = renderer.autoClear;
  renderer.autoClear = true;
  renderer.toneMapping = THREE.NoToneMapping;

  // 1. Main HDR scene render into color + DepthTexture
  cam.layers.set(0);
  renderer.setRenderTarget(targets.sceneRT);
  renderer.clear();
  renderer.render(worldScene, cam);

  // 2. Half-res sharp vehicle mask pass (Layer 1 = opaque car, superbike & rider meshes!)
  const prevOverride = worldScene.overrideMaterial;
  const prevBg = worldScene.background;
  renderer.getClearColor(prevClearColor);
  const prevClearAlpha = renderer.getClearAlpha();

  worldScene.overrideMaterial = targets.maskMat;
  worldScene.background = null;
  cam.layers.set(1);
  renderer.setRenderTarget(targets.maskRT);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.render(worldScene, cam);

  worldScene.overrideMaterial = prevOverride;
  worldScene.background = prevBg;
  renderer.setClearColor(prevClearColor, prevClearAlpha);
  cam.layers.set(0);

  // 3. Update PostFX uniforms
  cam.updateMatrixWorld();
  curViewProj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  if (!hasPrevRef.current) {
    prevViewProj.copy(curViewProj);
    hasPrevRef.current = true;
  }

  const u = postMat.uniforms;
  u.uCurInvViewProj.value.copy(curViewProj).invert();
  u.uPrevViewProj.value.copy(prevViewProj);
  u.uTime.value = elapsedTime;
  u.uNear.value = cam.near;
  u.uFar.value = cam.far;
  u.uSunColor.value.copy(SEASON_UNIFORMS.uSunColor.value);
  u.uGodRaySteps.value = graphicsQuality === "medium" ? 16 : 24;

  cam.getWorldDirection(tmpCamDir);
  const sunDotCam = tmpCamDir.dot(SEASON_UNIFORMS.uSunDir.value);
  u.uSunVisibility.value = THREE.MathUtils.smoothstep(sunDotCam, 0.02, 0.52);
  tmpVec.copy(cam.position).addScaledVector(SEASON_UNIFORMS.uSunDir.value, 480);
  tmpVec.project(cam);
  u.uSunScreenPos.value.set(tmpVec.x * 0.5 + 0.5, tmpVec.y * 0.5 + 0.5);

  u.uGodRayStrength.value = THREE.MathUtils.clamp(
    0.56 + s.summer * 0.34 - s.rain * 0.44 - s.snow * 0.2,
    0.08,
    0.92
  );
  u.uHeatHazeRoad.value = THREE.MathUtils.clamp(
    (0.28 + s.summer * 0.68) * (1 - Math.max(s.rain, s.snow)),
    0,
    0.95
  );

  if (cp) {
    const spd = Math.abs(cp.speed || 0);
    const fwdX = Math.sin(cp.yaw);
    const fwdZ = Math.cos(cp.yaw);
    const sideX = Math.cos(cp.yaw);
    const sideZ = -Math.sin(cp.yaw);
    const exList = isBike ? [[-0.22, 0.5, -0.78]] : [[-0.5, 0.28, -2.3], [0.5, 0.28, -2.3]];

    for (let i = 0; i < 2; i++) {
      if (i < exList.length) {
        const [lx, ly, lz] = exList[i];
        tmpVec.set(
          cp.x + sideX * lx + fwdX * lz,
          cp.y + ly,
          cp.z + sideZ * lx + fwdZ * lz
        );
        tmpVec.project(cam);
        if (tmpVec.z < 1) {
          u.uExhaustScreenPos.value[i].set(tmpVec.x * 0.5 + 0.5, tmpVec.y * 0.5 + 0.5);
        } else {
          u.uExhaustScreenPos.value[i].set(-1, -1);
        }
      } else {
        u.uExhaustScreenPos.value[i].set(-1, -1);
      }
    }
    u.uExhaustStrength.value = THREE.MathUtils.clamp(
      0.55 + Math.min(0.65, spd * 0.025) - s.rain * 0.35,
      0.15,
      1.15
    );
    u.uBlurStrength.value = THREE.MathUtils.smoothstep(spd, 2.8, 22.0) * 0.92;
  } else {
    u.uExhaustStrength.value = 0;
    u.uBlurStrength.value = 0;
  }

  // 4. Composite final PostFX pass directly to screen framebuffer
  renderer.setRenderTarget(null);
  renderer.toneMapping = prevTone;
  renderer.render(quadScene, quadCam);
  renderer.autoClear = prevAutoClear;

  prevViewProj.copy(curViewProj);
}

/**
 * Full-screen PostFX pipeline driving:
 * - Vehicle-locked Per-Object Motion Blur (car & bike stay tack sharp via Layer 1 mask!)
 * - Heat Haze Distortion (exhaust tips + Summer hot tarmac mirage)
 * - Volumetric Screen-Space God Rays (occluded by depth buffer + aligned to seasonal sun)
 * - Also ticks CSM cascade shadow updates immediately prior to the scene render!
 */
export function PostFXPipeline({
  csmRef,
  carPhysRef,
  vehicleTypeRef,
  seasonStateRef,
  graphicsQuality,
}) {
  const { gl, size } = useThree();

  const targets = useMemo(() => {
    const dpr = gl.getPixelRatio();
    const w = Math.max(1, Math.floor(size.width * dpr));
    const h = Math.max(1, Math.floor(size.height * dpr));
    const isWebGL2 = gl.capabilities.isWebGL2;

    const depthTex = new THREE.DepthTexture(w, h);
    depthTex.type = isWebGL2 ? THREE.UnsignedIntType : THREE.UnsignedShortType;
    depthTex.format = THREE.DepthFormat;

    const sceneRT = new THREE.WebGLRenderTarget(w, h, {
      type: isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      depthTexture: depthTex,
    });

    const maskRT = new THREE.WebGLRenderTarget(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)), {
      type: THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
    });

    const maskMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
    return { sceneRT, maskRT, depthTex, maskMat };
    // Re-created cleanly via resize below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl]);

  useEffect(() => {
    const dpr = gl.getPixelRatio();
    const w = Math.max(1, Math.floor(size.width * dpr));
    const h = Math.max(1, Math.floor(size.height * dpr));
    targets.sceneRT.setSize(w, h);
    targets.maskRT.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
  }, [gl, size.width, size.height, targets]);

  const quadScene = useMemo(() => new THREE.Scene(), []);
  const quadCam = useMemo(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), []);
  const quadGeo = useMemo(() => new THREE.PlaneGeometry(2, 2), []);

  const postMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: POST_VERT,
        fragmentShader: POST_FRAG,
        uniforms: {
          tColor: { value: targets.sceneRT.texture },
          tDepth: { value: targets.depthTex },
          tMask: { value: targets.maskRT.texture },
          uCurInvViewProj: { value: new THREE.Matrix4() },
          uPrevViewProj: { value: new THREE.Matrix4() },
          uSunScreenPos: { value: new THREE.Vector2(0.5, 0.8) },
          uSunVisibility: { value: 0 },
          uSunColor: { value: new THREE.Color("#fff5e0") },
          uGodRayStrength: { value: 0.45 },
          uBlurStrength: { value: 0 },
          uTime: { value: 0 },
          uHeatHazeRoad: { value: 0.35 },
          uExhaustScreenPos: {
            value: [new THREE.Vector2(-1, -1), new THREE.Vector2(-1, -1)],
          },
          uExhaustStrength: { value: 0 },
          uNear: { value: 0.15 },
          uFar: { value: 1200 },
          uExposure: { value: 1.06 },
          uGodRaySteps: { value: graphicsQuality === "medium" ? 16 : 24 },
        },
        depthTest: false,
        depthWrite: false,
      }),
    [targets, graphicsQuality]
  );

  useEffect(() => {
    const mesh = new THREE.Mesh(quadGeo, postMat);
    quadScene.add(mesh);
    return () => {
      quadScene.remove(mesh);
      quadGeo.dispose();
      postMat.dispose();
      targets.sceneRT.dispose();
      targets.maskRT.dispose();
      targets.depthTex.dispose();
      targets.maskMat.dispose();
    };
  }, [quadScene, quadGeo, postMat, targets]);

  const prevClearColor = useMemo(() => new THREE.Color(), []);
  const prevViewProjRef = useRef(new THREE.Matrix4());
  const curViewProjRef = useRef(new THREE.Matrix4());
  const hasPrevRef = useRef(false);
  const tmpVec = useMemo(() => new THREE.Vector3(), []);
  const tmpCamDir = useMemo(() => new THREE.Vector3(), []);

  // Priority 1 overrides default R3F render so PostFX renders cleanly once per frame!
  useFrame((state) => {
    const s = seasonStateRef?.current || { rain: 0, snow: 0, summer: 0 };
    executePostFxFrame(
      state.gl,
      state.scene,
      state.camera,
      targets,
      postMat,
      quadScene,
      quadCam,
      prevViewProjRef.current,
      curViewProjRef.current,
      hasPrevRef,
      tmpVec,
      tmpCamDir,
      prevClearColor,
      state.clock.elapsedTime,
      csmRef?.current,
      carPhysRef?.current,
      vehicleTypeRef?.current === "bike",
      s,
      graphicsQuality
    );
  }, 1);

  return null;
}

/**
 * Subtle 3D volumetric atmospheric sunbeam shafts drifting diagonally across the waterfall
 * and alpine valley clearings, aligned automatically to the seasonal sun direction!
 */
export function VolumetricSunShafts({ seasonStateRef }) {
  const groupRef = useRef(null);
  const matsRef = useRef([]);

  const shaftPositions = useMemo(
    () => [
      [-10, 14, 34, 6.5, 28],
      [-28, 16, 18, 5.2, 26],
      [18, 15, -24, 5.8, 26],
      [4, 15, -96, 6.2, 24],
    ],
    []
  );

  const shaftMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vNormal = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            float fresnel = pow(abs(dot(vNormal, vViewDir)), 1.7);
            float vertFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
            float alpha = fresnel * vertFade * uOpacity;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
        uniforms: {
          uColor: { value: new THREE.Color("#fff1bd") },
          uOpacity: { value: 0.085 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  useEffect(() => () => shaftMat.dispose(), [shaftMat]);

  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const quat = useMemo(() => new THREE.Quaternion(), []);

  useFrame(() => {
    const s = seasonStateRef?.current || { rain: 0, snow: 0, summer: 0 };
    quat.setFromUnitVectors(upVec, SEASON_UNIFORMS.uSunDir.value);
    const matRef = matsRef.current[0]?.material;
    if (matRef?.uniforms) {
      matRef.uniforms.uColor.value.copy(SEASON_UNIFORMS.uSunColor.value);
      matRef.uniforms.uOpacity.value = THREE.MathUtils.clamp(
        (0.075 + s.summer * 0.045) * (1 - s.rain * 0.85 - s.snow * 0.45),
        0.008,
        0.13
      );
    }
    matsRef.current.forEach((m) => {
      if (m) m.quaternion.copy(quat);
    });
  });

  return (
    <group ref={groupRef}>
      {shaftPositions.map(([x, y, z, r, h], idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            matsRef.current[idx] = el;
          }}
          position={[x, y, z]}
          material={shaftMat}
          renderOrder={3}
        >
          <cylinderGeometry args={[r * 0.38, r * 1.15, h, 16, 1, true]} />
        </mesh>
      ))}
    </group>
  );
}
