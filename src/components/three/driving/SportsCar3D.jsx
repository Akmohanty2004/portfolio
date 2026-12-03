import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GltfModelSlot } from "./GltfModelSlot";
import { createCarbonFiberTexture, createDashboardClusterTexture } from "./drivingTextures";

const WHEEL_POSITIONS = [
  { key: "fl", x: 0.86, z: 1.42, front: true, side: 1 },
  { key: "fr", x: -0.86, z: 1.42, front: true, side: -1 },
  { key: "rl", x: 0.87, z: -1.36, front: false, side: 1 },
  { key: "rr", x: -0.87, z: -1.36, front: false, side: -1 },
];

const SPOKE_ANGLES = [0, 1, 2, 3, 4].map((i) => (i * Math.PI * 2) / 5);

/**
 * Multi-part sculpted PBR GT Sports Car with hollow interactive interior cabin:
 * - Sculpted aerodynamic hood, fender haunches, fastback rear & carbon GT wing
 * - Real clearcoat paint (MeshPhysicalMaterial), woven carbon aero splitters
 * - Animated hinged left driver door, rotating front wheels + static red Brembo calipers
 * - Detailed cockpit: flat-bottom steering wheel (rotates with steer), illuminated gauge cluster,
 *   center nav console, dual bucket seats, A-pillars, rear-view & side wing mirrors
 * - Evening-responsive LED headlights, laser tailbar, active brake glow & ground shadow catcher
 */
export function SportsCar3D({ carRef, telemetryRef, timeOfDayRef }) {
  const chassisRef = useRef(null);
  const doorPivotRef = useRef(null);
  const steeringWheelRef = useRef(null);
  const brakeLightMatRef = useRef(null);
  const reverseLightMatRef = useRef(null);
  const headlightMatRef = useRef(null);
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

    // Sculpted aerodynamic front hood & nose deck silhouette (Side Z-Y profile extruded across X)
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(0.55, 0.24);
    hoodShape.lineTo(2.14, 0.25);
    hoodShape.quadraticCurveTo(2.26, 0.42, 2.15, 0.56);
    hoodShape.quadraticCurveTo(1.65, 0.72, 0.85, 0.82);
    hoodShape.lineTo(0.54, 0.84);
    hoodShape.closePath();

    const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
      depth: 1.56,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.06,
      bevelSegments: 4,
    });
    hoodGeo.rotateY(-Math.PI / 2);
    hoodGeo.translate(0.78, 0, 0);

    // Sculpted fastback rear deck & diffuser shell
    const rearShape = new THREE.Shape();
    rearShape.moveTo(-2.14, 0.34);
    rearShape.lineTo(-0.66, 0.24);
    rearShape.lineTo(-0.66, 0.96);
    rearShape.quadraticCurveTo(-1.25, 1.06, -1.96, 0.88);
    rearShape.quadraticCurveTo(-2.16, 0.72, -2.14, 0.34);
    rearShape.closePath();

    const rearGeo = new THREE.ExtrudeGeometry(rearShape, {
      depth: 1.62,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.06,
      bevelSegments: 4,
    });
    rearGeo.rotateY(-Math.PI / 2);
    rearGeo.translate(0.81, 0, 0);

    // Tapered coupe roof canopy shell (generous headroom for seated driver inside cabin)
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-0.88, 1.24);
    roofShape.lineTo(-0.34, 1.35);
    roofShape.lineTo(0.28, 1.36);
    roofShape.quadraticCurveTo(0.39, 1.35, 0.42, 1.29);
    roofShape.lineTo(0.24, 1.26);
    roofShape.lineTo(-0.82, 1.17);
    roofShape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: 1.22,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.045,
      bevelSegments: 3,
    });
    roofGeo.rotateY(-Math.PI / 2);
    roofGeo.translate(0.61, 0, 0);

    return { carbonTex, dashTex, hoodGeo, rearGeo, roofGeo };
  }, []);

  useEffect(() => {
    return () => {
      assets.carbonTex.dispose();
      assets.dashTex.dispose();
      assets.hoodGeo.dispose();
      assets.rearGeo.dispose();
      assets.roofGeo.dispose();
    };
  }, [assets]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const tel = telemetryRef?.current;
    if (!tel) return;

    // 1. Suspension roll, dive & micro-bump spring feel
    if (chassisRef.current) {
      chassisRef.current.position.y = tel.suspBounce || 0;
      chassisRef.current.rotation.x = tel.pitch || 0;
      chassisRef.current.rotation.z = tel.roll || 0;
    }

    // 2. Hinged driver door swing (-Z trails backward from +Z A-pillar hinge -> negative Y swings outward)
    if (doorPivotRef.current) {
      const targetAngle = -(tel.doorOpen || 0) * 1.05;
      doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(
        doorPivotRef.current.rotation.y,
        targetAngle,
        1 - Math.exp(-9 * dt)
      );
    }

    // 3. Front wheels steer angle & 4-wheel forward roll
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

    // 4. Brake, reverse & evening headlight intensity
    if (brakeLightMatRef.current) {
      brakeLightMatRef.current.emissiveIntensity = tel.braking ? 3.8 : 1.1;
    }
    if (reverseLightMatRef.current) {
      reverseLightMatRef.current.emissiveIntensity = tel.reversing ? 3.2 : 0.05;
    }
    const dusk = THREE.MathUtils.clamp(((timeOfDayRef?.current ?? 0.25) - 0.35) / 0.45, 0, 1);
    const lightsOn = tel.occupied || dusk > 0.15;
    if (headlightMatRef.current) {
      headlightMatRef.current.emissiveIntensity = lightsOn ? 1.8 + dusk * 2.4 : 0.7;
    }
    const spotPower = lightsOn ? dusk * 42 + 6 : 0;
    if (headSpotLRef.current) headSpotLRef.current.intensity = spotPower;
    if (headSpotRRef.current) headSpotRRef.current.intensity = spotPower;
  });

  const paintMatProps = {
    color: "#1e4b9e",
    metalness: 0.84,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.65,
  };

  return (
    <group ref={carRef}>
      <GltfModelSlot slotKey="sportsCar">
        <group ref={chassisRef}>
          {/* Metallic sculpted front hood, nose cowl & air splitter */}
          <mesh geometry={assets.hoodGeo} castShadow receiveShadow>
            <meshPhysicalMaterial {...paintMatProps} />
          </mesh>
          {/* Carbon-fiber front splitter lip */}
          <mesh position={[0, 0.21, 2.08]} castShadow>
            <boxGeometry args={[1.76, 0.04, 0.36]} />
            <meshStandardMaterial map={assets.carbonTex} roughness={0.32} metalness={0.5} />
          </mesh>
          {/* Honeycomb Front Radiator Grille & Side Air Intakes */}
          <mesh position={[0, 0.36, 2.18]}>
            <boxGeometry args={[1.05, 0.18, 0.05]} />
            <meshStandardMaterial color="#090d16" roughness={0.55} metalness={0.65} />
          </mesh>
          {[-0.74, 0.74].map((sx) => (
            <mesh key={sx} position={[sx, 0.36, 2.12]} rotation={[0, sx > 0 ? -0.22 : 0.22, 0]}>
              <boxGeometry args={[0.26, 0.14, 0.08]} />
              <meshStandardMaterial map={assets.carbonTex} roughness={0.35} />
            </mesh>
          ))}
          {/* Dorsal Roof Shark-Fin Antenna */}
          <mesh position={[0, 1.28, -0.45]} rotation={[-0.35, 0, 0]} castShadow>
            <boxGeometry args={[0.03, 0.12, 0.18]} />
            <meshStandardMaterial map={assets.carbonTex} roughness={0.3} />
          </mesh>
          {/* Sculpted hood twin aero intake vents */}
          <mesh position={[0, 0.76, 1.38]} rotation={[0.14, 0, 0]}>
            <boxGeometry args={[0.74, 0.03, 0.44]} />
            <meshStandardMaterial color="#0b1120" roughness={0.5} metalness={0.6} />
          </mesh>

          {/* Fastback rear quarter haunches & rear bumper diffuser */}
          <mesh geometry={assets.rearGeo} castShadow receiveShadow>
            <meshPhysicalMaterial {...paintMatProps} />
          </mesh>
          {/* Carbon rear diffuser & strakes */}
          <mesh position={[0, 0.26, -2.08]} castShadow>
            <boxGeometry args={[1.66, 0.14, 0.28]} />
            <meshStandardMaterial map={assets.carbonTex} roughness={0.35} metalness={0.55} />
          </mesh>
          {/* Quad brushed chrome exhaust tailpipes */}
          {[-0.56, -0.4, 0.4, 0.56].map((ex) => (
            <mesh key={ex} position={[ex, 0.27, -2.18]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.048, 0.052, 0.14, 16]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.18} />
            </mesh>
          ))}

          {/* Swan-neck active Carbon GT Rear Wing */}
          <mesh position={[0, 1.15, -1.98]} rotation={[0.1, 0, 0]} castShadow>
            <boxGeometry args={[1.72, 0.035, 0.26]} />
            <meshStandardMaterial map={assets.carbonTex} roughness={0.28} metalness={0.55} />
          </mesh>
          {[-0.44, 0.44].map((wx) => (
            <mesh key={wx} position={[wx, 1.0, -1.94]} rotation={[-0.22, 0, 0]} castShadow>
              <boxGeometry args={[0.04, 0.28, 0.14]} />
              <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
            </mesh>
          ))}

          {/* Chassis floorpan & carbon side skirts */}
          <mesh position={[0, 0.25, -0.04]} receiveShadow castShadow>
            <boxGeometry args={[1.78, 0.09, 2.3]} />
            <meshStandardMaterial map={assets.carbonTex} roughness={0.45} metalness={0.35} />
          </mesh>
          {/* Passenger Right Fixed Door (X = -0.84) */}
          <mesh position={[-0.86, 0.56, -0.05]} castShadow receiveShadow>
            <boxGeometry args={[0.09, 0.52, 1.24]} />
            <meshPhysicalMaterial {...paintMatProps} />
          </mesh>
          <mesh position={[-0.84, 0.94, -0.08]} rotation={[0, 0, 0.22]}>
            <boxGeometry args={[0.03, 0.34, 1.08]} />
            <meshPhysicalMaterial
              color="#7dd3fc"
              transparent
              opacity={0.22}
              roughness={0.05}
              metalness={0.15}
            />
          </mesh>

          {/* Driver Left Hinged Door (Pivot at front A-pillar [0.86, 0.56, 0.57]) */}
          <group ref={doorPivotRef} position={[0.86, 0.56, 0.57]}>
            <mesh position={[0, 0, -0.62]} castShadow receiveShadow>
              <boxGeometry args={[0.09, 0.52, 1.24]} />
              <meshPhysicalMaterial {...paintMatProps} />
            </mesh>
            {/* Interior door trim card */}
            <mesh position={[-0.045, 0.01, -0.62]}>
              <boxGeometry args={[0.03, 0.42, 1.12]} />
              <meshStandardMaterial color="#111827" roughness={0.68} />
            </mesh>
            {/* Accent LED door stitch line */}
            <mesh position={[-0.06, 0.12, -0.62]}>
              <boxGeometry args={[0.015, 0.015, 0.9]} />
              <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.2} />
            </mesh>
            {/* Frameless driver window glass */}
            <mesh position={[-0.02, 0.38, -0.65]} rotation={[0, 0, -0.22]}>
              <boxGeometry args={[0.025, 0.34, 1.06]} />
              <meshPhysicalMaterial
                color="#7dd3fc"
                transparent
                opacity={0.22}
                roughness={0.05}
                metalness={0.15}
              />
            </mesh>
          </group>

          {/* Aerodynamic Side Wing Mirrors */}
          {[1, -1].map((side) => (
            <group key={side} position={[side * 0.97, 0.85, 0.48]}>
              <mesh rotation={[0, side * -0.15, 0]} castShadow>
                <boxGeometry args={[0.2, 0.09, 0.12]} />
                <meshStandardMaterial map={assets.carbonTex} roughness={0.28} metalness={0.5} />
              </mesh>
              <mesh position={[0, 0, -0.062]}>
                <planeGeometry args={[0.16, 0.065]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.96} roughness={0.05} />
              </mesh>
            </group>
          ))}

          {/* Sleek Roof Canopy, Sloped A-Pillars & Panoramic Windshield (Hood cowl -> Roof leading edge) */}
          <mesh geometry={assets.roofGeo} castShadow>
            <meshPhysicalMaterial {...paintMatProps} />
          </mesh>
          {/* Slender A-Pillars spanning hood cowl (y=0.81, z=0.86) cleanly up-back to roof edge (y=1.33, z=0.35) */}
          {[0.66, -0.66].map((px) => (
            <mesh key={px} position={[px, 1.07, 0.6]} rotation={[-0.78, 0, px > 0 ? -0.14 : 0.14]} castShadow>
              <boxGeometry args={[0.055, 0.74, 0.055]} />
              <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.6} />
            </mesh>
          ))}
          {/* Curved Tinted Panoramic Windshield Glass flush between A-pillars */}
          <mesh position={[0, 1.07, 0.6]} rotation={[-0.78, 0, 0]}>
            <planeGeometry args={[1.34, 0.72]} />
            <meshPhysicalMaterial
              color="#bae6fd"
              transparent
              opacity={0.22}
              roughness={0.04}
              metalness={0.14}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* ==================== DETAILED INTERACTIVE COCKPIT INTERIOR ==================== */}
          {/* Sculpted carbon/leather dashboard cowl */}
          <mesh position={[0, 0.72, 0.48]} receiveShadow>
            <boxGeometry args={[1.48, 0.28, 0.44]} />
            <meshStandardMaterial color="#111827" roughness={0.72} />
          </mesh>
          {/* Illuminated Driver Instrument Cluster Display (X = +0.42) */}
          <mesh position={[0.42, 0.79, 0.25]} rotation={[-0.18, Math.PI, 0]}>
            <planeGeometry args={[0.36, 0.13]} />
            <meshBasicMaterial map={assets.dashTex} />
          </mesh>
          {/* Center Infotainment Navigation Display */}
          <mesh position={[0, 0.75, 0.25]} rotation={[-0.22, Math.PI, 0]}>
            <planeGeometry args={[0.26, 0.15]} />
            <meshStandardMaterial
              color="#082f49"
              emissive="#0284c7"
              emissiveIntensity={0.95}
              roughness={0.2}
            />
          </mesh>
          {/* Center Tunnel & Alloy Gear Shifter Console */}
          <mesh position={[0, 0.44, -0.12]}>
            <boxGeometry args={[0.26, 0.34, 1.06]} />
            <meshStandardMaterial map={assets.carbonTex} roughness={0.4} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.64, 0.04]} rotation={[0.18, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.032, 0.12, 12]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
          </mesh>

          {/* Rotating Flat-Bottom Sport Steering Wheel at Driver Eye Line (X = +0.42) */}
          <group position={[0.42, 0.8, 0.16]} rotation={[-0.24, 0, 0]}>
            <group ref={steeringWheelRef}>
              <mesh>
                <torusGeometry args={[0.155, 0.022, 12, 32]} />
                <meshStandardMaterial color="#1f2937" roughness={0.55} />
              </mesh>
              {/* Top blue center alignment stripe */}
              <mesh position={[0, 0.155, 0]}>
                <boxGeometry args={[0.024, 0.03, 0.048]} />
                <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.6} />
              </mesh>
              {/* Steering Hub & 3 spokes */}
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

          {/* Dual Bolstered Racing Bucket Seats (seated cleanly under roof canopy) */}
          {[0.42, -0.42].map((sx) => (
            <group key={sx} position={[sx, 0.29, -0.19]}>
              <mesh position={[0, 0.06, 0.08]}>
                <boxGeometry args={[0.46, 0.11, 0.48]} />
                <meshStandardMaterial color="#1e293b" roughness={0.65} />
              </mesh>
              <mesh position={[0, 0.36, -0.14]} rotation={[-0.22, 0, 0]}>
                <boxGeometry args={[0.44, 0.56, 0.11]} />
                <meshStandardMaterial color="#1e293b" roughness={0.62} />
              </mesh>
              <mesh position={[0, 0.67, -0.21]} rotation={[-0.1, 0, 0]}>
                <boxGeometry args={[0.24, 0.15, 0.1]} />
                <meshStandardMaterial color="#0f172a" roughness={0.5} />
              </mesh>
            </group>
          ))}

          {/* Interior Rear-View Mirror */}
          <mesh position={[0, 1.24, 0.34]}>
            <boxGeometry args={[0.22, 0.06, 0.035]} />
            <meshStandardMaterial color="#0f172a" roughness={0.3} />
          </mesh>

          {/* ==================== HEADLIGHTS, TAILBAR & GROUND CONTACT SHADOW ==================== */}
          {/* LED Headlight Blades & Beams */}
          {[-0.64, 0.64].map((hx) => (
            <mesh key={hx} position={[hx, 0.56, 2.13]} rotation={[0.1, hx > 0 ? -0.18 : 0.18, 0]}>
              <boxGeometry args={[0.3, 0.07, 0.06]} />
              <meshStandardMaterial
                ref={hx > 0 ? headlightMatRef : undefined}
                color="#e0f2fe"
                emissive="#bae6fd"
                emissiveIntensity={1.4}
              />
            </mesh>
          ))}
          <primitive object={headTargetL} />
          <primitive object={headTargetR} />
          <spotLight
            ref={headSpotLRef}
            position={[0.65, 0.58, 2.2]}
            target={headTargetL}
            angle={0.48}
            penumbra={0.65}
            distance={65}
            color="#e0f2fe"
            intensity={0}
          />
          <spotLight
            ref={headSpotRRef}
            position={[-0.65, 0.58, 2.2]}
            target={headTargetR}
            angle={0.48}
            penumbra={0.65}
            distance={65}
            color="#e0f2fe"
            intensity={0}
          />

          {/* Full-Width Rear LED Tailbar & Brake Lamp Glow */}
          <mesh position={[0, 0.74, -2.14]}>
            <boxGeometry args={[1.56, 0.065, 0.04]} />
            <meshStandardMaterial
              ref={brakeLightMatRef}
              color="#ef4444"
              emissive="#dc2626"
              emissiveIntensity={1.1}
            />
          </mesh>
          {/* Reversing Lamps */}
          {[-0.58, 0.58].map((rx) => (
            <mesh key={rx} position={[rx, 0.64, -2.14]}>
              <boxGeometry args={[0.16, 0.035, 0.03]} />
              <meshStandardMaterial
                ref={rx > 0 ? reverseLightMatRef : undefined}
                color="#f8fafc"
                emissive="#ffffff"
                emissiveIntensity={0.05}
              />
            </mesh>
          ))}

          {/* AKM Vanity License Plate */}
          <mesh position={[0, 0.48, -2.16]} rotation={[0, Math.PI, 0]}>
            <boxGeometry args={[0.42, 0.11, 0.02]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>

          {/* Soft Underbody Contact Shadow Plane */}
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.3, 4.75]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.46} depthWrite={false} />
          </mesh>
        </group>

        {/* ==================== 4 MULTI-SPOKE WHEELS WITH BREMBO CALIPERS ==================== */}
        {WHEEL_POSITIONS.map((w, idx) => (
          <group
            key={w.key}
            ref={idx === 0 ? flSteerRef : idx === 1 ? frSteerRef : undefined}
            position={[w.x, 0.36, w.z]}
          >
            {/* Stationary Red Brake Caliper inside steering knuckle */}
            <mesh position={[w.side * -0.02, 0.08, -0.11]}>
              <boxGeometry args={[0.09, 0.14, 0.09]} />
              <meshStandardMaterial color="#dc2626" metalness={0.55} roughness={0.28} />
            </mesh>

            {/* Rotating Tire + Alloy Rim + 5-Twin Spokes + Slotted Brake Rotor */}
            <group
              ref={(el) => {
                spinRefs.current[idx] = el;
              }}
            >
              {/* Sculpted radial tire rubber */}
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.36, 0.36, w.front ? 0.24 : 0.27, 28]} />
                <meshStandardMaterial color="#141820" roughness={0.82} metalness={0.08} />
              </mesh>
              {/* Brushed alloy rim barrel */}
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.24, 0.24, w.front ? 0.246 : 0.276, 24]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
              </mesh>
              {/* Ventilated steel brake disc */}
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.19, 0.19, 0.04, 20]} />
                <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.35} />
              </mesh>
              {/* 5 Alloy Wheel Spokes on outer face */}
              {SPOKE_ANGLES.map((ang) => (
                <mesh
                  key={ang}
                  position={[w.side * 0.125, Math.cos(ang) * 0.115, Math.sin(ang) * 0.115]}
                  rotation={[ang, 0, 0]}
                >
                  <boxGeometry args={[0.024, 0.21, 0.032]} />
                  <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.14} />
                </mesh>
              ))}
              {/* Center hub lock nut */}
              <mesh
                position={[w.side * 0.132, 0, 0]}
                rotation={[0, 0, Math.PI / 2]}
              >
                <cylinderGeometry args={[0.042, 0.042, 0.025, 14]} />
                <meshStandardMaterial color="#0284c7" metalness={0.85} roughness={0.22} />
              </mesh>
            </group>
          </group>
        ))}
      </GltfModelSlot>
    </group>
  );
}
