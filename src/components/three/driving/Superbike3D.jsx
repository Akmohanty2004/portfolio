import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GltfModelSlot } from "./GltfModelSlot";
import {
  createCarbonFiberTexture,
  createCarContactShadowTexture,
  createLicensePlateTexture,
} from "./drivingTextures";
import { applyClearcoatFlakeShader } from "./pbrShaders";

const SPOKES = [0, 1, 2, 3, 4].map((i) => (i * Math.PI * 2) / 5);

function createBikeDashTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#050911";
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(18, 28);
  ctx.lineTo(238, 28);
  ctx.stroke();

  const barGrad = ctx.createLinearGradient(18, 0, 238, 0);
  barGrad.addColorStop(0, "#22c55e");
  barGrad.addColorStop(0.65, "#f59e0b");
  barGrad.addColorStop(1, "#ef4444");
  ctx.strokeStyle = barGrad;
  ctx.beginPath();
  ctx.moveTo(18, 28);
  ctx.lineTo(188, 28);
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 42px monospace";
  ctx.textAlign = "center";
  ctx.fillText("TRACK", 128, 86);
  ctx.fillStyle = "#38bdf8";
  ctx.font = "700 15px monospace";
  ctx.fillText("AKM RR-1000 · ABS ON", 128, 112);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Watertight sculpted loft helper for curved motorcycle fuel tank, nose fairing & tail cowl.
 */
function buildBikeLoft(rings) {
  const numRings = rings.length;
  const ptsPerRing = rings[0].length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r < numRings; r++) {
    const v = r / Math.max(1, numRings - 1);
    for (let p = 0; p < ptsPerRing; p++) {
      const [x, y, z] = rings[r][p];
      positions.push(x, y, z);
      uvs.push(p / ptsPerRing, v);
    }
  }
  for (let r = 0; r < numRings - 1; r++) {
    const a0 = r * ptsPerRing;
    const b0 = (r + 1) * ptsPerRing;
    for (let p = 0; p < ptsPerRing; p++) {
      const pn = (p + 1) % ptsPerRing;
      indices.push(a0 + p, b0 + p, a0 + pn);
      indices.push(a0 + pn, b0 + p, b0 + pn);
    }
  }

  let vol = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const i0 = indices[i] * 3, i1 = indices[i + 1] * 3, i2 = indices[i + 2] * 3;
    const ax = positions[i0], ay = positions[i0 + 1], az = positions[i0 + 2];
    const bx = positions[i1], by = positions[i1 + 1], bz = positions[i1 + 2];
    const cx = positions[i2], cy = positions[i2 + 1], cz = positions[i2 + 2];
    vol += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
  }
  if (vol < 0) {
    for (let i = 0; i < indices.length; i += 3) {
      const t = indices[i + 1];
      indices[i + 1] = indices[i + 2];
      indices[i + 2] = t;
    }
  }
  const addCap = (rIdx, rev) => {
    const base = positions.length / 3;
    let cx = 0, cy = 0, cz = 0;
    for (let p = 0; p < ptsPerRing; p++) {
      cx += rings[rIdx][p][0]; cy += rings[rIdx][p][1]; cz += rings[rIdx][p][2];
    }
    positions.push(cx / ptsPerRing, cy / ptsPerRing, cz / ptsPerRing);
    uvs.push(0.5, 0.5);
    const r0 = rIdx * ptsPerRing;
    for (let p = 0; p < ptsPerRing; p++) {
      const pn = (p + 1) % ptsPerRing;
      if (rev) indices.push(base, r0 + pn, r0 + p);
      else indices.push(base, r0 + p, r0 + pn);
    }
  };
  addCap(0, vol >= 0);
  addCap(numRings - 1, vol < 0);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Showroom-grade 1000cc Supersport Superbike ("AKM RR-1000"):
 * - Watertight sculpted lofted fuel tank, aerodynamic nose cowl & split-winglet supersport tail
 * - Twin MotoGP carbon downforce winglets & swept titanium headers into Akrapovic burnt-blue exhaust
 * - Clearcoat metallic flake paint (Rosso Corsa -> fiery scarlet-amber flop + sparkling micro-flakes)
 * - Live CubeCamera real-time environment reflections on paint, windscreen, gold forks & exhaust
 * - Braced aluminum swingarm, chain run, Öhlins mono-shock, forged Y-spoke wheels & wave discs
 * - Tagged with Layer 1 so PostFX keeps bike & rider razor sharp during high-speed motion blur!
 */
export function Superbike3D({ bikeRef, telemetryRef, timeOfDayRef, envMapRef, children }) {
  const leanGroupRef = useRef(null);
  const forkSteerRef = useRef(null);
  const frontWheelRef = useRef(null);
  const rearWheelRef = useRef(null);
  const brakeMatRef = useRef(null);
  const headMatRefs = useRef([]);
  const spotLRef = useRef(null);
  const spotRRef = useRef(null);
  const wheelSpin = useRef(0);
  const lastEnvMapRef = useRef(null);

  const targetL = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0.22, -0.25, 19);
    return o;
  }, []);
  const targetR = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(-0.22, -0.25, 19);
    return o;
  }, []);

  const assets = useMemo(() => {
    const carbonTex = createCarbonFiberTexture();
    const dashTex = createBikeDashTexture();
    const shadowTex = createCarContactShadowTexture();
    const plateTex = createLicensePlateTexture("OD 02 AK 9999");

    // Rosso Corsa Metallic Clearcoat Flake Paint (deep ruby -> fiery scarlet/amber flop + metal sparkles!)
    const paintMat = applyClearcoatFlakeShader(
      new THREE.MeshPhysicalMaterial({
        color: "#a30f18",
        metalness: 0.86,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.026,
        reflectivity: 1.0,
        envMapIntensity: 2.15,
      }),
      {
        flopColor: "#fb7185",
        flakeScale: 265.0,
        flakeStrength: 0.94,
        snowStrength: 0.14,
        wetStrength: 0.92,
      }
    );

    const carbonMat = new THREE.MeshPhysicalMaterial({
      map: carbonTex,
      roughness: 0.25,
      metalness: 0.52,
      clearcoat: 0.72,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.5,
    });

    const titaniumMat = new THREE.MeshStandardMaterial({
      color: "#d4dce6",
      metalness: 0.96,
      roughness: 0.14,
      envMapIntensity: 2.2,
    });

    const burntBlueMat = new THREE.MeshStandardMaterial({
      color: "#60a5fa",
      metalness: 0.95,
      roughness: 0.16,
      envMapIntensity: 2.0,
    });

    const goldForkMat = new THREE.MeshStandardMaterial({
      color: "#dfb83d",
      metalness: 0.94,
      roughness: 0.16,
      envMapIntensity: 2.1,
    });

    const windscreenMat = new THREE.MeshPhysicalMaterial({
      color: "#93c5fd",
      transparent: true,
      opacity: 0.44,
      roughness: 0.03,
      metalness: 0.24,
      clearcoat: 1.0,
      envMapIntensity: 2.3,
      side: THREE.DoubleSide,
    });

    const matteDarkMat = new THREE.MeshStandardMaterial({
      color: "#151921",
      roughness: 0.68,
      metalness: 0.3,
    });

    const tireMat = new THREE.MeshStandardMaterial({
      color: "#12151d",
      roughness: 0.82,
      metalness: 0.08,
    });

    // Sculpted teardrop motorcycle fuel tank with rider knee indentations
    const tankGeo = buildBikeLoft([
      [[-0.14, 0.74, -0.34], [0.14, 0.74, -0.34], [0.16, 0.82, -0.34], [0, 0.86, -0.34], [-0.16, 0.82, -0.34]],
      [[-0.19, 0.75, -0.14], [0.19, 0.75, -0.14], [0.22, 0.92, -0.14], [0, 1.03, -0.14], [-0.22, 0.92, -0.14]],
      [[-0.24, 0.76, 0.08], [0.24, 0.76, 0.08], [0.26, 0.96, 0.08], [0, 1.06, 0.08], [-0.26, 0.96, 0.08]],
      [[-0.2, 0.76, 0.26], [0.2, 0.76, 0.26], [0.21, 0.92, 0.26], [0, 0.99, 0.26], [-0.21, 0.92, 0.26]],
      [[-0.13, 0.76, 0.36], [0.13, 0.76, 0.36], [0.14, 0.87, 0.36], [0, 0.9, 0.36], [-0.14, 0.87, 0.36]],
    ]);

    // Aggressive sharp supersport split-duct tail cowl
    const tailGeo = buildBikeLoft([
      [[-0.04, 0.99, -1.0], [0.04, 0.99, -1.0], [0.06, 1.05, -1.0], [0, 1.07, -1.0], [-0.06, 1.05, -1.0]],
      [[-0.09, 0.92, -0.82], [0.09, 0.92, -0.82], [0.13, 1.01, -0.82], [0, 1.06, -0.82], [-0.13, 1.01, -0.82]],
      [[-0.12, 0.84, -0.58], [0.12, 0.84, -0.58], [0.16, 0.92, -0.58], [0, 0.96, -0.58], [-0.16, 0.92, -0.58]],
      [[-0.14, 0.76, -0.34], [0.14, 0.76, -0.34], [0.15, 0.82, -0.34], [0, 0.85, -0.34], [-0.15, 0.82, -0.34]],
    ]);

    // Sculpted aerodynamic front nose cowl
    const noseGeo = buildBikeLoft([
      [[-0.22, 0.78, 0.34], [0.22, 0.78, 0.34], [0.24, 0.95, 0.34], [0, 1.02, 0.34], [-0.24, 0.95, 0.34]],
      [[-0.23, 0.76, 0.62], [0.23, 0.76, 0.62], [0.21, 0.93, 0.62], [0, 0.98, 0.62], [-0.21, 0.93, 0.62]],
      [[-0.18, 0.78, 0.84], [0.18, 0.78, 0.84], [0.15, 0.89, 0.84], [0, 0.91, 0.84], [-0.15, 0.89, 0.84]],
    ]);

    // Side fairing aerodynamic gill panel
    const sideFairingShape = new THREE.Shape();
    sideFairingShape.moveTo(-0.2, 0.33);
    sideFairingShape.lineTo(0.56, 0.35);
    sideFairingShape.quadraticCurveTo(0.78, 0.62, 0.68, 0.9);
    sideFairingShape.lineTo(0.16, 0.86);
    sideFairingShape.quadraticCurveTo(-0.1, 0.65, -0.2, 0.33);
    sideFairingShape.closePath();

    const sideFairingGeo = new THREE.ExtrudeGeometry(sideFairingShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.018,
      bevelSegments: 4,
    });
    sideFairingGeo.rotateY(-Math.PI / 2);

    // Swept Akrapovic exhaust header pipe curve
    const headerGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.12, 0.42, 0.24),
        new THREE.Vector3(-0.17, 0.26, 0.05),
        new THREE.Vector3(-0.21, 0.25, -0.2),
        new THREE.Vector3(-0.22, 0.38, -0.34),
      ]),
      18,
      0.024,
      10,
      false
    );

    return {
      carbonTex,
      dashTex,
      shadowTex,
      plateTex,
      paintMat,
      carbonMat,
      titaniumMat,
      burntBlueMat,
      goldForkMat,
      windscreenMat,
      matteDarkMat,
      tireMat,
      tankGeo,
      tailGeo,
      noseGeo,
      sideFairingGeo,
      headerGeo,
    };
  }, []);

  // Enable Layer 1 on every opaque bike & rider mesh for razor-sharp per-object motion blur masking!
  useEffect(() => {
    const root = bikeRef?.current;
    if (!root) return;
    root.traverse((obj) => {
      if (obj.isMesh && !obj.material?.transparent) {
        obj.layers.enable(1);
      }
    });
  }, [bikeRef, children]);

  useEffect(() => {
    return () => {
      assets.carbonTex.dispose();
      assets.dashTex.dispose();
      assets.shadowTex.dispose();
      assets.plateTex.dispose();
      assets.paintMat.dispose();
      assets.carbonMat.dispose();
      assets.titaniumMat.dispose();
      assets.burntBlueMat.dispose();
      assets.goldForkMat.dispose();
      assets.windscreenMat.dispose();
      assets.matteDarkMat.dispose();
      assets.tireMat.dispose();
      assets.tankGeo.dispose();
      assets.tailGeo.dispose();
      assets.noseGeo.dispose();
      assets.sideFairingGeo.dispose();
      assets.headerGeo.dispose();
    };
  }, [assets]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const tel = telemetryRef?.current;
    if (!tel) return;

    // Bind live CubeCamera real-time reflection envMap
    const liveEnv = envMapRef?.current || null;
    if (liveEnv && liveEnv !== lastEnvMapRef.current) {
      lastEnvMapRef.current = liveEnv;
      [
        assets.paintMat,
        assets.carbonMat,
        assets.titaniumMat,
        assets.burntBlueMat,
        assets.goldForkMat,
        assets.windscreenMat,
      ].forEach((m) => {
        m.envMap = liveEnv;
        m.needsUpdate = true;
      });
    }

    if (leanGroupRef.current) {
      leanGroupRef.current.position.y = tel.suspBounce || 0;
      leanGroupRef.current.rotation.x = tel.pitch || 0;
      leanGroupRef.current.rotation.z = tel.roll || 0;
    }

    if (forkSteerRef.current) {
      forkSteerRef.current.rotation.y = (tel.steerAngle || 0) * 0.72;
    }

    wheelSpin.current += ((tel.speedMs || 0) / 0.31) * dt;
    if (frontWheelRef.current) frontWheelRef.current.rotation.x = wheelSpin.current;
    if (rearWheelRef.current) rearWheelRef.current.rotation.x = wheelSpin.current;

    if (brakeMatRef.current) {
      brakeMatRef.current.emissiveIntensity = tel.braking ? 4.4 : 1.3;
    }

    const dusk = THREE.MathUtils.clamp(((timeOfDayRef?.current ?? 0.16) - 0.44) / 0.4, 0, 1);
    const lightsOn = tel.occupied || dusk > 0.12;
    headMatRefs.current.forEach((m) => {
      if (m) m.emissiveIntensity = lightsOn ? 2.2 + dusk * 2.6 : 0.95;
    });
    const spotPower = lightsOn ? dusk * 44 + 9 : 0;
    if (spotLRef.current) spotLRef.current.intensity = spotPower;
    if (spotRRef.current) spotRRef.current.intensity = spotPower;
  });

  return (
    <group ref={bikeRef}>
      <GltfModelSlot slotKey="superbike">
        <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.28, 2.85]} />
          <meshBasicMaterial map={assets.shadowTex} transparent opacity={0.8} depthWrite={false} />
        </mesh>

        <group ref={leanGroupRef}>
          {/* Sculpted Lofted Fuel Tank, Supersport Tail & Aerodynamic Nose Cowl */}
          <mesh geometry={assets.tankGeo} material={assets.paintMat} castShadow receiveShadow />
          <mesh geometry={assets.tailGeo} material={assets.paintMat} castShadow receiveShadow />
          <mesh geometry={assets.noseGeo} material={assets.paintMat} castShadow receiveShadow />

          {/* Twin MotoGP Carbon Downforce Winglets */}
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 0.27, 0.72, 0.61]}>
              <mesh rotation={[0.16, side * 0.2, side * -0.18]} material={assets.carbonMat} castShadow>
                <boxGeometry args={[0.16, 0.022, 0.22]} />
              </mesh>
              <mesh position={[side * 0.075, 0.032, 0.0]} rotation={[0.12, 0, 0]} material={assets.paintMat}>
                <boxGeometry args={[0.016, 0.078, 0.2]} />
              </mesh>
            </group>
          ))}

          {/* Layered Side Aero Fairings + Dark Chassis Infill Panels (closes mid-frame gap!) */}
          <mesh position={[0.24, 0, 0]} geometry={assets.sideFairingGeo} material={assets.paintMat} castShadow receiveShadow />
          <mesh position={[-0.2, 0, 0]} geometry={assets.sideFairingGeo} material={assets.paintMat} castShadow receiveShadow />
          <mesh position={[0, 0.66, -0.26]} material={assets.matteDarkMat} castShadow>
            <boxGeometry args={[0.31, 0.24, 0.56]} />
          </mesh>
          <mesh position={[0, 0.24, 0.04]} material={assets.carbonMat} castShadow>
            <boxGeometry args={[0.38, 0.12, 0.78]} />
          </mesh>

          {/* Smoked Double-Bubble Windscreen & Twin LED Projector Headlights */}
          <mesh position={[0, 1.07, 0.56]} rotation={[-0.78, 0, 0]} material={assets.windscreenMat}>
            <boxGeometry args={[0.33, 0.35, 0.022]} />
          </mesh>
          {[-0.12, 0.12].map((hx, idx) => (
            <group key={hx} position={[hx, 0.84, 0.85]}>
              <mesh>
                <boxGeometry args={[0.125, 0.055, 0.045]} />
                <meshStandardMaterial color="#0b1120" roughness={0.22} metalness={0.65} />
              </mesh>
              <mesh position={[0, -0.01, 0.024]}>
                <boxGeometry args={[0.105, 0.024, 0.014]} />
                <meshStandardMaterial
                  ref={(el) => {
                    headMatRefs.current[idx] = el;
                  }}
                  color="#e0f2fe"
                  emissive="#bae6fd"
                  emissiveIntensity={1.9}
                />
              </mesh>
            </group>
          ))}
          <primitive object={targetL} />
          <primitive object={targetR} />
          <spotLight
            ref={spotLRef}
            position={[0.14, 0.85, 0.9]}
            target={targetL}
            angle={0.44}
            penumbra={0.6}
            distance={65}
            color="#e0f2fe"
            intensity={0}
          />
          <spotLight
            ref={spotRRef}
            position={[-0.14, 0.85, 0.9]}
            target={targetR}
            angle={0.44}
            penumbra={0.6}
            distance={65}
            color="#e0f2fe"
            intensity={0}
          />

          {/* Compact Aero Mirrors */}
          {[-0.29, 0.29].map((mx) => (
            <group key={mx} position={[mx, 1.04, 0.62]}>
              <mesh rotation={[0, 0, mx > 0 ? -0.42 : 0.42]} material={assets.matteDarkMat}>
                <boxGeometry args={[0.14, 0.024, 0.03]} />
              </mesh>
              <mesh position={[mx > 0 ? 0.08 : -0.08, 0.03, -0.01]} material={assets.carbonMat}>
                <boxGeometry args={[0.11, 0.055, 0.05]} />
              </mesh>
            </group>
          ))}

          {/* Welded Tubular Trellis Frame + Detailed Inline-4 Engine Casing & Radiator */}
          {[-0.185, 0.185].map((fx) => (
            <group key={fx}>
              <mesh position={[fx, 0.72, 0.1]} rotation={[0.42, 0, 0]} material={assets.titaniumMat} castShadow>
                <cylinderGeometry args={[0.02, 0.02, 0.68, 12]} />
              </mesh>
              <mesh position={[fx, 0.58, 0.02]} rotation={[-0.68, 0, 0]} material={assets.titaniumMat}>
                <cylinderGeometry args={[0.014, 0.014, 0.46, 10]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.48, 0.12]} material={assets.matteDarkMat} castShadow>
            <boxGeometry args={[0.36, 0.34, 0.48]} />
          </mesh>
          <mesh position={[0.19, 0.41, 0.04]} rotation={[0, 0, Math.PI / 2]} material={assets.titaniumMat}>
            <cylinderGeometry args={[0.095, 0.095, 0.04, 18]} />
          </mesh>
          <mesh position={[0, 0.48, 0.43]} rotation={[-0.22, 0, 0]} material={assets.titaniumMat}>
            <boxGeometry args={[0.32, 0.28, 0.05]} />
          </mesh>

          {/* Split Alcantara Saddle + Yellow Öhlins Coil Mono-Shock */}
          <mesh position={[0, 0.78, -0.26]} material={assets.matteDarkMat} castShadow>
            <boxGeometry args={[0.28, 0.08, 0.4]} />
          </mesh>
          <mesh position={[0, 0.89, -0.58]} rotation={[-0.22, 0, 0]} material={assets.matteDarkMat}>
            <boxGeometry args={[0.22, 0.06, 0.26]} />
          </mesh>
          <mesh position={[0, 0.56, -0.34]} rotation={[-0.62, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.28, 12]} />
            <meshStandardMaterial color="#facc15" metalness={0.62} roughness={0.22} />
          </mesh>

          {/* TFT Racing Dash */}
          <mesh position={[0, 1.03, 0.43]} rotation={[-0.62, Math.PI, 0]}>
            <planeGeometry args={[0.17, 0.085]} />
            <meshBasicMaterial map={assets.dashTex} />
          </mesh>

          {/* Swept Titanium Header Pipe -> Akrapovic Conical Exhaust + Burnt-Blue Tip */}
          <mesh geometry={assets.headerGeo} material={assets.titaniumMat} castShadow />
          <group position={[-0.22, 0.47, -0.45]} rotation={[0.42, -0.06, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={assets.titaniumMat} castShadow>
              <cylinderGeometry args={[0.048, 0.04, 0.52, 20]} />
            </mesh>
            <mesh position={[0, 0, -0.28]} rotation={[Math.PI / 2, 0, 0]} material={assets.carbonMat}>
              <cylinderGeometry args={[0.045, 0.052, 0.11, 20]} />
            </mesh>
            <mesh position={[0, 0, -0.34]} material={assets.burntBlueMat}>
              <torusGeometry args={[0.04, 0.008, 10, 20]} />
            </mesh>
          </group>

          {/* Braced Banana Swingarm, Chain Guard, LED Tailbar & Plate */}
          {[-0.145, 0.145].map((sx) => (
            <mesh key={sx} position={[sx, 0.34, -0.45]} rotation={[-0.14, 0, 0]} material={assets.matteDarkMat} castShadow>
              <boxGeometry args={[0.044, 0.092, 0.65]} />
            </mesh>
          ))}
          <mesh position={[0, 1.02, -0.99]}>
            <boxGeometry args={[0.19, 0.042, 0.036]} />
            <meshStandardMaterial
              ref={brakeMatRef}
              color="#ef4444"
              emissive="#dc2626"
              emissiveIntensity={1.3}
            />
          </mesh>
          <mesh position={[0, 0.85, -0.99]} rotation={[0.42, Math.PI, 0]}>
            <planeGeometry args={[0.24, 0.065]} />
            <meshStandardMaterial map={assets.plateTex} roughness={0.32} metalness={0.3} />
          </mesh>

          {[-0.22, 0.22].map((px) => (
            <mesh key={px} position={[px, 0.42, -0.26]} rotation={[0, 0, Math.PI / 2]} material={assets.titaniumMat}>
              <cylinderGeometry args={[0.015, 0.015, 0.1, 10]} />
            </mesh>
          ))}

          {/* ==================== REAR WHEEL ASSEMBLY ==================== */}
          <group position={[0, 0.315, -0.74]}>
            <group ref={rearWheelRef}>
              <mesh rotation={[0, 0, Math.PI / 2]} material={assets.tireMat} castShadow>
                <cylinderGeometry args={[0.31, 0.31, 0.205, 34]} />
              </mesh>
              <mesh rotation={[0, Math.PI / 2, 0]} material={assets.tireMat}>
                <torusGeometry args={[0.255, 0.06, 14, 34]} />
              </mesh>
              <mesh rotation={[0, Math.PI / 2, 0]} material={assets.paintMat}>
                <torusGeometry args={[0.21, 0.016, 10, 32]} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]} material={assets.matteDarkMat}>
                <cylinderGeometry args={[0.195, 0.195, 0.17, 26]} />
              </mesh>
              {SPOKES.map((ang) => (
                <mesh
                  key={ang}
                  position={[0, Math.cos(ang) * 0.095, Math.sin(ang) * 0.095]}
                  rotation={[ang, 0, 0]}
                  material={assets.titaniumMat}
                >
                  <boxGeometry args={[0.18, 0.19, 0.022]} />
                </mesh>
              ))}
              <mesh position={[0.115, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={assets.goldForkMat}>
                <cylinderGeometry args={[0.125, 0.125, 0.018, 24]} />
              </mesh>
              <mesh position={[-0.11, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={assets.titaniumMat}>
                <cylinderGeometry args={[0.135, 0.135, 0.014, 24]} />
              </mesh>
            </group>
          </group>

          {/* ==================== PIVOTING FRONT FORKS, HANDLEBARS & FRONT WHEEL ==================== */}
          <group position={[0, 0.88, 0.44]}>
            <group ref={forkSteerRef}>
              <mesh position={[0, 0.06, -0.02]} material={assets.matteDarkMat}>
                <boxGeometry args={[0.26, 0.04, 0.12]} />
              </mesh>
              {[-0.24, 0.24].map((hx) => (
                <group key={hx} position={[hx, 0.08, -0.06]} rotation={[0, hx > 0 ? -0.18 : 0.18, hx > 0 ? -0.08 : 0.08]}>
                  <mesh rotation={[0, 0, Math.PI / 2]} material={assets.matteDarkMat}>
                    <cylinderGeometry args={[0.018, 0.018, 0.26, 12]} />
                  </mesh>
                  <mesh position={[hx > 0 ? 0.06 : -0.06, 0, 0.055]} rotation={[0, 0, Math.PI / 2]} material={assets.titaniumMat}>
                    <cylinderGeometry args={[0.008, 0.008, 0.12, 10]} />
                  </mesh>
                </group>
              ))}

              {[-0.11, 0.11].map((fx) => (
                <mesh key={fx} position={[fx, -0.26, 0.15]} rotation={[-0.38, 0, 0]} material={assets.goldForkMat} castShadow>
                  <cylinderGeometry args={[0.026, 0.021, 0.72, 16]} />
                </mesh>
              ))}

              <mesh position={[0, -0.32, 0.28]} rotation={[0, Math.PI / 2, 0]} material={assets.carbonMat} castShadow>
                <torusGeometry args={[0.31, 0.065, 10, 22, Math.PI * 0.65]} />
              </mesh>

              <group position={[0, -0.57, 0.29]}>
                {[-0.095, 0.095].map((cx) => (
                  <mesh key={cx} position={[cx, -0.04, -0.14]}>
                    <boxGeometry args={[0.045, 0.095, 0.065]} />
                    <meshStandardMaterial color="#dc2626" metalness={0.68} roughness={0.22} />
                  </mesh>
                ))}
                <group ref={frontWheelRef}>
                  <mesh rotation={[0, 0, Math.PI / 2]} material={assets.tireMat} castShadow>
                    <cylinderGeometry args={[0.305, 0.305, 0.135, 34]} />
                  </mesh>
                  <mesh rotation={[0, Math.PI / 2, 0]} material={assets.tireMat}>
                    <torusGeometry args={[0.258, 0.05, 12, 34]} />
                  </mesh>
                  <mesh rotation={[0, Math.PI / 2, 0]} material={assets.paintMat}>
                    <torusGeometry args={[0.21, 0.014, 10, 32]} />
                  </mesh>
                  <mesh rotation={[0, 0, Math.PI / 2]} material={assets.matteDarkMat}>
                    <cylinderGeometry args={[0.195, 0.195, 0.11, 26]} />
                  </mesh>
                  {SPOKES.map((ang) => (
                    <mesh
                      key={ang}
                      position={[0, Math.cos(ang) * 0.095, Math.sin(ang) * 0.095]}
                      rotation={[ang, 0, 0]}
                      material={assets.titaniumMat}
                    >
                      <boxGeometry args={[0.125, 0.19, 0.018]} />
                    </mesh>
                  ))}
                  {[-0.075, 0.075].map((dx) => (
                    <mesh key={dx} position={[dx, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={assets.titaniumMat}>
                      <cylinderGeometry args={[0.16, 0.16, 0.012, 28]} />
                    </mesh>
                  ))}
                </group>
              </group>
            </group>
          </group>

          {children}
        </group>
      </GltfModelSlot>
    </group>
  );
}
