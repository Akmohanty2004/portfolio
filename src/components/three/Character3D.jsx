import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PROFILE } from "../../constants/portfolioData";
import { shapeSectionProgress } from "../../constants/scrollChapters";

/**
 * Generates an oval soft-feathered face texture from Ashis's real portrait photo
 * so even the articulated 3D walking avatar shows Ashis's likeness closely.
 */
function createMaskedFaceTexture(imgSrc) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const paintFallback = () => {
    ctx.fillStyle = "#c88a64";
    ctx.fillRect(0, 0, 256, 256);
    tex.needsUpdate = true;
  };
  paintFallback();

  if (typeof Image !== "undefined" && imgSrc) {
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, 256, 256);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(128, 128, 114, 122, 0, 0, Math.PI * 2);
      ctx.clip();
      // Frame cleanly around face center in Picture1.jpg
      ctx.drawImage(img, -28, -8, 312, 312);
      ctx.restore();
      tex.needsUpdate = true;
    };
    img.src = imgSrc;
  }

  return tex;
}

function setGroupOpacity(group, alpha) {
  if (!group) return;
  group.visible = alpha > 0.01;
  if (!group.visible) return;
  group.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      const base = typeof obj.userData?.baseOpacity === "number" ? obj.userData.baseOpacity : 1;
      obj.material.transparent = true;
      obj.material.opacity = base * alpha;
    }
  });
}

/**
 * Unified Character System matching Ashis's exact full-body portrait:
 * 1) Hero Stand (z = 0): Crisp full-body Ashis cutout (image.png).
 * 2) Journey Traveler: Articulated 3D Ashis with real facial likeness, navy suit, black tie, glasses & watch.
 * 3) Finale Transformation (z = -209.2): Walking 3D Ashis turns to face the user, steps up close,
 *    folds hands in respectful 🙏 Namaskar bow, and cross-dissolves smoothly into smiling full-body Ashis + Namaskar crest.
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

  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const full = loader.load(PROFILE.fullBodyPhoto);
    full.colorSpace = THREE.SRGBColorSpace;
    const face = createMaskedFaceTexture(PROFILE.photo);
    return { full, face };
  }, []);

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

    // 1. Hero Cutout
    if (heroPhotoGroupRef.current) {
      heroPhotoGroupRef.current.visible = progress < 0.095;
    }

    // Finale Turn -> 🙏 Namaskar Bow -> Morph into Portfolio Full-Body Smiling Photo
    const turnProgress = THREE.MathUtils.clamp((progress - 0.855) / 0.055, 0, 1); // 0 -> 1 turning front
    const namaskarPose = THREE.MathUtils.clamp((progress - 0.885) / 0.045, 0, 1); // 0 -> 1 raising palms
    const morphCutout = THREE.MathUtils.clamp((progress - 0.935) / 0.05, 0, 1); // 0 -> 1 morph crossfade

    // 2. Rigged 3D Ashis Traveler + Animated Namaskar
    if (rigRootRef.current) {
      const rigVisible = progress >= 0.035 && morphCutout < 0.99;
      if (rigVisible) {
        const worldZ = THREE.MathUtils.lerp(0, -206.6, progress);
        const sideX = Math.sin(progress * Math.PI * 3.5) * 1.45;
        const detour = Math.exp(-Math.pow((progress - 0.625) / 0.055, 2));
        const baseX = sideX * (1 - detour) + -5.9 * detour;

        // Smoothly center in front of user & step onto Finale dais
        const finalX = THREE.MathUtils.lerp(baseX, 0, turnProgress);
        const finalZ = THREE.MathUtils.lerp(worldZ - 2.6, -210.6, turnProgress);
        const finalScale = THREE.MathUtils.lerp(1.38, 1.62, namaskarPose);

        rigRootRef.current.position.set(finalX, 0.05, finalZ);
        rigRootRef.current.rotation.y = THREE.MathUtils.lerp(Math.PI + baseX * 0.06, 0, turnProgress);
        rigRootRef.current.scale.setScalar(finalScale);
      }
      setGroupOpacity(rigRootRef.current, progress < 0.035 ? 0 : 1 - morphCutout);
    }

    // 3. Final Smiling Portfolio Photograph (centered cleanly atop Finale dais below navbar)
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

    // Joint Animation: Walking Stride blended smoothly into 🙏 Namaskar Pose
    const wb = walkBlendRef.current * (1 - turnProgress);
    const phase = walkPhaseRef.current;
    const legSwing = Math.sin(phase) * 0.55 * wb;
    const armSwing = Math.sin(phase) * 0.42 * wb;

    if (bodyBounceRef.current) {
      const strideBob = Math.abs(Math.cos(phase)) * 0.055 * wb;
      const idleBreath = Math.sin(t * 2.1) * 0.012 * (1 - wb);
      const bowSink = -0.03 * namaskarPose;
      bodyBounceRef.current.position.y = strideBob + idleBreath + bowSink;
      // Slight respectful forward upper-torso lean during Namaskar
      bodyBounceRef.current.rotation.x = namaskarPose * (0.08 + Math.sin(t * 2.4) * 0.02);
    }
    if (leftLegRef.current) leftLegRef.current.rotation.x = legSwing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -legSwing;
    if (leftKneeRef.current) leftKneeRef.current.rotation.x = Math.max(0, -Math.cos(phase) * 0.45 * wb);
    if (rightKneeRef.current) rightKneeRef.current.rotation.x = Math.max(0, Math.cos(phase) * 0.45 * wb);

    // Arms raise smoothly inward toward heart center to form 🙏 Namaskar!
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(-armSwing, -1.05, namaskarPose);
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(0.06, 0.52, namaskarPose);
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(armSwing, -1.05, namaskarPose);
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(-0.06, -0.52, namaskarPose);
    }
    if (namaskarHandsRef.current) {
      namaskarHandsRef.current.visible = namaskarPose > 0.35;
      namaskarHandsRef.current.scale.setScalar(namaskarPose);
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.9) * 0.07 * (1 - namaskarPose);
      headRef.current.rotation.x = namaskarPose * (0.16 + Math.sin(t * 2.4) * 0.035);
    }
  });

  const suitColor = "#1a305b";
  const shirtColor = "#f8fafc";
  const tieColor = "#1f2937";
  const skinColor = "#c88a64";
  const shoeColor = "#111827";

  return (
    <>
      {/* 1. Original Un-Stretched Full-Body Cutout on Hero Platform */}
      <group ref={heroPhotoGroupRef} position={[0, 0.14, 0]}>
        <mesh position={[0, 2.2, 0]}>
          <planeGeometry args={[2.28, 4.4]} />
          <meshBasicMaterial
            map={textures.full}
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

      {/* 2. Articulated Rigged 3D Ashis Traveler + 🙏 Namaskar Animation */}
      <group ref={rigRootRef} visible={false} scale={1.38}>
        <group ref={bodyBounceRef}>
          <mesh position={[0, 1.24, 0]} castShadow>
            <capsuleGeometry args={[0.23, 0.44, 8, 16]} />
            <meshStandardMaterial color={suitColor} roughness={0.58} />
          </mesh>
          <mesh position={[-0.085, 1.32, 0.19]} rotation={[0, 0, -0.22]}>
            <boxGeometry args={[0.06, 0.3, 0.04]} />
            <meshStandardMaterial color="#15264a" roughness={0.55} />
          </mesh>
          <mesh position={[0.085, 1.32, 0.19]} rotation={[0, 0, 0.22]}>
            <boxGeometry args={[0.06, 0.3, 0.04]} />
            <meshStandardMaterial color="#15264a" roughness={0.55} />
          </mesh>
          <mesh position={[0, 1.38, 0.17]}>
            <boxGeometry args={[0.16, 0.24, 0.1]} />
            <meshStandardMaterial color={shirtColor} roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.25, 0.23]}>
            <boxGeometry args={[0.052, 0.34, 0.03]} />
            <meshStandardMaterial color={tieColor} roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.07, 0.225]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.015, 12]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0, 0.96, 0]}>
            <cylinderGeometry args={[0.235, 0.235, 0.06, 16]} />
            <meshStandardMaterial color="#111827" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.96, 0.235]}>
            <boxGeometry args={[0.07, 0.05, 0.02]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
          </mesh>

          {/* Pressed Palms 🙏 Center Accent During Namaskar */}
          <group ref={namaskarHandsRef} position={[0, 1.34, 0.35]} visible={false}>
            <mesh position={[-0.016, 0, 0]} rotation={[0.2, 0, 0.15]}>
              <boxGeometry args={[0.025, 0.13, 0.075]} />
              <meshStandardMaterial color={skinColor} roughness={0.55} />
            </mesh>
            <mesh position={[0.016, 0, 0]} rotation={[0.2, 0, -0.15]}>
              <boxGeometry args={[0.025, 0.13, 0.075]} />
              <meshStandardMaterial color={skinColor} roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.02, 0.02]} userData={{ baseOpacity: 0.45 }}>
              <torusGeometry args={[0.14, 0.012, 10, 32]} />
              <meshBasicMaterial color="#fde047" transparent opacity={0.45} depthWrite={false} />
            </mesh>
          </group>

          {/* Head with Ashis's Real Portrait Overlay, Dark Hair & Glasses */}
          <group ref={headRef} position={[0, 1.72, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.17, 24, 24]} />
              <meshStandardMaterial color={skinColor} roughness={0.55} />
            </mesh>
            {/* Front Face Likeness Medallion */}
            <mesh position={[0, 0, 0.158]}>
              <circleGeometry args={[0.148, 24]} />
              <meshBasicMaterial map={textures.face} transparent />
            </mesh>
            <mesh position={[0, 0.08, -0.02]}>
              <sphereGeometry args={[0.176, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
              <meshStandardMaterial color="#111827" roughness={0.8} />
            </mesh>
            {[-0.055, 0.055].map((gx) => (
              <mesh key={gx} position={[gx, 0.02, 0.165]}>
                <boxGeometry args={[0.072, 0.04, 0.012]} />
                <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.2} />
              </mesh>
            ))}
          </group>

          {/* Left Arm + Watch */}
          <group ref={leftArmRef} position={[-0.31, 1.44, 0]}>
            <mesh position={[0, -0.24, 0]} castShadow>
              <capsuleGeometry args={[0.068, 0.38, 6, 12]} />
              <meshStandardMaterial color={suitColor} roughness={0.62} />
            </mesh>
            <mesh position={[0, -0.45, 0]}>
              <cylinderGeometry args={[0.065, 0.065, 0.04, 12]} />
              <meshStandardMaterial color="#111827" metalness={0.7} />
            </mesh>
            <mesh position={[0, -0.52, 0]}>
              <sphereGeometry args={[0.06, 12, 12]} />
              <meshStandardMaterial color={skinColor} roughness={0.6} />
            </mesh>
          </group>

          {/* Right Arm */}
          <group ref={rightArmRef} position={[0.31, 1.44, 0]}>
            <mesh position={[0, -0.24, 0]} castShadow>
              <capsuleGeometry args={[0.068, 0.38, 6, 12]} />
              <meshStandardMaterial color={suitColor} roughness={0.62} />
            </mesh>
            <mesh position={[0, -0.52, 0]}>
              <sphereGeometry args={[0.06, 12, 12]} />
              <meshStandardMaterial color={skinColor} roughness={0.6} />
            </mesh>
          </group>

          {/* Left Leg */}
          <group ref={leftLegRef} position={[-0.12, 0.9, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow>
              <capsuleGeometry args={[0.088, 0.36, 6, 12]} />
              <meshStandardMaterial color={suitColor} roughness={0.65} />
            </mesh>
            <group ref={leftKneeRef} position={[0, -0.44, 0]}>
              <mesh position={[0, -0.2, 0]} castShadow>
                <capsuleGeometry args={[0.075, 0.34, 6, 12]} />
                <meshStandardMaterial color={suitColor} roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.42, 0.05]} castShadow>
                <boxGeometry args={[0.12, 0.09, 0.24]} />
                <meshStandardMaterial color={shoeColor} roughness={0.35} />
              </mesh>
            </group>
          </group>

          {/* Right Leg */}
          <group ref={rightLegRef} position={[0.12, 0.9, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow>
              <capsuleGeometry args={[0.088, 0.36, 6, 12]} />
              <meshStandardMaterial color={suitColor} roughness={0.65} />
            </mesh>
            <group ref={rightKneeRef} position={[0, -0.44, 0]}>
              <mesh position={[0, -0.2, 0]} castShadow>
                <capsuleGeometry args={[0.075, 0.34, 6, 12]} />
                <meshStandardMaterial color={suitColor} roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.42, 0.05]} castShadow>
                <boxGeometry args={[0.12, 0.09, 0.24]} />
                <meshStandardMaterial color={shoeColor} roughness={0.35} />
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
            map={textures.full}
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
