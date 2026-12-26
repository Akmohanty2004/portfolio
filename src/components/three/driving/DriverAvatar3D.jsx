import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PROFILE } from "../../../constants/portfolioData";

/**
 * Generates a sculpted oval human head mesh with custom frontal UV projection
 * so Ashis's REAL face photograph wraps cleanly around the nose, cheeks, brow, beard & jaw
 * with zero flat sticker plane edge or stretching distortion.
 */
function buildSculptedHeadGeometry() {
  const geo = new THREE.SphereGeometry(0.145, 40, 32);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Sculpt anatomical skull / oval face / subtle jaw taper & cheekbone contour
    const yNorm = y / 0.145; // -1 chin .. +1 crown
    const jawTaper = yNorm < 0 ? 1 - Math.pow(-yNorm, 1.35) * 0.24 : 1 - Math.pow(yNorm, 2.2) * 0.06;
    const cheekBoost = Math.exp(-Math.pow((yNorm + 0.08) / 0.35, 2)) * (z > 0 ? 0.06 : 0.0);

    x *= 0.88 * jawTaper + cheekBoost * 0.3;
    y *= 1.15;
    z *= 0.96;

    // Subtle sculpted 3D nose bridge + brow ridge protrusion on front (+Z)
    if (z > 0.04) {
      const noseAmt = Math.exp(-Math.pow(x / 0.025, 2) - Math.pow((y + 0.008) / 0.032, 2));
      const chinAmt = Math.exp(-Math.pow(x / 0.04, 2) - Math.pow((y + 0.11) / 0.035, 2));
      z += noseAmt * 0.017 + chinAmt * 0.009;
    }

    pos.setXYZ(i, x, y, z);

    // Smooth frontal projection UV across +Z face, blended cleanly to hair/skin edge with ZERO seam stretching
    const radial = Math.max(0.001, Math.hypot(x, y));
    if (z >= -0.01) {
      const u = THREE.MathUtils.clamp(0.5 + (x / (0.145 * 1.02)) * 0.44, 0.04, 0.96);
      const v = THREE.MathUtils.clamp(0.5 + (y / (0.145 * 1.2)) * 0.45, 0.04, 0.96);
      uv.setXY(i, u, v);
    } else {
      // Spread rear vertices cleanly inside solid hair/skin zone (no single-point UV collapse seam!)
      const ru = THREE.MathUtils.clamp(0.08 + ((x / radial) * 0.04), 0.03, 0.15);
      const rv = THREE.MathUtils.clamp(0.9 + ((y / radial) * 0.04), 0.84, 0.96);
      uv.setXY(i, ru, rv);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a high-resolution wrapped head texture directly from Ashis's crisp cutout
 * portrait (`image.png`, 901x1746) with live-sampled skin color blending + feathered mask.
 */
function createAshisHeadTexture(imgSrc, onSkinSampled) {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");

  const defaultSkin = "#dfab90";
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
        // Full head crop preserving exact natural aspect ratio (no clipped hair, no wide stretch!)
        const sx = isFullCutout ? 346 : 20;
        const sy = isFullCutout ? 6 : 8;
        const sw = isFullCutout ? 190 : Math.max(120, probe.width - 40);
        const sh = isFullCutout ? 236 : Math.max(140, probe.height - 28);

        // Sample clean warm forehead skin pixels (completely above eyeglass frames & nose shadow!)
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let cnt = 0;
        const sX0 = isFullCutout ? 416 : Math.round(probe.width * 0.42);
        const sY0 = isFullCutout ? 74 : Math.round(probe.height * 0.25);
        const d = pCtx.getImageData(sX0, sY0, 48, 28).data;
        for (let i = 0; i < d.length; i += 8) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          // Reject dark hair/eyeglass frame pixels & transparent background
          if (d[i + 3] > 210 && r > 125 && r > g * 1.05 && g > b * 1.03) {
            rSum += r;
            gSum += g;
            bSum += b;
            cnt++;
          }
        }
        const skinHex =
          cnt > 6
            ? `#${[rSum / cnt, gSum / cnt, bSum / cnt]
                .map((v) => Math.min(255, Math.round(v)).toString(16).padStart(2, "0"))
                .join("")}`
            : defaultSkin;

        // Fill base canvas with clean real sampled skin tone
        ctx.fillStyle = skinHex;
        ctx.fillRect(0, 0, S, S);

        // Solid dark hair swatch at top-left quadrant for rear-head UVs
        ctx.fillStyle = "#161518";
        ctx.fillRect(0, 0, 112, 112);

        // Composite Ashis's real face preserving aspect ratio inside oval center
        const faceCanvas = document.createElement("canvas");
        faceCanvas.width = S;
        faceCanvas.height = S;
        const fCtx = faceCanvas.getContext("2d");

        const targetH = S * 0.94;
        const aspect = sw / sh;
        const drawW = Math.min(S * 0.88, targetH * aspect);
        const drawX = (S - drawW) * 0.5;
        const drawY = (S - targetH) * 0.5;
        fCtx.drawImage(img, sx, sy, sw, sh, drawX, drawY, drawW, targetH);

        // Crisp oval feather mask keeping jawline, beard & hairline sharp while melting into head skin
        fCtx.globalCompositeOperation = "destination-in";
        const mask = fCtx.createRadialGradient(S * 0.5, S * 0.5, S * 0.28, S * 0.5, S * 0.5, S * 0.48);
        mask.addColorStop(0, "rgba(255,255,255,1)");
        mask.addColorStop(0.82, "rgba(255,255,255,0.97)");
        mask.addColorStop(0.95, "rgba(255,255,255,0.42)");
        mask.addColorStop(1, "rgba(255,255,255,0)");
        fCtx.fillStyle = mask;
        fCtx.fillRect(0, 0, S, S);

        ctx.drawImage(faceCanvas, 0, 0);
        tex.needsUpdate = true;
        onSkinSampled?.(skinHex);
      } catch {
        // Keep base skin tone cleanly if canvas read fails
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

/**
 * Photorealistic Sculpted 3D Ashis Kumar Mohanty Avatar:
 * - Real cutout face (`image.png`) UV-wrapped seamlessly onto sculpted anatomical head geometry
 * - Live-sampled real skin tone matched across sculpted ears, neck & hands
 * - Layered swept-up dark quiff hairstyle & faded sides matching Ashis's real hair
 * - Sleek 3D rectangular eyeglass temples & subtle blue-AR lens highlights
 * - Tailored dark navy two-button suit, lapels, crisp white dress shirt, charcoal tie,
 *   leather belt with silver buckle, wristwatch & polished black Oxford shoes
 * - Generous seated clearance under the GT sports car roof canopy
 */
export function DriverAvatar3D({ avatarRef, animStateRef }) {
  const bodyRef = useRef(null);
  const headRef = useRef(null);
  const leftArmRef = useRef(null);
  const rightArmRef = useRef(null);
  const leftLegRef = useRef(null);
  const rightLegRef = useRef(null);
  const stridePhaseRef = useRef(0);
  const [skinHex, setSkinHex] = useState("#dfab90");

  const headGeo = useMemo(() => buildSculptedHeadGeometry(), []);
  const faceAsset = useMemo(
    () => createAshisHeadTexture(PROFILE.fullBodyPhoto || PROFILE.photo, setSkinHex),
    []
  );

  useEffect(() => {
    return () => {
      headGeo.dispose();
      faceAsset.cancel();
    };
  }, [headGeo, faceAsset]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const anim = animStateRef?.current;
    if (!anim || !avatarRef.current) return;

    avatarRef.current.visible = Boolean(anim.visible);
    if (!anim.visible) return;

    const sit = THREE.MathUtils.clamp(anim.sitAmount || 0, 0, 1);
    const bike = THREE.MathUtils.clamp(anim.bikeAmount || 0, 0, 1);
    const walkSpeed = anim.walkSpeed || 0;
    const isWalking = walkSpeed > 0.25 && sit < 0.2 && bike < 0.2;

    if (isWalking) {
      stridePhaseRef.current += dt * Math.min(12, 5 + walkSpeed * 1.4);
    }

    const phase = stridePhaseRef.current;
    const legSwing = isWalking ? Math.sin(phase) * 0.56 : 0;
    const armSwing = isWalking ? Math.sin(phase) * 0.42 : 0;

    if (bodyRef.current) {
      const bob = isWalking ? Math.abs(Math.cos(phase)) * 0.04 : Math.sin(t * 1.9) * 0.008 * (1 - sit) * (1 - bike);
      // Car: seated cleanly ON bucket cushion (no sinking below floorpan!). Bike: straddled forward tuck!
      bodyRef.current.position.y = bob - sit * 0.52 + bike * 0.02;
      bodyRef.current.rotation.x = sit * 0.05 + bike * 0.48;
    }

    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = bike > 0.1 ? -0.92 : THREE.MathUtils.lerp(legSwing, -1.32, sit);
      leftLegRef.current.rotation.z = bike > 0.1 ? 0.22 : 0;
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = bike > 0.1 ? -0.92 : THREE.MathUtils.lerp(-legSwing, -1.32, sit);
      rightLegRef.current.rotation.z = bike > 0.1 ? -0.22 : 0;
    }

    const steerTilt = (anim.steerAngle || 0) * 0.42;
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = bike > 0.1 ? -1.42 + steerTilt * 0.45 : THREE.MathUtils.lerp(-armSwing, -1.38 + steerTilt, sit);
      leftArmRef.current.rotation.z = bike > 0.1 ? -0.14 : THREE.MathUtils.lerp(0.08, -0.16, sit);
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = bike > 0.1 ? -1.42 - steerTilt * 0.45 : THREE.MathUtils.lerp(armSwing, -1.38 - steerTilt, sit);
      rightArmRef.current.rotation.z = bike > 0.1 ? 0.14 : THREE.MathUtils.lerp(-0.08, 0.16, sit);
    }
    if (headRef.current) {
      headRef.current.rotation.y =
        (sit + bike) * (anim.steerAngle || 0) * 0.55 + (1 - sit) * (1 - bike) * Math.sin(t * 0.65) * 0.1;
      headRef.current.rotation.x = bike > 0.1 ? -0.42 : (1 - sit) * Math.sin(t * 1.1) * 0.025;
    }
  });

  const suitColor = "#1a2e54";
  const trouserColor = "#142442";
  const hairColor = "#141417";

  return (
    <group ref={avatarRef} scale={0.92}>
      <group ref={bodyRef}>
        {/* ==================== TAILORED NAVY BLAZER TORSO & LAPELS ==================== */}
        <mesh position={[0, 1.13, 0]} castShadow>
          <capsuleGeometry args={[0.175, 0.33, 8, 18]} />
          <meshStandardMaterial color={suitColor} roughness={0.68} metalness={0.04} />
        </mesh>
        {/* Broad tailored shoulders (top cleanly below neck/chin at y=1.45) */}
        <mesh position={[0, 1.34, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[0.11, 0.25, 6, 14]} />
          <meshStandardMaterial color={suitColor} roughness={0.68} metalness={0.04} />
        </mesh>
        {/* Crisp white dress shirt V-front tucked neatly behind notched blazer lapels */}
        <mesh position={[0, 1.29, 0.152]}>
          <boxGeometry args={[0.155, 0.25, 0.048]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.62} />
        </mesh>
        {/* Folded white collar flaps hugging neck cleanly */}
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
        {/* Charcoal silk tie knot & tapered blade cleanly proud of shirt */}
        <mesh position={[0, 1.41, 0.184]}>
          <octahedronGeometry args={[0.024, 1]} />
          <meshStandardMaterial color="#1f2937" roughness={0.4} metalness={0.12} />
        </mesh>
        <mesh position={[0, 1.22, 0.186]}>
          <boxGeometry args={[0.038, 0.31, 0.014]} />
          <meshStandardMaterial color="#1f2937" roughness={0.44} metalness={0.1} />
        </mesh>
        {/* Sculpted angled blazer lapels creating authentic V-neck suit opening */}
        {[-0.088, 0.088].map((lx) => (
          <mesh
            key={lx}
            position={[lx, 1.28, 0.169]}
            rotation={[0.04, lx > 0 ? -0.22 : 0.22, lx > 0 ? -0.3 : 0.3]}
          >
            <boxGeometry args={[0.072, 0.28, 0.032]} />
            <meshStandardMaterial color="#13223e" roughness={0.62} />
          </mesh>
        ))}
        {/* Chest welt pocket accent */}
        <mesh position={[0.105, 1.29, 0.166]}>
          <boxGeometry args={[0.062, 0.015, 0.018]} />
          <meshStandardMaterial color="#0f1b33" roughness={0.55} />
        </mesh>
        {/* Black leather belt & silver buckle */}
        <mesh position={[0, 0.92, 0]}>
          <cylinderGeometry args={[0.172, 0.178, 0.052, 20]} />
          <meshStandardMaterial color="#111318" roughness={0.35} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.92, 0.174]}>
          <boxGeometry args={[0.054, 0.044, 0.018]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
        </mesh>

        {/* Sculpted anatomical neck cleanly separating torso from chin/jaw */}
        <mesh position={[0, 1.505, 0.008]} castShadow>
          <cylinderGeometry args={[0.054, 0.064, 0.13, 16]} />
          <meshStandardMaterial color={skinHex} roughness={0.64} />
        </mesh>

        {/* ==================== SCULPTED PHOTOREALISTIC ASHIS HEAD ==================== */}
        <group ref={headRef} position={[0, 1.665, 0.01]}>
          {/* Main UV-wrapped contoured head using real cutout face from image.png (LIT PBR!) */}
          <mesh geometry={headGeo} castShadow receiveShadow>
            <meshStandardMaterial
              map={faceAsset.tex}
              roughness={0.65}
              metalness={0.02}
            />
          </mesh>

          {/* Sculpted 3D Left & Right Ears */}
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

          {/* Natural Compact 3D Rear/Crown Hair Cap blending smoothly with Ashis's real photo */}
          <mesh position={[0, 0.036, -0.022]}>
            <sphereGeometry args={[0.136, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial color={hairColor} roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.008, -0.036]}>
            <sphereGeometry args={[0.122, 18, 14]} />
            <meshStandardMaterial color={hairColor} roughness={0.82} />
          </mesh>
          {/* Broad subtle front hair volume tucked flush into crown (no topknot silhouette from behind!) */}
          <mesh position={[0, 0.098, 0.056]} rotation={[0.18, 0, 0]} scale={[1.38, 0.62, 0.85]} castShadow>
            <sphereGeometry args={[0.068, 14, 10]} />
            <meshStandardMaterial color={hairColor} roughness={0.76} />
          </mesh>

          {/* Subtle black eyeglass side temple arms tucked neatly behind ears (no floating double lenses!) */}
          {[-0.122, 0.122].map((tx) => (
            <mesh
              key={tx}
              position={[tx, 0.012, 0.032]}
              rotation={[0.04, tx > 0 ? 0.08 : -0.08, 0]}
            >
              <boxGeometry args={[0.008, 0.01, 0.11]} />
              <meshStandardMaterial color="#111318" roughness={0.28} metalness={0.4} />
            </mesh>
          ))}
        </group>

        {/* ==================== ARMS, WATCH & HANDS ==================== */}
        <group ref={leftArmRef} position={[0.238, 1.35, 0]}>
          <mesh position={[0, -0.21, 0]} castShadow>
            <capsuleGeometry args={[0.06, 0.35, 6, 12]} />
            <meshStandardMaterial color={suitColor} roughness={0.68} />
          </mesh>
          {/* Crisp white shirt cuff */}
          <mesh position={[0, -0.39, 0]}>
            <cylinderGeometry args={[0.048, 0.048, 0.03, 12]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.55} />
          </mesh>
          {/* Black Dress Watch on Left Wrist (matching image.png) */}
          <mesh position={[0, -0.415, 0]}>
            <cylinderGeometry args={[0.052, 0.052, 0.022, 14]} />
            <meshStandardMaterial color="#111318" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.46, 0]}>
            <sphereGeometry args={[0.049, 10, 10]} />
            <meshStandardMaterial color={skinHex} roughness={0.62} />
          </mesh>
        </group>
        <group ref={rightArmRef} position={[-0.238, 1.35, 0]}>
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

        {/* ==================== SLIM NAVY TROUSERS & POLISHED OXFORD SHOES (soles flush at y=0) ==================== */}
        <group ref={leftLegRef} position={[0.095, 0.819, 0]}>
          <mesh position={[0, -0.38, 0]} castShadow>
            <capsuleGeometry args={[0.076, 0.62, 6, 14]} />
            <meshStandardMaterial color={trouserColor} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.78, 0.045]} castShadow>
            <boxGeometry args={[0.105, 0.078, 0.22]} />
            <meshStandardMaterial color="#0b0d11" roughness={0.28} metalness={0.18} />
          </mesh>
        </group>
        <group ref={rightLegRef} position={[-0.095, 0.819, 0]}>
          <mesh position={[0, -0.38, 0]} castShadow>
            <capsuleGeometry args={[0.076, 0.62, 6, 14]} />
            <meshStandardMaterial color={trouserColor} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.78, 0.045]} castShadow>
            <boxGeometry args={[0.105, 0.078, 0.22]} />
            <meshStandardMaterial color="#0b0d11" roughness={0.28} metalness={0.18} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
