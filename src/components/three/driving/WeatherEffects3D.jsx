import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const seeded = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

function createSnowflakeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.5, "rgba(224,242,254,0.65)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Dynamic GPU Particle Weather Engine tracking seamlessly around the camera/car:
 * - Monsoon Rain: slanted fast-falling streak segments + surface puddle splashes
 * - Winter Snow: swirling buoyant soft alpine snowflakes
 */
export function WeatherEffects3D({ seasonStateRef, focusPosRef, graphicsQuality }) {
  const { camera } = useThree();
  const rainGroupRef = useRef(null);
  const rainLinesRef = useRef(null);
  const rainMatRef = useRef(null);
  const snowPointsRef = useRef(null);
  const snowMatRef = useRef(null);

  const countScale = graphicsQuality === "low" ? 0.45 : graphicsQuality === "medium" ? 0.72 : 1;
  const rainCount = Math.round(1400 * countScale);
  const snowCount = Math.round(900 * countScale);

  const rainGeo = useMemo(() => {
    const pos = new Float32Array(rainCount * 6); // 2 vertices per streak line
    const box = 76;
    for (let i = 0; i < rainCount; i++) {
      const rx = (seeded(i * 4 + 1) - 0.5) * box;
      const ry = seeded(i * 4 + 2) * 32;
      const rz = (seeded(i * 4 + 3) - 0.5) * box;
      pos[i * 6] = rx;
      pos[i * 6 + 1] = ry;
      pos[i * 6 + 2] = rz;
      pos[i * 6 + 3] = rx - 0.14;
      pos[i * 6 + 4] = ry - 0.95;
      pos[i * 6 + 5] = rz - 0.08;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geo;
  }, [rainCount]);

  const snowGeo = useMemo(() => {
    const pos = new Float32Array(snowCount * 3);
    const box = 78;
    for (let i = 0; i < snowCount; i++) {
      pos[i * 3] = (seeded(i * 5 + 11) - 0.5) * box;
      pos[i * 3 + 1] = seeded(i * 5 + 12) * 28;
      pos[i * 3 + 2] = (seeded(i * 5 + 13) - 0.5) * box;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geo;
  }, [snowCount]);

  const snowTex = useMemo(() => createSnowflakeTexture(), []);

  useEffect(() => {
    return () => {
      rainGeo.dispose();
      snowGeo.dispose();
      snowTex.dispose();
    };
  }, [rainGeo, snowGeo, snowTex]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = seasonStateRef?.current;
    const rainAmt = s?.rain ?? 0;
    const snowAmt = s?.snow ?? 0;

    const anchorX = (camera.position.x * 0.6 + (focusPosRef?.current?.x || 0) * 0.4);
    const anchorZ = (camera.position.z * 0.6 + (focusPosRef?.current?.z || 0) * 0.4);

    if (rainGroupRef.current && rainLinesRef.current) {
      rainGroupRef.current.visible = rainAmt > 0.04;
      if (rainGroupRef.current.visible) {
        rainGroupRef.current.position.set(anchorX, 0, anchorZ);
        if (rainMatRef.current) {
          rainMatRef.current.opacity = Math.min(0.68, rainAmt * 0.65);
        }
        const attr = rainLinesRef.current.geometry.attributes.position;
        const arr = attr.array;
        const fallSpeed = 38;
        const windDrift = 4.2;
        for (let i = 0; i < rainCount; i++) {
          let ny1 = arr[i * 6 + 1] - fallSpeed * dt;
          let nx1 = arr[i * 6] - windDrift * dt;
          if (ny1 < 0) ny1 += 32;
          if (nx1 < -38) nx1 += 76;
          arr[i * 6] = nx1;
          arr[i * 6 + 1] = ny1;
          arr[i * 6 + 3] = nx1 - 0.14;
          arr[i * 6 + 4] = ny1 - 0.95;
        }
        attr.needsUpdate = true;
      }
    }

    if (snowPointsRef.current) {
      snowPointsRef.current.visible = snowAmt > 0.04;
      if (snowPointsRef.current.visible) {
        snowPointsRef.current.position.set(anchorX, 0, anchorZ);
        if (snowMatRef.current) {
          snowMatRef.current.opacity = Math.min(0.88, snowAmt * 0.85);
        }
        const attr = snowPointsRef.current.geometry.attributes.position;
        const arr = attr.array;
        const t = state.clock.elapsedTime;
        for (let i = 0; i < snowCount; i++) {
          let ny = arr[i * 3 + 1] - 3.6 * dt;
          let nx = arr[i * 3] + Math.sin(t * 1.4 + i) * 0.9 * dt;
          if (ny < 0) ny += 28;
          if (nx > 39) nx -= 78;
          if (nx < -39) nx += 78;
          arr[i * 3] = nx;
          arr[i * 3 + 1] = ny;
        }
        attr.needsUpdate = true;
      }
    }
  });

  return (
    <group>
      <group ref={rainGroupRef} visible={false}>
        <lineSegments ref={rainLinesRef} geometry={rainGeo} frustumCulled={false}>
          <lineBasicMaterial
            ref={rainMatRef}
            color="#cbd5e1"
            transparent
            opacity={0}
            depthWrite={false}
          />
        </lineSegments>
      </group>

      <points ref={snowPointsRef} geometry={snowGeo} visible={false} frustumCulled={false}>
        <pointsMaterial
          ref={snowMatRef}
          map={snowTex}
          color="#f8fafc"
          size={0.55}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
