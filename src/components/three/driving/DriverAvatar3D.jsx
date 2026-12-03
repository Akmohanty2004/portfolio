import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PROFILE } from "../../../constants/portfolioData";

function createMaskedDriverFace(imgSrc) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  ctx.fillStyle = "#c88a64";
  ctx.fillRect(0, 0, 256, 256);

  if (typeof Image !== "undefined" && imgSrc) {
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, 256, 256);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(128, 128, 114, 122, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, -28, -8, 312, 312);
      ctx.restore();
      tex.needsUpdate = true;
    };
    img.src = imgSrc;
  }
  return tex;
}

/**
 * Articulated 3D Ashis Driver & On-Foot Explorer Avatar.
 * Supports standing welcome, walking to/into open car door, seated steering pose, and free-walk outside car.
 */
export function DriverAvatar3D({ avatarRef, animStateRef }) {
  const bodyRef = useRef(null);
  const headRef = useRef(null);
  const leftArmRef = useRef(null);
  const rightArmRef = useRef(null);
  const leftLegRef = useRef(null);
  const rightLegRef = useRef(null);
  const stridePhaseRef = useRef(0);

  const faceTex = useMemo(() => createMaskedDriverFace(PROFILE.photo), []);

  useEffect(() => {
    return () => {
      faceTex.dispose();
    };
  }, [faceTex]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const anim = animStateRef?.current;
    if (!anim || !avatarRef.current) return;

    avatarRef.current.visible = Boolean(anim.visible);
    if (!anim.visible) return;

    const sit = THREE.MathUtils.clamp(anim.sitAmount || 0, 0, 1);
    const walkSpeed = anim.walkSpeed || 0;
    const isWalking = walkSpeed > 0.25 && sit < 0.2;

    if (isWalking) {
      stridePhaseRef.current += dt * Math.min(12, 5 + walkSpeed * 1.4);
    }

    const phase = stridePhaseRef.current;
    const legSwing = isWalking ? Math.sin(phase) * 0.58 : 0;
    const armSwing = isWalking ? Math.sin(phase) * 0.44 : 0;

    if (bodyRef.current) {
      const bob = isWalking ? Math.abs(Math.cos(phase)) * 0.045 : Math.sin(t * 2) * 0.008 * (1 - sit);
      bodyRef.current.position.y = bob - sit * 0.56;
      bodyRef.current.rotation.x = sit * 0.08;
    }

    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(legSwing, -1.25, sit);
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(-legSwing, -1.25, sit);
    }

    const steerTilt = (anim.steerAngle || 0) * 0.45;
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(-armSwing, -1.02 + steerTilt, sit);
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(0.08, -0.16, sit);
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(armSwing, -1.02 - steerTilt, sit);
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(-0.08, 0.16, sit);
    }
    if (headRef.current) {
      headRef.current.rotation.y = sit * (anim.steerAngle || 0) * 0.55;
    }
  });

  return (
    <group ref={avatarRef} scale={0.94}>
      <group ref={bodyRef}>
        {/* Navy tailored suit jacket torso */}
        <mesh position={[0, 1.18, 0]} castShadow>
          <capsuleGeometry args={[0.2, 0.42, 8, 14]} />
          <meshStandardMaterial color="#1a305b" roughness={0.56} />
        </mesh>
        {/* Crisp shirt + tie */}
        <mesh position={[0, 1.28, 0.16]}>
          <boxGeometry args={[0.14, 0.24, 0.08]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.18, 0.2]}>
          <boxGeometry args={[0.045, 0.3, 0.025]} />
          <meshStandardMaterial color="#1e293b" roughness={0.42} />
        </mesh>

        {/* Head with Ashis real face likeness + glasses + styled hair */}
        <group ref={headRef} position={[0, 1.62, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.155, 20, 20]} />
            <meshStandardMaterial color="#c88a64" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0, 0.142]}>
            <circleGeometry args={[0.135, 24]} />
            <meshBasicMaterial map={faceTex} transparent />
          </mesh>
          <mesh position={[0, 0.06, -0.02]}>
            <sphereGeometry args={[0.162, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color="#111827" roughness={0.8} />
          </mesh>
        </group>

        {/* Arms */}
        <group ref={leftArmRef} position={[0.25, 1.38, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.065, 0.36, 6, 10]} />
            <meshStandardMaterial color="#1a305b" roughness={0.58} />
          </mesh>
          <mesh position={[0, -0.46, 0]}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color="#c88a64" roughness={0.55} />
          </mesh>
        </group>
        <group ref={rightArmRef} position={[-0.25, 1.38, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.065, 0.36, 6, 10]} />
            <meshStandardMaterial color="#1a305b" roughness={0.58} />
          </mesh>
          <mesh position={[0, -0.46, 0]}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color="#c88a64" roughness={0.55} />
          </mesh>
        </group>

        {/* Trousers & Shoes */}
        <group ref={leftLegRef} position={[0.1, 0.86, 0]}>
          <mesh position={[0, -0.38, 0]} castShadow>
            <capsuleGeometry args={[0.08, 0.62, 6, 12]} />
            <meshStandardMaterial color="#0f172a" roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.78, 0.04]} castShadow>
            <boxGeometry args={[0.11, 0.08, 0.22]} />
            <meshStandardMaterial color="#090d16" roughness={0.35} />
          </mesh>
        </group>
        <group ref={rightLegRef} position={[-0.1, 0.86, 0]}>
          <mesh position={[0, -0.38, 0]} castShadow>
            <capsuleGeometry args={[0.08, 0.62, 6, 12]} />
            <meshStandardMaterial color="#0f172a" roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.78, 0.04]} castShadow>
            <boxGeometry args={[0.11, 0.08, 0.22]} />
            <meshStandardMaterial color="#090d16" roughness={0.35} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
