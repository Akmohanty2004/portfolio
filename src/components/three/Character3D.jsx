import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PROFILE } from "../../constants/portfolioData";
import { shapeSectionProgress } from "../../constants/scrollChapters";

/**
 * Sculpted oval anatomical human head with custom frontal UV projection
 * so Ashis's real cutout face (`image.png`, 901x1746) wraps seamlessly around
 * his nose, cheeks, glasses, smile & beard with zero sticker seam.
 */
function buildSculptedHeadGeometry() {
  const geo = new THREE.SphereGeometry(0.145, 40, 32);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const yNorm = y / 0.145;
    const jawTaper = yNorm < 0 ? 1 - Math.pow(-yNorm, 1.35) * 0.24 : 1 - Math.pow(yNorm, 2.2) * 0.06;
    const cheekBoost = Math.exp(-Math.pow((yNorm + 0.08) / 0.35, 2)) * (z > 0 ? 0.06 : 0.0);

    x *= 0.88 * jawTaper + cheekBoost * 0.3;
    y *= 1.15;
    z *= 0.96;

    if (z > 0.04) {
      const noseAmt = Math.exp(-Math.pow(x / 0.025, 2) - Math.pow((y + 0.008) / 0.032, 2));
      const chinAmt = Math.exp(-Math.pow(x / 0.04, 2) - Math.pow((y + 0.11) / 0.035, 2));
      z += noseAmt * 0.017 + chinAmt * 0.009;
    }

    pos.setXYZ(i, x, y, z);

    if (z >= 0) {
      const u = THREE.MathUtils.clamp(0.5 + (x / (0.145 * 0.98)) * 0.44, 0.02, 0.98);
      const v = THREE.MathUtils.clamp(0.49 + (y / (0.145 * 1.18)) * 0.46, 0.02, 0.98);
      uv.setXY(i, u, v);
    } else {
      uv.setXY(i, 0.02, 0.96);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

function createAshisHeadTexture(imgSrc, onSkinSampled) {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");

  const defaultSkin = "#b6806b";
  ctx.fillStyle = defaultSkin;
  ctx.fillRect(0, 0, S, S);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  let cancelled = false;
  if (typeof Image !== "undefined" && imgSrc) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      try {
        const probe = document.createElement("canvas");
        probe.width = img.naturalWidth || 901;
        probe.height = img.naturalHeight || 1746;
        const pCtx = probe.getContext("2d");
        pCtx.drawImage(img, 0, 0);

        const isFullCutout = probe.height > probe.width * 1.4;
        const sx = isFullCutout ? 350 : 28;
        const sy = isFullCutout ? 22 : 12;
        const sw = isFullCutout ? 182 : Math.max(120, probe.width - 56);
        const sh = isFullCutout ? 224 : Math.max(140, probe.height - 48);

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let cnt = 0;
        const sX0 = isFullCutout ? 418 : Math.round(probe.width * 0.42);
        const sY0 = isFullCutout ? 132 : Math.round(probe.height * 0.42);
        const d = pCtx.getImageData(sX0, sY0, 48, 38).data;
        for (let i = 0; i < d.length; i += 16) {
          if (d[i + 3] > 200) {
            rSum += d[i];
            gSum += d[i + 1];
            bSum += d[i + 2];
            cnt++;
          }
        }
        const skinHex =
          cnt > 0
            ? `#${[rSum / cnt, gSum / cnt, bSum / cnt]
                .map((v) => Math.min(255, Math.round(v)).toString(16).padStart(2, "0"))
                .join("")}`
            : defaultSkin;

        ctx.fillStyle = skinHex;
        ctx.fillRect(0, 0, S, S);
        ctx.fillStyle = "#161518";
        ctx.fillRect(0, 0, 64, 64);

        const faceCanvas = document.createElement("canvas");
        faceCanvas.width = S;
        faceCanvas.height = S;
        const fCtx = faceCanvas.getContext("2d");
        fCtx.drawImage(img, sx, sy, sw, sh, 44, 18, S - 88, S - 36);

        fCtx.globalCompositeOperation = "destination-in";
        const mask = fCtx.createRadialGradient(S * 0.5, S * 0.52, S * 0.25, S * 0.5, S * 0.52, S * 0.46);
        mask.addColorStop(0, "rgba(255,255,255,1)");
        mask.addColorStop(0.76, "rgba(255,255,255,0.96)");
        mask.addColorStop(0.92, "rgba(255,255,255,0.45)");
        mask.addColorStop(1, "rgba(255,255,255,0)");
        fCtx.fillStyle = mask;
        fCtx.fillRect(0, 0, S, S);

        ctx.drawImage(faceCanvas, 0, 0);
        tex.needsUpdate = true;
        onSkinSampled?.(skinHex);
      } catch {
        // Fallback skin tone remains cleanly visible
      }
    };
    img.onerror = () => {};
    img.src = imgSrc;
  }

  return {
    tex,
    cancel: () => {
      cancelled = true;
      tex.dispose();
    },
  };
}

function setGroupOpacity(group, alpha) {
  if (!group) return;
  group.visible = alpha > 0.01;
  if (!group.visible) return;
  group.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      const base = typeof obj.userData?.baseOpacity === "number" ? obj.userData.baseOpacity : 1;
      obj.material.transparent = alpha < 0.99 || base < 1;
      obj.material.opacity = base * alpha;
    }
  });
}

/**
 * Unified Character System matching Ashis's exact full-body portrait (`image.png`):
 * 1) Hero Stand (z = 0): Crisp full-body Ashis cutout.
 * 2) Journey Traveler: Sculpted photorealistic 3D Ashis with UV-wrapped real face, layered hair quiff,
 *    3D eyeglass temples, real neck, tailored V-lapel navy suit, belt, wristwatch & Oxford shoes.
 * 3) Finale Transformation (z = -210.6): Walking 3D Ashis turns front, performs respectful 🙏 Namaskar bow,
 *    and cross-dissolves smoothly into smiling full-body Ashis cutout.
 */
export function Character3D({ scrollProgressRef, themeBlendRef, reducedMotion }) {
  const heroPhotoGroupRef = useRef(null);
  const heroRingMeshRef = useRef(null);
  const heroRingMatRef = useRef(null);
  const finalePhotoGroupRef = useRef(null);
  const finaleRingRef = useRef(null);
  const finaleRingMatRef = useRef(null);

  const rigRootRef = useRef(null);
  const bodyBounceRef = useRef(null);
  const headRef = useRef(null);
  const leftArmRef = useRef(null);
  const rightArmRef = useRef(null);
  const leftLegRef = useRef(null);
  const rightLegRef = useRef(null);
  const leftKneeRef = useRef(null);
  const rightKneeRef = useRef(null);
  const namaskarHandsRef = useRef(null);
  const [skinHex, setSkinHex] = useState("#b6806b");

  const prevScrollRef = useRef(0);
  const walkPhaseRef = useRef(0);
  const walkBlendRef = useRef(0);

  const ringColors = useMemo(
    () => ({
      nightRing: new THREE.Color("#38bdf8"),
      dayRing: new THREE.Color("#eab308"),
    }),
    []
  );

  const headGeo = useMemo(() => buildSculptedHeadGeometry(), []);
  const assets = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const full = loader.load(PROFILE.fullBodyPhoto);
    full.colorSpace = THREE.SRGBColorSpace;
    const face = createAshisHeadTexture(PROFILE.fullBodyPhoto || PROFILE.photo, setSkinHex);
    return { full, face };
  }, []);

  useEffect(() => {
    return () => {
      headGeo.dispose();
      assets.full.dispose();
      assets.face.cancel();
    };
  }, [headGeo, assets]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const rawProgress = THREE.MathUtils.clamp(scrollProgressRef?.current || 0, 0, 1);
    const progress = shapeSectionProgress(rawProgress);

    const vel = Math.abs(rawProgress - prevScrollRef.current) / Math.max(dt, 0.001);
    prevScrollRef.current = rawProgress;
    const inNamaskarZone = progress > 0.88;
    const isMoving = !reducedMotion && vel > 0.008 && !inNamaskarZone;

    walkBlendRef.current = THREE.MathUtils.lerp(
      walkBlendRef.current,
      isMoving ? 1 : 0,
      1 - Math.exp(-8 * dt)
    );
    if (isMoving) {
      walkPhaseRef.current += dt * Math.min(8 + vel * 24, 15);
    }

    if (heroPhotoGroupRef.current) {
      heroPhotoGroupRef.current.visible = progress < 0.095;
    }

    const turnProgress = THREE.MathUtils.clamp((progress - 0.855) / 0.055, 0, 1);
    const namaskarPose = THREE.MathUtils.clamp((progress - 0.885) / 0.045, 0, 1);
    const morphCutout = THREE.MathUtils.clamp((progress - 0.935) / 0.05, 0, 1);

    if (rigRootRef.current) {
      const rigVisible = progress >= 0.035 && morphCutout < 0.99;
      if (rigVisible) {
        const worldZ = THREE.MathUtils.lerp(0, -206.6, progress);
        const sideX = Math.sin(progress * Math.PI * 3.5) * 1.45;
        const detour = Math.exp(-Math.pow((progress - 0.625) / 0.055, 2));
        const baseX = sideX * (1 - detour) + -5.9 * detour;

        const finalX = THREE.MathUtils.lerp(baseX, 0, turnProgress);
        const finalZ = THREE.MathUtils.lerp(worldZ - 2.6, -210.6, turnProgress);
        const finalScale = THREE.MathUtils.lerp(1.42, 1.66, namaskarPose);

        rigRootRef.current.position.set(finalX, 0.05, finalZ);
        rigRootRef.current.rotation.y = THREE.MathUtils.lerp(Math.PI + baseX * 0.06, 0, turnProgress);
        rigRootRef.current.scale.setScalar(finalScale);
      }
      setGroupOpacity(rigRootRef.current, progress < 0.035 ? 0 : 1 - morphCutout);
    }

    if (finalePhotoGroupRef.current) {
      const targetScale = THREE.MathUtils.lerp(0.9, 0.98, morphCutout);
      finalePhotoGroupRef.current.position.set(
        0,
        0.24 + Math.sin(t * 1.5) * 0.015,
        THREE.MathUtils.lerp(-210.8, -210.6, morphCutout)
      );
      finalePhotoGroupRef.current.scale.setScalar(targetScale);
      setGroupOpacity(finalePhotoGroupRef.current, morphCutout);
    }

    if (finaleRingRef.current) {
      finaleRingRef.current.rotation.z = t * 0.45;
    }

    const b = THREE.MathUtils.clamp(themeBlendRef?.current ?? 0, 0, 1);
    const heroRingOpacity = Math.max(0, (1 - b) * 0.72);
    if (heroRingMeshRef.current) {
      heroRingMeshRef.current.visible = heroRingOpacity > 0.01;
    }
    if (heroRingMatRef.current) {
      heroRingMatRef.current.opacity = heroRingOpacity;
    }
    if (finaleRingMatRef.current) {
      finaleRingMatRef.current.color.lerpColors(ringColors.nightRing, ringColors.dayRing, b);
    }

    const wb = walkBlendRef.current * (1 - turnProgress);
    const phase = walkPhaseRef.current;
    const legSwing = Math.sin(phase) * 0.54 * wb;
    const armSwing = Math.sin(phase) * 0.4 * wb;

    if (bodyBounceRef.current) {
      const strideBob = Math.abs(Math.cos(phase)) * 0.05 * wb;
      const idleBreath = Math.sin(t * 2.1) * 0.01 * (1 - wb);
      const bowSink = -0.03 * namaskarPose;
      bodyBounceRef.current.position.y = strideBob + idleBreath + bowSink;
      bodyBounceRef.current.rotation.x = namaskarPose * (0.08 + Math.sin(t * 2.4) * 0.02);
    }
    if (leftLegRef.current) leftLegRef.current.rotation.x = legSwing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -legSwing;
    if (leftKneeRef.current) leftKneeRef.current.rotation.x = Math.max(0, -Math.cos(phase) * 0.44 * wb);
    if (rightKneeRef.current) rightKneeRef.current.rotation.x = Math.max(0, Math.cos(phase) * 0.44 * wb);

    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(-armSwing, -1.04, namaskarPose);
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(0.06, 0.5, namaskarPose);
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(armSwing, -1.04, namaskarPose);
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(-0.06, -0.5, namaskarPose);
    }
    if (namaskarHandsRef.current) {
      namaskarHandsRef.current.visible = namaskarPose > 0.35;
      namaskarHandsRef.current.scale.setScalar(namaskarPose);
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.9) * 0.07 * (1 - namaskarPose);
      headRef.current.rotation.x = namaskarPose * (0.15 + Math.sin(t * 2.4) * 0.03);
    }
  });

  const suitColor = "#1a2e54";
  const trouserColor = "#142442";
  const hairColor = "#141417";

  return (
    <>
      {/* 1. Original Un-Stretched Full-Body Cutout on Hero Platform */}
      <group ref={heroPhotoGroupRef} position={[0, 0.14, 0]}>
        <mesh position={[0, 2.2, 0]}>
          <planeGeometry args={[2.28, 4.4]} />
          <meshBasicMaterial
            map={assets.full}
            transparent
            alphaTest={0.1}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh ref={heroRingMeshRef} rotation={[1.28, 0.35, 0]} position={[0, 1.95, 0]}>
          <torusGeometry args={[1.68, 0.022, 16, 80]} />
          <meshBasicMaterial
            ref={heroRingMatRef}
            color="#38bdf8"
            transparent
            opacity={0.72}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* 2. Sculpted Photorealistic 3D Ashis Traveler + 🙏 Namaskar Animation */}
      <group ref={rigRootRef} visible={false} scale={1.42}>
        <group ref={bodyBounceRef}>
          <mesh position={[0, 1.13, 0]} castShadow>
            <capsuleGeometry args={[0.175, 0.33, 8, 18]} />
            <meshStandardMaterial color={suitColor} roughness={0.68} metalness={0.04} />
          </mesh>
          <mesh position={[0, 1.34, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <capsuleGeometry args={[0.11, 0.25, 6, 14]} />
            <meshStandardMaterial color={suitColor} roughness={0.68} metalness={0.04} />
          </mesh>
          <mesh position={[0, 1.29, 0.142]}>
            <boxGeometry args={[0.155, 0.25, 0.065]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.62} />
          </mesh>
          {[-0.052, 0.052].map((cx) => (
            <mesh
              key={cx}
              position={[cx, 1.445, 0.095]}
              rotation={[0.28, cx > 0 ? -0.4 : 0.4, cx > 0 ? 0.35 : -0.35]}
            >
              <boxGeometry args={[0.068, 0.05, 0.036]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.58} />
            </mesh>
          ))}
          <mesh position={[0, 1.41, 0.172]}>
            <octahedronGeometry args={[0.025, 1]} />
            <meshStandardMaterial color="#1f2937" roughness={0.4} metalness={0.12} />
          </mesh>
          <mesh position={[0, 1.22, 0.176]} rotation={[-0.03, 0, 0]}>
            <boxGeometry args={[0.04, 0.32, 0.016]} />
            <meshStandardMaterial color="#1f2937" roughness={0.44} metalness={0.1} />
          </mesh>
          {[-0.088, 0.088].map((lx) => (
            <mesh
              key={lx}
              position={[lx, 1.28, 0.16]}
              rotation={[0.04, lx > 0 ? -0.22 : 0.22, lx > 0 ? -0.3 : 0.3]}
            >
              <boxGeometry args={[0.072, 0.28, 0.034]} />
              <meshStandardMaterial color="#13223e" roughness={0.62} />
            </mesh>
          ))}
          <mesh position={[0, 0.92, 0]}>
            <cylinderGeometry args={[0.172, 0.178, 0.052, 20]} />
            <meshStandardMaterial color="#111318" roughness={0.35} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.92, 0.174]}>
            <boxGeometry args={[0.054, 0.044, 0.018]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
          </mesh>

          {/* Pressed Palms 🙏 Center Accent During Namaskar */}
          <group ref={namaskarHandsRef} position={[0, 1.34, 0.35]} visible={false}>
            <mesh position={[-0.016, 0, 0]} rotation={[0.2, 0, 0.15]}>
              <boxGeometry args={[0.025, 0.13, 0.075]} />
              <meshStandardMaterial color={skinHex} roughness={0.62} />
            </mesh>
            <mesh position={[0.016, 0, 0]} rotation={[0.2, 0, -0.15]}>
              <boxGeometry args={[0.025, 0.13, 0.075]} />
              <meshStandardMaterial color={skinHex} roughness={0.62} />
            </mesh>
            <mesh position={[0, 0.02, 0.02]} userData={{ baseOpacity: 0.45 }}>
              <torusGeometry args={[0.14, 0.012, 10, 32]} />
              <meshBasicMaterial color="#fde047" transparent opacity={0.45} depthWrite={false} />
            </mesh>
          </group>

          {/* Sculpted anatomical neck cleanly separating blazer shoulders from chin/jaw */}
          <mesh position={[0, 1.505, 0.008]} castShadow>
            <cylinderGeometry args={[0.054, 0.064, 0.13, 16]} />
            <meshStandardMaterial color={skinHex} roughness={0.64} />
          </mesh>

          {/* Sculpted Photorealistic Ashis Head */}
          <group ref={headRef} position={[0, 1.665, 0.01]}>
            <mesh geometry={headGeo} castShadow receiveShadow>
              <meshStandardMaterial map={assets.face.tex} roughness={0.65} metalness={0.02} />
            </mesh>
            {[-0.132, 0.132].map((ex) => (
              <mesh
                key={ex}
                position={[ex, -0.008, -0.012]}
                rotation={[0, ex > 0 ? 0.25 : -0.25, ex > 0 ? -0.1 : 0.1]}
              >
                <sphereGeometry args={[0.032, 12, 10]} />
                <meshStandardMaterial color={skinHex} roughness={0.65} />
              </mesh>
            ))}
            <mesh position={[0, 0.028, -0.028]}>
              <sphereGeometry args={[0.146, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
              <meshStandardMaterial color={hairColor} roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.02, -0.088]}>
              <sphereGeometry args={[0.118, 16, 12]} />
              <meshStandardMaterial color={hairColor} roughness={0.84} />
            </mesh>
            {[-0.12, 0.12].map((hx) => (
              <mesh key={hx} position={[hx, 0.048, 0.015]} rotation={[0.15, 0, hx > 0 ? -0.22 : 0.22]}>
                <capsuleGeometry args={[0.026, 0.075, 5, 8]} />
                <meshStandardMaterial color={hairColor} roughness={0.82} />
              </mesh>
            ))}
            <mesh position={[-0.012, 0.138, 0.042]} rotation={[0.28, -0.12, -0.28]} castShadow>
              <capsuleGeometry args={[0.056, 0.115, 8, 14]} />
              <meshStandardMaterial color={hairColor} roughness={0.76} />
            </mesh>
            <mesh position={[0.038, 0.148, 0.055]} rotation={[0.38, 0.18, -0.45]} castShadow>
              <capsuleGeometry args={[0.048, 0.095, 8, 12]} />
              <meshStandardMaterial color="#1d1b20" roughness={0.72} />
            </mesh>
            {[-0.098, 0.098].map((tx) => (
              <mesh
                key={tx}
                position={[tx * 1.12, 0.012, 0.052]}
                rotation={[0.02, tx > 0 ? 0.22 : -0.22, 0]}
              >
                <boxGeometry args={[0.008, 0.01, 0.135]} />
                <meshStandardMaterial color="#111318" roughness={0.28} metalness={0.4} />
              </mesh>
            ))}
            {[-0.045, 0.045].map((lx) => (
              <mesh key={lx} position={[lx, 0.012, 0.142]} userData={{ baseOpacity: 0.14 }}>
                <planeGeometry args={[0.058, 0.034]} />
                <meshPhysicalMaterial
                  color="#93c5fd"
                  transparent
                  opacity={0.14}
                  roughness={0.05}
                  metalness={0.2}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>

          {/* Left Arm + Watch */}
          <group ref={leftArmRef} position={[-0.238, 1.35, 0]}>
            <mesh position={[0, -0.21, 0]} castShadow>
              <capsuleGeometry args={[0.06, 0.35, 6, 12]} />
              <meshStandardMaterial color={suitColor} roughness={0.68} />
            </mesh>
            <mesh position={[0, -0.39, 0]}>
              <cylinderGeometry args={[0.048, 0.048, 0.03, 12]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.55} />
            </mesh>
            <mesh position={[0, -0.415, 0]}>
              <cylinderGeometry args={[0.052, 0.052, 0.022, 14]} />
              <meshStandardMaterial color="#111318" metalness={0.75} roughness={0.28} />
            </mesh>
            <mesh position={[0, -0.46, 0]}>
              <sphereGeometry args={[0.049, 10, 10]} />
              <meshStandardMaterial color={skinHex} roughness={0.62} />
            </mesh>
          </group>

          {/* Right Arm */}
          <group ref={rightArmRef} position={[0.238, 1.35, 0]}>
            <mesh position={[0, -0.21, 0]} castShadow>
              <capsuleGeometry args={[0.06, 0.35, 6, 12]} />
              <meshStandardMaterial color={suitColor} roughness={0.68} />
            </mesh>
            <mesh position={[0, -0.39, 0]}>
              <cylinderGeometry args={[0.048, 0.048, 0.03, 12]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.55} />
            </mesh>
            <mesh position={[0, -0.46, 0]}>
              <sphereGeometry args={[0.049, 10, 10]} />
              <meshStandardMaterial color={skinHex} roughness={0.62} />
            </mesh>
          </group>

          {/* Left Leg */}
          <group ref={leftLegRef} position={[-0.095, 0.87, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.076, 0.34, 6, 14]} />
              <meshStandardMaterial color={trouserColor} roughness={0.72} />
            </mesh>
            <group ref={leftKneeRef} position={[0, -0.42, 0]}>
              <mesh position={[0, -0.19, 0]} castShadow>
                <capsuleGeometry args={[0.068, 0.32, 6, 14]} />
                <meshStandardMaterial color={trouserColor} roughness={0.72} />
              </mesh>
              <mesh position={[0, -0.39, 0.045]} castShadow>
                <boxGeometry args={[0.105, 0.078, 0.22]} />
                <meshStandardMaterial color="#0b0d11" roughness={0.28} metalness={0.18} />
              </mesh>
            </group>
          </group>

          {/* Right Leg */}
          <group ref={rightLegRef} position={[0.095, 0.87, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.076, 0.34, 6, 14]} />
              <meshStandardMaterial color={trouserColor} roughness={0.72} />
            </mesh>
            <group ref={rightKneeRef} position={[0, -0.42, 0]}>
              <mesh position={[0, -0.19, 0]} castShadow>
                <capsuleGeometry args={[0.068, 0.32, 6, 14]} />
                <meshStandardMaterial color={trouserColor} roughness={0.72} />
              </mesh>
              <mesh position={[0, -0.39, 0.045]} castShadow>
                <boxGeometry args={[0.105, 0.078, 0.22]} />
                <meshStandardMaterial color="#0b0d11" roughness={0.28} metalness={0.18} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* 3. Grand Finale Smiling Full-Body Ashis */}
      <group ref={finalePhotoGroupRef} visible={false} position={[0, 0.24, -210.6]}>
        <mesh position={[0, 2.2, 0]}>
          <planeGeometry args={[2.28, 4.4]} />
          <meshBasicMaterial
            map={assets.full}
            transparent
            alphaTest={0.1}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh
          ref={finaleRingRef}
          rotation={[1.25, 0.2, 0]}
          position={[0, 2.05, -0.28]}
          userData={{ baseOpacity: 0.78 }}
        >
          <torusGeometry args={[1.82, 0.03, 16, 80]} />
          <meshBasicMaterial
            ref={finaleRingMatRef}
            color="#38bdf8"
            transparent
            opacity={0.78}
            depthWrite={false}
          />
        </mesh>
      </group>
    </>
  );
}
