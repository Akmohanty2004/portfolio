import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GltfModelSlot } from "./GltfModelSlot";
import {
  createCarbonFiberTexture,
  createCarContactShadowTexture,
  createLicensePlateTexture,
} from "./drivingTextures";
import { applySeasonalShader } from "./seasonalMaterial";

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

  // Tachometer arc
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
 * Photorealistic Multi-Part 1000cc Sport Superbike ("AKM RR-1000"):
 * - Metallic Ducati-inspired crimson & carbon-fiber aerodynamic fairing
 * - Pivoting front steering head with gold USD forks, dual perforated discs & Brembo calipers
 * - Sculpted fuel tank, exposed trellis frame, inline-4 engine block, Akrapovic titanium exhaust
 * - Rear swingarm, sprocket/chain, coil mono-shock, fat radial slick tire & glowing LED tailbar
 * - Twin LED projector headlights with dusk spotLights, tinted windscreen & TFT racing dash
 * - Accepts `children` so the rider leans & pitches organically inside the bike frame!
 */
export function Superbike3D({ bikeRef, telemetryRef, timeOfDayRef, children }) {
  const leanGroupRef = useRef(null);
  const forkSteerRef = useRef(null);
  const frontWheelRef = useRef(null);
  const rearWheelRef = useRef(null);
  const brakeMatRef = useRef(null);
  const headMatRefs = useRef([]);
  const spotLRef = useRef(null);
  const spotRRef = useRef(null);
  const wheelSpin = useRef(0);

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

    const paintMat = applySeasonalShader(
      new THREE.MeshPhysicalMaterial({
        color: "#b91c1c",
        metalness: 0.78,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.85,
      }),
      { kind: "car", snowStrength: 0.4, wetStrength: 0.9 }
    );

    const carbonMat = new THREE.MeshStandardMaterial({
      map: carbonTex,
      roughness: 0.3,
      metalness: 0.45,
    });

    const titaniumMat = new THREE.MeshStandardMaterial({
      color: "#cbd5e1",
      metalness: 0.92,
      roughness: 0.22,
    });

    const goldForkMat = new THREE.MeshStandardMaterial({
      color: "#d4af37",
      metalness: 0.88,
      roughness: 0.2,
    });

    const matteDarkMat = new THREE.MeshStandardMaterial({
      color: "#151921",
      roughness: 0.7,
      metalness: 0.25,
    });

    const tireMat = new THREE.MeshStandardMaterial({
      color: "#14171f",
      roughness: 0.84,
      metalness: 0.08,
    });

    // Sculpted fuel tank & upper fairing silhouette
    const tankShape = new THREE.Shape();
    tankShape.moveTo(-0.34, 0.72);
    tankShape.lineTo(0.24, 0.74);
    tankShape.quadraticCurveTo(0.32, 0.96, 0.04, 1.03);
    tankShape.quadraticCurveTo(-0.26, 1.01, -0.34, 0.72);
    tankShape.closePath();

    const tankGeo = new THREE.ExtrudeGeometry(tankShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.04,
      bevelSegments: 4,
    });
    tankGeo.rotateY(-Math.PI / 2);
    tankGeo.translate(0.17, 0, 0);

    // Aggressive sharp supersport tail cowl
    const tailShape = new THREE.Shape();
    tailShape.moveTo(-0.98, 0.96);
    tailShape.lineTo(-0.32, 0.76);
    tailShape.lineTo(-0.32, 0.86);
    tailShape.quadraticCurveTo(-0.62, 0.99, -0.96, 1.06);
    tailShape.closePath();

    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.024,
      bevelSegments: 4,
    });
    tailGeo.rotateY(-Math.PI / 2);
    tailGeo.translate(0.07, 0, 0);

    // Side fairing aerodynamic winglet panels
    const sideFairingShape = new THREE.Shape();
    sideFairingShape.moveTo(-0.18, 0.34);
    sideFairingShape.lineTo(0.56, 0.36);
    sideFairingShape.quadraticCurveTo(0.76, 0.62, 0.66, 0.89);
    sideFairingShape.lineTo(0.16, 0.84);
    sideFairingShape.quadraticCurveTo(-0.08, 0.64, -0.18, 0.34);
    sideFairingShape.closePath();

    const sideFairingGeo = new THREE.ExtrudeGeometry(sideFairingShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 3,
    });
    sideFairingGeo.rotateY(-Math.PI / 2);

    return {
      carbonTex,
      dashTex,
      shadowTex,
      plateTex,
      paintMat,
      carbonMat,
      titaniumMat,
      goldForkMat,
      matteDarkMat,
      tireMat,
      tankGeo,
      tailGeo,
      sideFairingGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.carbonTex.dispose();
      assets.dashTex.dispose();
      assets.shadowTex.dispose();
      assets.plateTex.dispose();
      assets.paintMat.dispose();
      assets.carbonMat.dispose();
      assets.titaniumMat.dispose();
      assets.goldForkMat.dispose();
      assets.matteDarkMat.dispose();
      assets.tireMat.dispose();
      assets.tankGeo.dispose();
      assets.tailGeo.dispose();
      assets.sideFairingGeo.dispose();
    };
  }, [assets]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const tel = telemetryRef?.current;
    if (!tel) return;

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
      brakeMatRef.current.emissiveIntensity = tel.braking ? 4.2 : 1.25;
    }

    const dusk = THREE.MathUtils.clamp(((timeOfDayRef?.current ?? 0.16) - 0.44) / 0.4, 0, 1);
    const lightsOn = tel.occupied || dusk > 0.12;
    headMatRefs.current.forEach((m) => {
      if (m) m.emissiveIntensity = lightsOn ? 2.1 + dusk * 2.4 : 0.9;
    });
    const spotPower = lightsOn ? dusk * 42 + 8 : 0;
    if (spotLRef.current) spotLRef.current.intensity = spotPower;
    if (spotRRef.current) spotRRef.current.intensity = spotPower;
  });

  return (
    <group ref={bikeRef}>
      <GltfModelSlot slotKey="superbike">
        {/* Ground Contact AO Shadow */}
        <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.25, 2.75]} />
          <meshBasicMaterial
            map={assets.shadowTex}
            transparent
            opacity={0.76}
            depthWrite={false}
          />
        </mesh>

        {/* Lean Pivot anchored exactly at ground tire contact patch (y = 0) */}
        <group ref={leanGroupRef}>
          {/* ==================== SCULPTED CHASSIS, TANK & FAIRINGS ==================== */}
          <mesh geometry={assets.tankGeo} material={assets.paintMat} castShadow receiveShadow />
          <mesh geometry={assets.tailGeo} material={assets.paintMat} castShadow receiveShadow />

          {/* Twin Left & Right Side Aero Fairings + Carbon Lower Belly Pan */}
          <mesh
            position={[0.24, 0, 0]}
            geometry={assets.sideFairingGeo}
            material={assets.paintMat}
            castShadow
            receiveShadow
          />
          <mesh
            position={[-0.2, 0, 0]}
            geometry={assets.sideFairingGeo}
            material={assets.paintMat}
            castShadow
            receiveShadow
          />
          <mesh position={[0, 0.25, 0.04]} material={assets.carbonMat} castShadow>
            <boxGeometry args={[0.38, 0.12, 0.72]} />
          </mesh>

          {/* Front Nose Cowl + Twin LED Projector Headlights + Tinted Bubble Windscreen */}
          <mesh position={[0, 0.87, 0.62]} rotation={[0.35, 0, 0]} material={assets.paintMat} castShadow>
            <boxGeometry args={[0.42, 0.22, 0.42]} />
          </mesh>
          <mesh position={[0, 1.07, 0.56]} rotation={[-0.78, 0, 0]}>
            <boxGeometry args={[0.32, 0.34, 0.025]} />
            <meshPhysicalMaterial
              color="#93c5fd"
              transparent
              opacity={0.42}
              roughness={0.04}
              metalness={0.2}
              clearcoat={1}
              side={THREE.DoubleSide}
            />
          </mesh>
          {[-0.125, 0.125].map((hx, idx) => (
            <group key={hx} position={[hx, 0.84, 0.81]}>
              <mesh>
                <boxGeometry args={[0.13, 0.055, 0.04]} />
                <meshStandardMaterial color="#0f172a" roughness={0.25} metalness={0.6} />
              </mesh>
              <mesh position={[0, -0.01, 0.022]}>
                <boxGeometry args={[0.11, 0.026, 0.014]} />
                <meshStandardMaterial
                  ref={(el) => {
                    headMatRefs.current[idx] = el;
                  }}
                  color="#e0f2fe"
                  emissive="#bae6fd"
                  emissiveIntensity={1.8}
                />
              </mesh>
            </group>
          ))}
          <primitive object={targetL} />
          <primitive object={targetR} />
          <spotLight
            ref={spotLRef}
            position={[0.14, 0.85, 0.88]}
            target={targetL}
            angle={0.44}
            penumbra={0.6}
            distance={65}
            color="#e0f2fe"
            intensity={0}
          />
          <spotLight
            ref={spotRRef}
            position={[-0.14, 0.85, 0.88]}
            target={targetR}
            angle={0.44}
            penumbra={0.6}
            distance={65}
            color="#e0f2fe"
            intensity={0}
          />

          {/* Compact Racing Wing Mirrors */}
          {[-0.29, 0.29].map((mx) => (
            <group key={mx} position={[mx, 1.04, 0.62]}>
              <mesh rotation={[0, 0, mx > 0 ? -0.42 : 0.42]} material={assets.matteDarkMat}>
                <boxGeometry args={[0.14, 0.025, 0.03]} />
              </mesh>
              <mesh position={[mx > 0 ? 0.08 : -0.08, 0.03, -0.01]} material={assets.carbonMat}>
                <boxGeometry args={[0.11, 0.055, 0.05]} />
              </mesh>
            </group>
          ))}

          {/* Exposed Trellis Frame Rails + Inline-4 Engine Block & Radiator */}
          {[-0.185, 0.185].map((fx) => (
            <mesh
              key={fx}
              position={[fx, 0.72, 0.1]}
              rotation={[0.42, 0, 0]}
              material={assets.titaniumMat}
              castShadow
            >
              <cylinderGeometry args={[0.02, 0.02, 0.68, 10]} />
            </mesh>
          ))}
          <mesh position={[0, 0.48, 0.12]} material={assets.matteDarkMat} castShadow>
            <boxGeometry args={[0.36, 0.34, 0.48]} />
          </mesh>
          <mesh position={[0, 0.48, 0.42]} rotation={[-0.22, 0, 0]} material={assets.titaniumMat}>
            <boxGeometry args={[0.32, 0.28, 0.05]} />
          </mesh>

          {/* Split Racing Alcantara Saddle + Yellow Rear Coil Mono-Shock */}
          <mesh position={[0, 0.78, -0.26]} material={assets.matteDarkMat} castShadow>
            <boxGeometry args={[0.28, 0.08, 0.4]} />
          </mesh>
          <mesh position={[0, 0.89, -0.58]} rotation={[-0.22, 0, 0]} material={assets.matteDarkMat}>
            <boxGeometry args={[0.22, 0.06, 0.26]} />
          </mesh>
          <mesh position={[0, 0.56, -0.34]} rotation={[-0.62, 0, 0]}>
            <cylinderGeometry args={[0.038, 0.038, 0.28, 10]} />
            <meshStandardMaterial color="#facc15" metalness={0.55} roughness={0.28} />
          </mesh>

          {/* TFT Racing Instrument Cluster */}
          <mesh position={[0, 1.03, 0.42]} rotation={[-0.62, Math.PI, 0]}>
            <planeGeometry args={[0.17, 0.085]} />
            <meshBasicMaterial map={assets.dashTex} />
          </mesh>

          {/* Akrapovic-Style Upswept Side Titanium Exhaust + Carbon Tip */}
          <group position={[-0.22, 0.46, -0.44]} rotation={[0.42, -0.06, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={assets.titaniumMat} castShadow>
              <cylinderGeometry args={[0.048, 0.042, 0.52, 16]} />
            </mesh>
            <mesh position={[0, 0, -0.28]} rotation={[Math.PI / 2, 0, 0]} material={assets.carbonMat}>
              <cylinderGeometry args={[0.044, 0.05, 0.1, 16]} />
            </mesh>
          </group>

          {/* Rear Swingarm, Sprocket, Integrated LED Tail Light & License Plate */}
          {[-0.145, 0.145].map((sx) => (
            <mesh
              key={sx}
              position={[sx, 0.34, -0.45]}
              rotation={[-0.14, 0, 0]}
              material={assets.matteDarkMat}
              castShadow
            >
              <boxGeometry args={[0.042, 0.09, 0.64]} />
            </mesh>
          ))}
          <mesh position={[0, 1.01, -0.96]}>
            <boxGeometry args={[0.19, 0.042, 0.035]} />
            <meshStandardMaterial
              ref={brakeMatRef}
              color="#ef4444"
              emissive="#dc2626"
              emissiveIntensity={1.25}
            />
          </mesh>
          <mesh position={[0, 0.84, -0.97]} rotation={[0.42, Math.PI, 0]}>
            <planeGeometry args={[0.24, 0.065]} />
            <meshStandardMaterial map={assets.plateTex} roughness={0.32} metalness={0.3} />
          </mesh>

          {/* Rear Footpegs */}
          {[-0.22, 0.22].map((px) => (
            <mesh key={px} position={[px, 0.42, -0.26]} rotation={[0, 0, Math.PI / 2]} material={assets.titaniumMat}>
              <cylinderGeometry args={[0.015, 0.015, 0.1, 8]} />
            </mesh>
          ))}

          {/* ==================== REAR WHEEL ASSEMBLY ==================== */}
          <group position={[0, 0.315, -0.74]}>
            <group ref={rearWheelRef}>
              <mesh rotation={[0, 0, Math.PI / 2]} material={assets.tireMat} castShadow>
                <cylinderGeometry args={[0.31, 0.31, 0.2, 28]} />
              </mesh>
              <mesh rotation={[0, Math.PI / 2, 0]} material={assets.tireMat}>
                <torusGeometry args={[0.255, 0.058, 14, 32]} />
              </mesh>
              <mesh rotation={[0, Math.PI / 2, 0]} material={assets.paintMat}>
                <torusGeometry args={[0.21, 0.016, 8, 28]} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]} material={assets.matteDarkMat}>
                <cylinderGeometry args={[0.195, 0.195, 0.17, 24]} />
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
              {/* Chain Sprocket & Brake Rotor */}
              <mesh position={[0.115, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={assets.goldForkMat}>
                <cylinderGeometry args={[0.125, 0.125, 0.018, 20]} />
              </mesh>
              <mesh position={[-0.11, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={assets.titaniumMat}>
                <cylinderGeometry args={[0.135, 0.135, 0.014, 20]} />
              </mesh>
            </group>
          </group>

          {/* ==================== PIVOTING FRONT FORKS, HANDLEBARS & FRONT WHEEL ==================== */}
          <group position={[0, 0.88, 0.44]}>
            <group ref={forkSteerRef}>
              {/* Triple Clamp Yoke & Clip-On Handlebars */}
              <mesh position={[0, 0.06, -0.02]} material={assets.matteDarkMat}>
                <boxGeometry args={[0.26, 0.04, 0.12]} />
              </mesh>
              {[-0.24, 0.24].map((hx) => (
                <group key={hx} position={[hx, 0.08, -0.06]} rotation={[0, hx > 0 ? -0.18 : 0.18, hx > 0 ? -0.08 : 0.08]}>
                  <mesh rotation={[0, 0, Math.PI / 2]} material={assets.matteDarkMat}>
                    <cylinderGeometry args={[0.018, 0.018, 0.26, 10]} />
                  </mesh>
                  <mesh position={[hx > 0 ? 0.06 : -0.06, 0, 0.055]} rotation={[0, 0, Math.PI / 2]} material={assets.titaniumMat}>
                    <cylinderGeometry args={[0.008, 0.008, 0.12, 8]} />
                  </mesh>
                </group>
              ))}

              {/* Twin Gold Anodized USD Fork Tubes */}
              {[-0.11, 0.11].map((fx) => (
                <mesh
                  key={fx}
                  position={[fx, -0.26, 0.15]}
                  rotation={[-0.38, 0, 0]}
                  material={assets.goldForkMat}
                  castShadow
                >
                  <cylinderGeometry args={[0.025, 0.02, 0.72, 12]} />
                </mesh>
              ))}

              {/* Carbon Front Fender Hugger */}
              <mesh
                position={[0, -0.32, 0.28]}
                rotation={[0, Math.PI / 2, 0]}
                material={assets.carbonMat}
                castShadow
              >
                <torusGeometry args={[0.31, 0.065, 8, 18, Math.PI * 0.65]} />
              </mesh>

              {/* Front Wheel + Dual Perforated Brake Discs + Red Brembo Calipers */}
              <group position={[0, -0.57, 0.29]}>
                {[-0.095, 0.095].map((cx) => (
                  <mesh key={cx} position={[cx, -0.04, -0.14]}>
                    <boxGeometry args={[0.045, 0.09, 0.065]} />
                    <meshStandardMaterial color="#dc2626" metalness={0.62} roughness={0.25} />
                  </mesh>
                ))}
                <group ref={frontWheelRef}>
                  <mesh rotation={[0, 0, Math.PI / 2]} material={assets.tireMat} castShadow>
                    <cylinderGeometry args={[0.305, 0.305, 0.135, 28]} />
                  </mesh>
                  <mesh rotation={[0, Math.PI / 2, 0]} material={assets.tireMat}>
                    <torusGeometry args={[0.258, 0.048, 10, 28]} />
                  </mesh>
                  <mesh rotation={[0, Math.PI / 2, 0]} material={assets.paintMat}>
                    <torusGeometry args={[0.21, 0.014, 8, 28]} />
                  </mesh>
                  <mesh rotation={[0, 0, Math.PI / 2]} material={assets.matteDarkMat}>
                    <cylinderGeometry args={[0.195, 0.195, 0.11, 24]} />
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
                      <cylinderGeometry args={[0.16, 0.16, 0.012, 24]} />
                    </mesh>
                  ))}
                </group>
              </group>
            </group>
          </group>

          {/* Optional mounted rider rendered inside lean/pitch coordinate space */}
          {children}
        </group>
      </GltfModelSlot>
    </group>
  );
}
