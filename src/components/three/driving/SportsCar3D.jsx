import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GltfModelSlot } from "./GltfModelSlot";
import {
  createCarbonFiberTexture,
  createCarContactShadowTexture,
  createDashboardClusterTexture,
  createLicensePlateTexture,
} from "./drivingTextures";
import { applySeasonalShader } from "./seasonalMaterial";

const WHEEL_POSITIONS = [
  { key: "fl", x: 0.87, z: 1.44, front: true, side: 1 },
  { key: "fr", x: -0.87, z: 1.44, front: true, side: -1 },
  { key: "rl", x: 0.88, z: -1.36, front: false, side: 1 },
  { key: "rr", x: -0.88, z: -1.36, front: false, side: -1 },
];

const SPOKE_ANGLES = [0, 1, 2, 3, 4].map((i) => (i * Math.PI * 2) / 5);

/**
 * Multi-part sculpted PBR GT Sports Coupe with hollow interactive interior cabin:
 * - Sculpted aerodynamic hood, fender haunches, fastback rear, B/C pillars & raised headroom roof
 * - Clearcoat metallic paint responding to Rain gloss & Winter snow dusting via SEASON_UNIFORMS
 * - Beveled rounded radial tires, twin-spoke machined alloy wheels & red Brembo calipers
 * - Recessed projector LED headlights + DRL blades, windshield wipers, door handles, soft AO shadow
 * - Crisp "OD 02 AK 2026" metallic registration plates
 */
export function SportsCar3D({ carRef, telemetryRef, timeOfDayRef }) {
  const chassisRef = useRef(null);
  const doorPivotRef = useRef(null);
  const steeringWheelRef = useRef(null);
  const brakeLightMatRef = useRef(null);
  const reverseLightMatRefs = useRef([]);
  const headlightMatRefs = useRef([]);
  const headSpotLRef = useRef(null);
  const headSpotRRef = useRef(null);
  const headTargetL = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0.65, -0.3, 18);
    return o;
  }, []);
  const headTargetR = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(-0.65, -0.3, 18);
    return o;
  }, []);

  const flSteerRef = useRef(null);
  const frSteerRef = useRef(null);
  const spinRefs = useRef([null, null, null, null]);
  const wheelSpinAccum = useRef(0);

  const assets = useMemo(() => {
    const carbonTex = createCarbonFiberTexture();
    const dashTex = createDashboardClusterTexture();
    const shadowTex = createCarContactShadowTexture();
    const plateTex = createLicensePlateTexture("OD 02 AK 2026");

    // Sculpted metallic clearcoat paint responding dynamically to rain wetness & winter snow dusting
    const paintMat = applySeasonalShader(
      new THREE.MeshPhysicalMaterial({
        color: "#1b448f",
        metalness: 0.86,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.045,
        envMapIntensity: 1.75,
      }),
      { kind: "car", snowStrength: 0.55, wetStrength: 0.9 }
    );

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: "#b8dcf2",
      transparent: true,
      opacity: 0.24,
      roughness: 0.04,
      metalness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      side: THREE.DoubleSide,
    });

    // Sculpted aerodynamic front hood & bumper deck
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(0.54, 0.24);
    hoodShape.lineTo(2.14, 0.24);
    hoodShape.quadraticCurveTo(2.29, 0.42, 2.16, 0.58);
    hoodShape.quadraticCurveTo(1.68, 0.74, 0.86, 0.84);
    hoodShape.lineTo(0.54, 0.85);
    hoodShape.closePath();

    const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
      depth: 1.54,
      bevelEnabled: true,
      bevelThickness: 0.11,
      bevelSize: 0.07,
      bevelSegments: 5,
    });
    hoodGeo.rotateY(-Math.PI / 2);
    hoodGeo.translate(0.77, 0, 0);

    // Sculpted fastback rear deck & wide quarter haunches
    const rearShape = new THREE.Shape();
    rearShape.moveTo(-2.15, 0.32);
    rearShape.lineTo(-0.66, 0.24);
    rearShape.lineTo(-0.66, 0.98);
    rearShape.quadraticCurveTo(-1.26, 1.08, -1.98, 0.9);
    rearShape.quadraticCurveTo(-2.18, 0.74, -2.15, 0.32);
    rearShape.closePath();

    const rearGeo = new THREE.ExtrudeGeometry(rearShape, {
      depth: 1.62,
      bevelEnabled: true,
      bevelThickness: 0.11,
      bevelSize: 0.07,
      bevelSegments: 5,
    });
    rearGeo.rotateY(-Math.PI / 2);
    rearGeo.translate(0.81, 0, 0);

    // Raised, sleek curved coupe roof canopy (guarantees ample headroom above seated Ashis!)
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-0.92, 1.38);
    roofShape.quadraticCurveTo(-0.42, 1.48, 0.18, 1.46);
    roofShape.quadraticCurveTo(0.32, 1.45, 0.36, 1.39);
    roofShape.lineTo(0.24, 1.36);
    roofShape.quadraticCurveTo(-0.34, 1.41, -0.84, 1.32);
    roofShape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: 1.24,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.045,
      bevelSegments: 4,
    });
    roofGeo.rotateY(-Math.PI / 2);
    roofGeo.translate(0.62, 0, 0);

    return { carbonTex, dashTex, shadowTex, plateTex, paintMat, glassMat, hoodGeo, rearGeo, roofGeo };
  }, []);

  useEffect(() => {
    return () => {
      assets.carbonTex.dispose();
      assets.dashTex.dispose();
      assets.shadowTex.dispose();
      assets.plateTex.dispose();
      assets.paintMat.dispose();
      assets.glassMat.dispose();
      assets.hoodGeo.dispose();
      assets.rearGeo.dispose();
      assets.roofGeo.dispose();
    };
  }, [assets]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const tel = telemetryRef?.current;
    if (!tel) return;

    if (chassisRef.current) {
      chassisRef.current.position.y = tel.suspBounce || 0;
      chassisRef.current.rotation.x = tel.pitch || 0;
      chassisRef.current.rotation.z = tel.roll || 0;
    }

    if (doorPivotRef.current) {
      const targetAngle = -(tel.doorOpen || 0) * 1.05;
      doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(
        doorPivotRef.current.rotation.y,
        targetAngle,
        1 - Math.exp(-9 * dt)
      );
    }

    const steer = tel.steerAngle || 0;
    if (flSteerRef.current) flSteerRef.current.rotation.y = steer;
    if (frSteerRef.current) frSteerRef.current.rotation.y = steer;
    if (steeringWheelRef.current) {
      steeringWheelRef.current.rotation.z = -steer * 5.2;
    }

    wheelSpinAccum.current += ((tel.speedMs || 0) / 0.36) * dt;
    spinRefs.current.forEach((wheel) => {
      if (wheel) wheel.rotation.x = wheelSpinAccum.current;
    });

    if (brakeLightMatRef.current) {
      brakeLightMatRef.current.emissiveIntensity = tel.braking ? 3.8 : 1.1;
    }
    reverseLightMatRefs.current.forEach((m) => {
      if (m) m.emissiveIntensity = tel.reversing ? 3.2 : 0.05;
    });
    const dusk = THREE.MathUtils.clamp(((timeOfDayRef?.current ?? 0.16) - 0.44) / 0.4, 0, 1);
    const lightsOn = tel.occupied || dusk > 0.12;
    headlightMatRefs.current.forEach((m) => {
      if (m) m.emissiveIntensity = lightsOn ? 1.9 + dusk * 2.5 : 0.85;
    });
    const spotPower = lightsOn ? dusk * 44 + 8 : 0;
    if (headSpotLRef.current) headSpotLRef.current.intensity = spotPower;
    if (headSpotRRef.current) headSpotRRef.current.intensity = spotPower;
  });

  return (
    <group ref={carRef}>
      <GltfModelSlot slotKey="sportsCar">
        <group ref={chassisRef}>
          {/* Sculpted Metallic Hood & Nose Cowl */}
          <mesh geometry={assets.hoodGeo} material={assets.paintMat} castShadow receiveShadow />
          {/* Carbon-fiber front splitter lip + endplate winglets */}
          <mesh position={[0, 0.21, 2.1]} castShadow>
            <boxGeometry args={[1.78, 0.04, 0.38]} />
            <meshStandardMaterial map={assets.carbonTex} roughness={0.3} metalness={0.52} />
          </mesh>
          {[-0.89, 0.89].map((wx) => (
            <mesh key={wx} position={[wx, 0.26, 2.02]} castShadow>
              <boxGeometry args={[0.03, 0.12, 0.24]} />
              <meshStandardMaterial map={assets.carbonTex} roughness={0.3} metalness={0.5} />
            </mesh>
          ))}
          {/* Honeycomb Front Radiator Grille & Twin Side Brake Ducts */}
          <mesh position={[0, 0.36, 2.2]}>
            <boxGeometry args={[1.08, 0.19, 0.05]} />
            <meshStandardMaterial color="#090d16" roughness={0.52} metalness={0.68} />
          </mesh>
          {[-0.74, 0.74].map((sx) => (
            <mesh key={sx} position={[sx, 0.37, 2.13]} rotation={[0, sx > 0 ? -0.24 : 0.24, 0]}>
              <boxGeometry args={[0.27, 0.15, 0.08]} />
              <meshStandardMaterial map={assets.carbonTex} roughness={0.34} />
            </mesh>
          ))}
          {/* Sculpted Hood Aero Intake Vents */}
          <mesh position={[0, 0.78, 1.38]} rotation={[0.14, 0, 0]}>
            <boxGeometry args={[0.76, 0.03, 0.46]} />
            <meshStandardMaterial color="#0b1120" roughness={0.48} metalness={0.62} />
          </mesh>
          {/* Twin Front Fender Arch Flares */}
          {[-0.84, 0.84].map((fx) => (
            <group key={fx}>
              <mesh position={[fx, 0.38, 1.44]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.42, 0.065, 10, 22, Math.PI]} />
                <primitive object={assets.paintMat} attach="material" />
              </mesh>
              <mesh position={[fx * 1.01, 0.39, -1.36]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.43, 0.072, 10, 22, Math.PI]} />
                <primitive object={assets.paintMat} attach="material" />
              </mesh>
            </group>
          ))}

          {/* Fastback Rear Quarter Haunches & Diffuser */}
          <mesh geometry={assets.rearGeo} material={assets.paintMat} castShadow receiveShadow />
          {/* Rear Carbon Diffuser + Vertical Aero Fins */}
          <mesh position={[0, 0.26, -2.08]} castShadow>
            <boxGeometry args={[1.68, 0.14, 0.28]} />
            <meshStandardMaterial map={assets.carbonTex} roughness={0.32} metalness={0.55} />
          </mesh>
          {[-0.36, 0, 0.36].map((fx) => (
            <mesh key={fx} position={[fx, 0.24, -2.18]}>
              <boxGeometry args={[0.025, 0.11, 0.18]} />
              <meshStandardMaterial map={assets.carbonTex} roughness={0.3} />
            </mesh>
          ))}
          {/* Quad Brushed Chrome Exhaust Tailpipes */}
          {[-0.56, -0.4, 0.4, 0.56].map((ex) => (
            <mesh key={ex} position={[ex, 0.27, -2.19]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.048, 0.052, 0.14, 18]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.16} />
            </mesh>
          ))}

          {/* Swan-Neck Carbon GT Rear Wing + Endplates */}
          <mesh position={[0, 1.18, -1.98]} rotation={[0.09, 0, 0]} castShadow>
            <boxGeometry args={[1.74, 0.036, 0.28]} />
            <meshStandardMaterial map={assets.carbonTex} roughness={0.26} metalness={0.58} />
          </mesh>
          {[-0.87, 0.87].map((ex) => (
            <mesh key={ex} position={[ex, 1.17, -1.98]} rotation={[0.08, 0, 0]} castShadow>
              <boxGeometry args={[0.025, 0.16, 0.32]} />
              <meshStandardMaterial map={assets.carbonTex} roughness={0.28} metalness={0.55} />
            </mesh>
          ))}
          {[-0.44, 0.44].map((wx) => (
            <mesh key={wx} position={[wx, 1.02, -1.94]} rotation={[-0.22, 0, 0]} castShadow>
              <boxGeometry args={[0.04, 0.3, 0.14]} />
              <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
            </mesh>
          ))}

          {/* Chassis Floorpan & Sculpted Carbon Side Rocker Skirts */}
          <mesh position={[0, 0.25, -0.04]} receiveShadow castShadow>
            <boxGeometry args={[1.8, 0.09, 2.3]} />
            <meshStandardMaterial map={assets.carbonTex} roughness={0.42} metalness={0.38} />
          </mesh>

          {/* Passenger Right Fixed Door (X = -0.86) + Flush Handle & Window */}
          <mesh position={[-0.86, 0.56, -0.05]} material={assets.paintMat} castShadow receiveShadow>
            <boxGeometry args={[0.09, 0.54, 1.24]} />
          </mesh>
          <mesh position={[-0.912, 0.72, -0.35]}>
            <boxGeometry args={[0.018, 0.035, 0.18]} />
            <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[-0.78, 1.07, -0.14]} rotation={[0, 0, 0.18]} material={assets.glassMat}>
            <boxGeometry args={[0.024, 0.44, 0.96]} />
          </mesh>

          {/* Driver Left Hinged Door (Pivot at A-pillar [0.86, 0.56, 0.57]) */}
          <group ref={doorPivotRef} position={[0.86, 0.56, 0.57]}>
            <mesh position={[0, 0, -0.62]} material={assets.paintMat} castShadow receiveShadow>
              <boxGeometry args={[0.09, 0.54, 1.24]} />
            </mesh>
            <mesh position={[0.052, 0.16, -0.92]}>
              <boxGeometry args={[0.018, 0.035, 0.18]} />
              <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
            </mesh>
            <mesh position={[-0.045, 0.01, -0.62]}>
              <boxGeometry args={[0.03, 0.44, 1.12]} />
              <meshStandardMaterial color="#111827" roughness={0.68} />
            </mesh>
            <mesh position={[-0.06, 0.12, -0.62]}>
              <boxGeometry args={[0.015, 0.015, 0.9]} />
              <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.1} />
            </mesh>
            <mesh position={[-0.08, 0.51, -0.71]} rotation={[0, 0, -0.18]} material={assets.glassMat}>
              <boxGeometry args={[0.024, 0.44, 0.96]} />
            </mesh>
          </group>

          {/* Fuel Filler Cap on Left Rear Haunch */}
          <mesh position={[0.89, 0.88, -1.06]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.07, 0.07, 0.02, 16]} />
            <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.28} />
          </mesh>

          {/* Aerodynamic Carbon Side Wing Mirrors */}
          {[1, -1].map((side) => (
            <group key={side} position={[side * 0.98, 0.87, 0.48]}>
              <mesh rotation={[0, side * -0.15, 0]} castShadow>
                <boxGeometry args={[0.21, 0.09, 0.12]} />
                <meshStandardMaterial map={assets.carbonTex} roughness={0.26} metalness={0.55} />
              </mesh>
              <mesh position={[0, 0, -0.062]}>
                <planeGeometry args={[0.16, 0.065]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.96} roughness={0.04} />
              </mesh>
            </group>
          ))}

          {/* Sleek Raised Roof Canopy + Shark-Fin Antenna + A & C Pillars + Wipers */}
          <mesh geometry={assets.roofGeo} material={assets.paintMat} castShadow />
          <mesh position={[0, 1.5, -0.5]} rotation={[-0.35, 0, 0]} castShadow>
            <boxGeometry args={[0.032, 0.11, 0.18]} />
            <meshStandardMaterial map={assets.carbonTex} roughness={0.3} />
          </mesh>
          {/* Sloped A-Pillars connecting hood cowl (y=0.84, z=0.85) up to raised roof (y=1.42, z=0.28) */}
          {[0.67, -0.67].map((px) => (
            <mesh
              key={px}
              position={[px, 1.13, 0.56]}
              rotation={[-0.77, 0, px > 0 ? -0.13 : 0.13]}
              castShadow
            >
              <boxGeometry args={[0.056, 0.82, 0.056]} />
              <meshStandardMaterial color="#0f172a" roughness={0.32} metalness={0.62} />
            </mesh>
          ))}
          {/* Fastback Rear C-Pillars framing rear glass */}
          {[0.66, -0.66].map((px) => (
            <mesh
              key={px}
              position={[px, 1.19, -0.94]}
              rotation={[0.82, 0, px > 0 ? 0.12 : -0.12]}
              castShadow
            >
              <boxGeometry args={[0.065, 0.62, 0.06]} />
              <meshStandardMaterial color="#0f172a" roughness={0.32} metalness={0.62} />
            </mesh>
          ))}
          {/* Panoramic Front & Rear Fastback Glass */}
          <mesh position={[0, 1.13, 0.56]} rotation={[-0.77, 0, 0]} material={assets.glassMat}>
            <planeGeometry args={[1.34, 0.8]} />
          </mesh>
          <mesh position={[0, 1.18, -0.96]} rotation={[0.85, 0, 0]} material={assets.glassMat}>
            <planeGeometry args={[1.26, 0.64]} />
          </mesh>
          {/* Twin Windshield Wipers resting at cowl */}
          {[-0.28, 0.24].map((wx) => (
            <mesh key={wx} position={[wx, 0.87, 0.84]} rotation={[0.2, 0, -0.06]}>
              <boxGeometry args={[0.42, 0.016, 0.018]} />
              <meshStandardMaterial color="#0b0f17" roughness={0.45} />
            </mesh>
          ))}

          {/* ==================== DETAILED INTERACTIVE COCKPIT INTERIOR ==================== */}
          <mesh position={[0, 0.72, 0.48]} receiveShadow>
            <boxGeometry args={[1.48, 0.28, 0.44]} />
            <meshStandardMaterial color="#111827" roughness={0.72} />
          </mesh>
          <mesh position={[0.42, 0.79, 0.25]} rotation={[-0.18, Math.PI, 0]}>
            <planeGeometry args={[0.36, 0.13]} />
            <meshBasicMaterial map={assets.dashTex} />
          </mesh>
          <mesh position={[0, 0.75, 0.25]} rotation={[-0.22, Math.PI, 0]}>
            <planeGeometry args={[0.26, 0.15]} />
            <meshStandardMaterial
              color="#082f49"
              emissive="#0284c7"
              emissiveIntensity={0.85}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0.44, -0.12]}>
            <boxGeometry args={[0.26, 0.34, 1.06]} />
            <meshStandardMaterial map={assets.carbonTex} roughness={0.4} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.64, 0.04]} rotation={[0.18, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.032, 0.12, 12]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
          </mesh>

          {/* Flat-Bottom Sport Steering Wheel */}
          <group position={[0.42, 0.8, 0.16]} rotation={[-0.24, 0, 0]}>
            <group ref={steeringWheelRef}>
              <mesh>
                <torusGeometry args={[0.155, 0.022, 12, 32]} />
                <meshStandardMaterial color="#1f2937" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.155, 0]}>
                <boxGeometry args={[0.024, 0.03, 0.048]} />
                <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.6} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.055, 0.055, 0.04, 16]} />
                <meshStandardMaterial map={assets.carbonTex} roughness={0.32} metalness={0.5} />
              </mesh>
              <mesh position={[-0.08, -0.01, 0]}>
                <boxGeometry args={[0.15, 0.032, 0.022]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh position={[0.08, -0.01, 0]}>
                <boxGeometry args={[0.15, 0.032, 0.022]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh position={[0, -0.08, 0]}>
                <boxGeometry args={[0.034, 0.15, 0.022]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
              </mesh>
            </group>
          </group>

          {/* Dual Bolstered Bucket Seats */}
          {[0.42, -0.42].map((sx) => (
            <group key={sx} position={[sx, 0.29, -0.2]}>
              <mesh position={[0, 0.06, 0.08]}>
                <boxGeometry args={[0.46, 0.11, 0.48]} />
                <meshStandardMaterial color="#1e293b" roughness={0.65} />
              </mesh>
              <mesh position={[0, 0.37, -0.14]} rotation={[-0.22, 0, 0]}>
                <boxGeometry args={[0.44, 0.58, 0.11]} />
                <meshStandardMaterial color="#1e293b" roughness={0.62} />
              </mesh>
              <mesh position={[0, 0.69, -0.21]} rotation={[-0.1, 0, 0]}>
                <boxGeometry args={[0.24, 0.15, 0.1]} />
                <meshStandardMaterial color="#0f172a" roughness={0.5} />
              </mesh>
            </group>
          ))}

          {/* Interior Rear-View Mirror */}
          <mesh position={[0, 1.35, 0.28]}>
            <boxGeometry args={[0.22, 0.06, 0.035]} />
            <meshStandardMaterial color="#0f172a" roughness={0.3} />
          </mesh>

          {/* ==================== HEADLIGHTS, TAILBAR, PLATES & SOFT AO SHADOW ==================== */}
          {[-0.64, 0.64].map((hx, idx) => (
            <group key={hx} position={[hx, 0.57, 2.13]} rotation={[0.1, hx > 0 ? -0.18 : 0.18, 0]}>
              {/* Smoked dark headlight housing */}
              <mesh>
                <boxGeometry args={[0.34, 0.09, 0.06]} />
                <meshStandardMaterial color="#0f172a" roughness={0.25} metalness={0.6} />
              </mesh>
              {/* Dual LED projector lenses + DRL light blade */}
              <mesh position={[0, -0.02, 0.032]}>
                <boxGeometry args={[0.3, 0.022, 0.015]} />
                <meshStandardMaterial
                  ref={(el) => {
                    headlightMatRefs.current[idx] = el;
                  }}
                  color="#e0f2fe"
                  emissive="#bae6fd"
                  emissiveIntensity={1.5}
                />
              </mesh>
              {[-0.07, 0.07].map((px) => (
                <mesh key={px} position={[px, 0.015, 0.032]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.024, 0.024, 0.02, 12]} />
                  <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={1.8} />
                </mesh>
              ))}
            </group>
          ))}
          <primitive object={headTargetL} />
          <primitive object={headTargetR} />
          <spotLight
            ref={headSpotLRef}
            position={[0.65, 0.58, 2.22]}
            target={headTargetL}
            angle={0.48}
            penumbra={0.65}
            distance={65}
            color="#e0f2fe"
            intensity={0}
          />
          <spotLight
            ref={headSpotRRef}
            position={[-0.65, 0.58, 2.22]}
            target={headTargetR}
            angle={0.48}
            penumbra={0.65}
            distance={65}
            color="#e0f2fe"
            intensity={0}
          />

          {/* Full-Width Rear LED Tailbar & Reverse Lamps */}
          <mesh position={[0, 0.74, -2.15]}>
            <boxGeometry args={[1.56, 0.065, 0.04]} />
            <meshStandardMaterial
              ref={brakeLightMatRef}
              color="#ef4444"
              emissive="#dc2626"
              emissiveIntensity={1.1}
            />
          </mesh>
          {[-0.58, 0.58].map((rx, idx) => (
            <mesh key={rx} position={[rx, 0.64, -2.15]}>
              <boxGeometry args={[0.16, 0.035, 0.03]} />
              <meshStandardMaterial
                ref={(el) => {
                  reverseLightMatRefs.current[idx] = el;
                }}
                color="#f8fafc"
                emissive="#ffffff"
                emissiveIntensity={0.05}
              />
            </mesh>
          ))}

          {/* Front & Rear Crisp OD Registration Plates */}
          <mesh position={[0, 0.34, 2.26]}>
            <planeGeometry args={[0.42, 0.105]} />
            <meshStandardMaterial map={assets.plateTex} roughness={0.32} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.49, -2.2]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.44, 0.11]} />
            <meshStandardMaterial map={assets.plateTex} roughness={0.32} metalness={0.35} />
          </mesh>

          {/* Soft Radial Feathered Ground Contact AO Shadow (Zero Hard Black Box!) */}
          <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.95, 5.55]} />
            <meshBasicMaterial
              map={assets.shadowTex}
              transparent
              opacity={0.78}
              depthWrite={false}
            />
          </mesh>
        </group>

        {/* ==================== 4 BEVELED RADIAL WHEELS WITH BREMBO CALIPERS ==================== */}
        {WHEEL_POSITIONS.map((w, idx) => (
          <group
            key={w.key}
            ref={idx === 0 ? flSteerRef : idx === 1 ? frSteerRef : undefined}
            position={[w.x, 0.36, w.z]}
          >
            <mesh position={[w.side * -0.02, 0.08, -0.11]}>
              <boxGeometry args={[0.09, 0.14, 0.09]} />
              <meshStandardMaterial color="#dc2626" metalness={0.55} roughness={0.28} />
            </mesh>

            <group
              ref={(el) => {
                spinRefs.current[idx] = el;
              }}
            >
              {/* Rounded sidewall radial tire profile (outer tread flush past sidewall) */}
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.358, 0.358, w.front ? 0.22 : 0.25, 30]} />
                <meshStandardMaterial color="#141820" roughness={0.84} metalness={0.08} />
              </mesh>
              {[-1, 1].map((sw) => (
                <mesh
                  key={sw}
                  position={[sw * (w.front ? 0.095 : 0.11), 0, 0]}
                  rotation={[0, Math.PI / 2, 0]}
                >
                  <torusGeometry args={[0.298, 0.054, 10, 28]} />
                  <meshStandardMaterial color="#161a22" roughness={0.8} metalness={0.08} />
                </mesh>
              ))}
              {/* Recessed dark gunmetal inner wheel barrel + bright machined alloy lip */}
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.24, 0.24, w.front ? 0.21 : 0.24, 28]} />
                <meshStandardMaterial color="#1f2937" metalness={0.68} roughness={0.38} />
              </mesh>
              <mesh
                position={[w.side * (w.front ? 0.112 : 0.126), 0, 0]}
                rotation={[0, Math.PI / 2, 0]}
              >
                <torusGeometry args={[0.242, 0.016, 10, 32]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.18} />
              </mesh>
              {/* Slotted steel brake rotor */}
              <mesh position={[w.side * 0.04, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.19, 0.19, 0.036, 22]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.78} roughness={0.34} />
              </mesh>
              {/* Twin-5 Alloy Wheel Spokes */}
              {SPOKE_ANGLES.map((ang) => (
                <group key={ang}>
                  <mesh
                    position={[w.side * 0.125, Math.cos(ang) * 0.115, Math.sin(ang) * 0.115]}
                    rotation={[ang + 0.08, 0, 0]}
                  >
                    <boxGeometry args={[0.022, 0.21, 0.022]} />
                    <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.14} />
                  </mesh>
                  <mesh
                    position={[w.side * 0.125, Math.cos(ang) * 0.115, Math.sin(ang) * 0.115]}
                    rotation={[ang - 0.08, 0, 0]}
                  >
                    <boxGeometry args={[0.022, 0.21, 0.022]} />
                    <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.14} />
                  </mesh>
                </group>
              ))}
              <mesh position={[w.side * 0.132, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.042, 0.042, 0.026, 16]} />
                <meshStandardMaterial color="#0284c7" metalness={0.88} roughness={0.2} />
              </mesh>
            </group>
          </group>
        ))}
      </GltfModelSlot>
    </group>
  );
}
