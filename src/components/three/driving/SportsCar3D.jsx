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
import { applyClearcoatFlakeShader } from "./pbrShaders";

const WHEEL_POSITIONS = [
  { key: "fl", x: 0.87, z: 1.44, front: true, side: 1 },
  { key: "fr", x: -0.87, z: 1.44, front: true, side: -1 },
  { key: "rl", x: 0.88, z: -1.36, front: false, side: 1 },
  { key: "rr", x: -0.88, z: -1.36, front: false, side: -1 },
];

const SPOKE_ANGLES = [0, 1, 2, 3, 4].map((i) => (i * Math.PI * 2) / 5);

/**
 * Generates a watertight sculpted lofted bodywork BufferGeometry along Z from ordered
 * cross-section rings [(x, y, z)...]. Each ring runs counter-clockwise looking from +Z
 * toward -Z so every triangle normal naturally points outward for mirror-smooth clearcoat highlights!
 */
function buildSculptedLoft(rings, capStart = true, capEnd = true) {
  const numRings = rings.length;
  const ptsPerRing = rings[0].length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r < numRings; r++) {
    const v = r / Math.max(1, numRings - 1);
    const ring = rings[r];
    for (let p = 0; p < ptsPerRing; p++) {
      const [x, y, z] = ring[p];
      positions.push(x, y, z);
      uvs.push(p / ptsPerRing, v);
    }
  }

  for (let r = 0; r < numRings - 1; r++) {
    const a0 = r * ptsPerRing;
    const b0 = (r + 1) * ptsPerRing;
    for (let p = 0; p < ptsPerRing; p++) {
      const pn = (p + 1) % ptsPerRing;
      // Ring increases along +Z; CCW looking from +Z => outward normal
      indices.push(a0 + p, b0 + p, a0 + pn);
      indices.push(a0 + pn, b0 + p, b0 + pn);
    }
  }

  // Flip if signed volume is negative so normals are mathematically guaranteed outward
  let vol = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const i0 = indices[i] * 3;
    const i1 = indices[i + 1] * 3;
    const i2 = indices[i + 2] * 3;
    const ax = positions[i0], ay = positions[i0 + 1], az = positions[i0 + 2];
    const bx = positions[i1], by = positions[i1 + 1], bz = positions[i1 + 2];
    const cx = positions[i2], cy = positions[i2 + 1], cz = positions[i2 + 2];
    vol +=
      (ax * (by * cz - bz * cy) +
        ay * (bz * cx - bx * cz) +
        az * (bx * cy - by * cx)) /
      6;
  }
  if (vol < 0) {
    for (let i = 0; i < indices.length; i += 3) {
      const tmp = indices[i + 1];
      indices[i + 1] = indices[i + 2];
      indices[i + 2] = tmp;
    }
  }

  const addCap = (ringIdx, reverse) => {
    const base = positions.length / 3;
    const ring = rings[ringIdx];
    let cx = 0, cy = 0, cz = 0;
    for (let p = 0; p < ptsPerRing; p++) {
      cx += ring[p][0];
      cy += ring[p][1];
      cz += ring[p][2];
    }
    cx /= ptsPerRing;
    cy /= ptsPerRing;
    cz /= ptsPerRing;
    positions.push(cx, cy, cz);
    uvs.push(0.5, 0.5);
    const r0 = ringIdx * ptsPerRing;
    for (let p = 0; p < ptsPerRing; p++) {
      const pn = (p + 1) % ptsPerRing;
      if (reverse) indices.push(base, r0 + pn, r0 + p);
      else indices.push(base, r0 + p, r0 + pn);
    }
  };

  if (capStart) addCap(0, vol >= 0);
  if (capEnd) addCap(numRings - 1, vol < 0);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates one smooth symmetrical automotive cross-section ring around the X=0 centerline.
 */
function makeAutoRing({ z, halfW, botY, shoulderY, topY, fenderBulge = 0, deckCrown = 0.05 }) {
  const hw = halfW;
  const fhw = halfW + fenderBulge;
  const midY = (botY + shoulderY) * 0.5;
  return [
    [-hw * 0.72, botY, z],
    [hw * 0.72, botY, z],
    [hw * 0.94, botY + 0.07, z],
    [fhw, midY, z],
    [fhw * 0.97, shoulderY - 0.04, z],
    [hw * 0.85, shoulderY + 0.05, z],
    [hw * 0.52, topY - 0.01, z],
    [0, topY + deckCrown, z],
    [-hw * 0.52, topY - 0.01, z],
    [-hw * 0.85, shoulderY + 0.05, z],
    [-fhw * 0.97, shoulderY - 0.04, z],
    [-fhw, midY, z],
    [-hw * 0.94, botY + 0.07, z],
  ];
}

/**
 * Showroom-grade multi-station sculpted GT Supercar ("AKM GT-R") with:
 * - Watertight lofted aerodynamic front nose, flared fender haunches, fastback tail & domed canopy
 * - Clearcoat metallic flake shader (deep royal sapphire -> cyan-cobalt pearlescent flop + sparkling flakes)
 * - Live CubeCamera reflection envMap binding on paint, glass, mirrors, chrome exhaust & forged wheels
 * - Forged concave split-Y 10-spoke wheels, Brembo 6-piston calipers, drilled steel rotors & burnt-blue exhaust
 * - Preserved hinged driver door, interior cockpit, dashboard, seated Ashis headroom & layer-1 motion-blur sharpness mask
 */
export function SportsCar3D({ carRef, telemetryRef, timeOfDayRef, envMapRef }) {
  const chassisRef = useRef(null);
  const doorPivotRef = useRef(null);
  const steeringWheelRef = useRef(null);
  const brakeLightMatRef = useRef(null);
  const reverseLightMatRefs = useRef([]);
  const headlightMatRefs = useRef([]);
  const headSpotLRef = useRef(null);
  const headSpotRRef = useRef(null);
  const lastEnvMapRef = useRef(null);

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

    // Automotive PPG-style clearcoat metallic flake paint (sapphire -> electric cobalt flop + bright micro-flakes)
    const paintMat = applyClearcoatFlakeShader(
      new THREE.MeshPhysicalMaterial({
        color: "#0e3078",
        metalness: 0.9,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.028,
        reflectivity: 1.0,
        envMapIntensity: 2.1,
      }),
      {
        flopColor: "#38bdf8",
        flakeScale: 245.0,
        flakeStrength: 0.92,
        snowStrength: 0.16,
        wetStrength: 0.92,
      }
    );

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: "#a8d5f0",
      transparent: true,
      opacity: 0.28,
      roughness: 0.03,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.2,
      side: THREE.DoubleSide,
    });

    const chromeMat = new THREE.MeshStandardMaterial({
      color: "#dce5f0",
      metalness: 0.98,
      roughness: 0.08,
      envMapIntensity: 2.2,
    });

    const mirrorMat = new THREE.MeshStandardMaterial({
      color: "#cbd5e1",
      metalness: 1.0,
      roughness: 0.02,
      envMapIntensity: 2.5,
    });

    const burntBlueMat = new THREE.MeshStandardMaterial({
      color: "#3b82f6",
      metalness: 0.95,
      roughness: 0.16,
      emissive: "#1d4ed8",
      emissiveIntensity: 0.12,
      envMapIntensity: 2.0,
    });

    const alloyRimMat = new THREE.MeshStandardMaterial({
      color: "#e2e8f0",
      metalness: 0.96,
      roughness: 0.12,
      envMapIntensity: 2.0,
    });

    const carbonMat = new THREE.MeshPhysicalMaterial({
      map: carbonTex,
      roughness: 0.26,
      metalness: 0.54,
      clearcoat: 0.72,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.45,
    });

    // Multi-station lofted GT Front Hood & Flared Fender Nose (wraps cleanly OVER front tires!)
    const hoodGeo = buildSculptedLoft(
      [
        makeAutoRing({ z: 0.54, halfW: 0.89, botY: 0.24, shoulderY: 0.78, topY: 0.85, fenderBulge: 0.05, deckCrown: 0.02 }),
        makeAutoRing({ z: 0.92, halfW: 0.9, botY: 0.24, shoulderY: 0.78, topY: 0.83, fenderBulge: 0.11, deckCrown: 0.03 }),
        makeAutoRing({ z: 1.4, halfW: 0.9, botY: 0.27, shoulderY: 0.77, topY: 0.78, fenderBulge: 0.14, deckCrown: 0.02 }),
        makeAutoRing({ z: 1.76, halfW: 0.87, botY: 0.25, shoulderY: 0.72, topY: 0.71, fenderBulge: 0.1, deckCrown: 0.02 }),
        makeAutoRing({ z: 2.04, halfW: 0.81, botY: 0.24, shoulderY: 0.59, topY: 0.6, fenderBulge: 0.04, deckCrown: 0.01 }),
        makeAutoRing({ z: 2.22, halfW: 0.69, botY: 0.24, shoulderY: 0.49, topY: 0.5, fenderBulge: 0.0, deckCrown: 0.0 }),
        makeAutoRing({ z: 2.3, halfW: 0.54, botY: 0.25, shoulderY: 0.42, topY: 0.43, fenderBulge: 0.0, deckCrown: 0.0 }),
      ],
      true,
      true
    );

    // Multi-station lofted GT Fastback Rear Deck & Muscular Quarter Haunches (z = -2.20 -> -0.66)
    const rearGeo = buildSculptedLoft(
      [
        makeAutoRing({ z: -2.2, halfW: 0.78, botY: 0.3, shoulderY: 0.82, topY: 0.89, fenderBulge: 0.03, deckCrown: 0.04 }),
        makeAutoRing({ z: -2.06, halfW: 0.85, botY: 0.28, shoulderY: 0.86, topY: 0.94, fenderBulge: 0.07, deckCrown: 0.05 }),
        makeAutoRing({ z: -1.72, halfW: 0.88, botY: 0.26, shoulderY: 0.9, topY: 0.98, fenderBulge: 0.12, deckCrown: 0.05 }),
        makeAutoRing({ z: -1.36, halfW: 0.9, botY: 0.26, shoulderY: 0.92, topY: 1.01, fenderBulge: 0.14, deckCrown: 0.04 }),
        makeAutoRing({ z: -0.98, halfW: 0.88, botY: 0.25, shoulderY: 0.88, topY: 0.97, fenderBulge: 0.09, deckCrown: 0.03 }),
        makeAutoRing({ z: -0.66, halfW: 0.87, botY: 0.24, shoulderY: 0.81, topY: 0.89, fenderBulge: 0.04, deckCrown: 0.02 }),
      ],
      true,
      true
    );

    // Smooth curved double-bubble coupe roof canopy (generous headroom above Ashis!)
    const roofGeo = buildSculptedLoft(
      [
        [
          [-0.63, 1.33, -0.92], [0.63, 1.33, -0.92], [0.58, 1.4, -0.92],
          [0.26, 1.43, -0.92], [0, 1.41, -0.92], [-0.26, 1.43, -0.92],
          [-0.58, 1.4, -0.92],
        ],
        [
          [-0.66, 1.36, -0.45], [0.66, 1.36, -0.45], [0.62, 1.45, -0.45],
          [0.3, 1.5, -0.45], [0, 1.48, -0.45], [-0.3, 1.5, -0.45],
          [-0.62, 1.45, -0.45],
        ],
        [
          [-0.66, 1.37, 0.04], [0.66, 1.37, 0.04], [0.61, 1.45, 0.04],
          [0.28, 1.49, 0.04], [0, 1.47, 0.04], [-0.28, 1.49, 0.04],
          [-0.61, 1.45, 0.04],
        ],
        [
          [-0.65, 1.37, 0.34], [0.65, 1.37, 0.34], [0.58, 1.42, 0.34],
          [0.26, 1.44, 0.34], [0, 1.43, 0.34], [-0.26, 1.44, 0.34],
          [-0.58, 1.42, 0.34],
        ],
      ],
      true,
      true
    );

    // Sculpted door skin loft (curved lower rocker crease + upper beltline bulge!)
    const doorGeo = buildSculptedLoft(
      [
        [
          [-0.045, -0.28, -0.68], [0.038, -0.28, -0.68], [0.068, -0.05, -0.68],
          [0.052, 0.19, -0.68], [0.036, 0.27, -0.68], [-0.045, 0.27, -0.68],
        ],
        [
          [-0.045, -0.28, 0.0], [0.036, -0.28, 0.0], [0.062, -0.05, 0.0],
          [0.054, 0.19, 0.0], [0.036, 0.27, 0.0], [-0.045, 0.27, 0.0],
        ],
        [
          [-0.045, -0.28, 0.68], [0.038, -0.28, 0.68], [0.072, -0.05, 0.68],
          [0.056, 0.19, 0.68], [0.036, 0.27, 0.68], [-0.045, 0.27, 0.68],
        ],
      ],
      true,
      true
    );

    // Sculpted Swan-Neck GT Airfoil Wing
    const wingShape = new THREE.Shape();
    wingShape.moveTo(-0.14, 0.0);
    wingShape.quadraticCurveTo(-0.04, 0.048, 0.14, 0.025);
    wingShape.quadraticCurveTo(0.02, 0.01, -0.14, -0.01);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 1.76,
      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 2,
    });
    wingGeo.rotateY(Math.PI / 2);
    wingGeo.translate(-0.88, 0, 0);

    return {
      carbonTex,
      dashTex,
      shadowTex,
      plateTex,
      paintMat,
      glassMat,
      chromeMat,
      mirrorMat,
      burntBlueMat,
      alloyRimMat,
      carbonMat,
      hoodGeo,
      rearGeo,
      roofGeo,
      doorGeo,
      wingGeo,
    };
  }, []);

  // Enable Layer 1 on every car mesh so PostFX vehicle-sharpness mask keeps the car crisp during motion blur!
  useEffect(() => {
    const root = carRef?.current;
    if (!root) return;
    root.traverse((obj) => {
      if (obj.isMesh && !obj.material?.transparent) {
        obj.layers.enable(1);
      }
    });
  }, [carRef]);

  useEffect(() => {
    return () => {
      assets.carbonTex.dispose();
      assets.dashTex.dispose();
      assets.shadowTex.dispose();
      assets.plateTex.dispose();
      assets.paintMat.dispose();
      assets.glassMat.dispose();
      assets.chromeMat.dispose();
      assets.mirrorMat.dispose();
      assets.burntBlueMat.dispose();
      assets.alloyRimMat.dispose();
      assets.carbonMat.dispose();
      assets.hoodGeo.dispose();
      assets.rearGeo.dispose();
      assets.roofGeo.dispose();
      assets.doorGeo.dispose();
      assets.wingGeo.dispose();
    };
  }, [assets]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const tel = telemetryRef?.current;
    if (!tel) return;

    // Bind live CubeCamera real-time world reflection texture dynamically (zero React re-renders!)
    const liveEnv = envMapRef?.current || null;
    if (liveEnv && liveEnv !== lastEnvMapRef.current) {
      lastEnvMapRef.current = liveEnv;
      [
        assets.paintMat,
        assets.glassMat,
        assets.chromeMat,
        assets.mirrorMat,
        assets.burntBlueMat,
        assets.alloyRimMat,
        assets.carbonMat,
      ].forEach((m) => {
        m.envMap = liveEnv;
        m.needsUpdate = true;
      });
    }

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
      brakeLightMatRef.current.emissiveIntensity = tel.braking ? 4.2 : 1.15;
    }
    reverseLightMatRefs.current.forEach((m) => {
      if (m) m.emissiveIntensity = tel.reversing ? 3.5 : 0.05;
    });
    const dusk = THREE.MathUtils.clamp(((timeOfDayRef?.current ?? 0.16) - 0.44) / 0.4, 0, 1);
    const lightsOn = tel.occupied || dusk > 0.12;
    headlightMatRefs.current.forEach((m) => {
      if (m) m.emissiveIntensity = lightsOn ? 2.1 + dusk * 2.6 : 0.9;
    });
    const spotPower = lightsOn ? dusk * 46 + 10 : 0;
    if (headSpotLRef.current) headSpotLRef.current.intensity = spotPower;
    if (headSpotRRef.current) headSpotRRef.current.intensity = spotPower;
  });

  return (
    <group ref={carRef}>
      <GltfModelSlot slotKey="sportsCar">
        <group ref={chassisRef}>
          {/* Lofted Sculpted Metallic Flake Hood & Flared Front Fenders */}
          <mesh geometry={assets.hoodGeo} material={assets.paintMat} castShadow receiveShadow />

          {/* Carbon-Fiber Front Aero Splitter + Dive-Plane Canards + Center Tow Hook */}
          <mesh position={[0, 0.21, 2.18]} material={assets.carbonMat} castShadow>
            <boxGeometry args={[1.8, 0.036, 0.42]} />
          </mesh>
          {[-0.9, 0.9].map((wx) => (
            <group key={wx}>
              <mesh position={[wx, 0.27, 2.08]} material={assets.carbonMat} castShadow>
                <boxGeometry args={[0.028, 0.13, 0.26]} />
              </mesh>
              <mesh
                position={[wx * 0.96, 0.36, 2.14]}
                rotation={[0.25, wx > 0 ? -0.32 : 0.32, wx > 0 ? -0.22 : 0.22]}
                material={assets.carbonMat}
              >
                <boxGeometry args={[0.14, 0.02, 0.22]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.34, 2.28]}>
            <boxGeometry args={[1.08, 0.18, 0.06]} />
            <meshStandardMaterial color="#090d16" roughness={0.48} metalness={0.72} />
          </mesh>
          {/* Twin Horizontal Intercooler Grille Strakes */}
          {[-0.04, 0.02].map((gy) => (
            <mesh key={gy} position={[0, 0.34 + gy, 2.31]} material={assets.carbonMat}>
              <boxGeometry args={[1.02, 0.015, 0.02]} />
            </mesh>
          ))}
          {[-0.72, 0.72].map((sx) => (
            <mesh key={sx} position={[sx, 0.36, 2.18]} rotation={[0, sx > 0 ? -0.28 : 0.28, 0]} material={assets.carbonMat}>
              <boxGeometry args={[0.28, 0.15, 0.08]} />
            </mesh>
          ))}
          {/* Sculpted Hood Power-Dome Carbon Extractors */}
          {[-0.22, 0.22].map((vx) => (
            <mesh key={vx} position={[vx, 0.82, 1.36]} rotation={[0.14, 0, vx > 0 ? -0.05 : 0.05]} material={assets.carbonMat}>
              <boxGeometry args={[0.28, 0.024, 0.48]} />
            </mesh>
          ))}
          {/* Subtle Flush Dark Wheel-Well Arch Eyebrows (tucked cleanly into fenders, zero sticking hoops!) */}
          {[-0.86, 0.86].map((fx) => (
            <group key={fx}>
              <mesh position={[fx * 1.07, 0.37, 1.44]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.388, 0.028, 10, 26, Math.PI]} />
                <meshStandardMaterial color="#0b1120" roughness={0.55} metalness={0.35} />
              </mesh>
              <mesh position={[fx * 1.08, 0.38, -1.36]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.395, 0.03, 10, 26, Math.PI]} />
                <meshStandardMaterial color="#0b1120" roughness={0.55} metalness={0.35} />
              </mesh>
            </group>
          ))}

          {/* Lofted Fastback Rear Deck & Muscular Haunches */}
          <mesh geometry={assets.rearGeo} material={assets.paintMat} castShadow receiveShadow />

          {/* Rear Carbon Venturi Diffuser + 5 Vertical Strakes + Rain Light */}
          <mesh position={[0, 0.26, -2.14]} material={assets.carbonMat} castShadow>
            <boxGeometry args={[1.7, 0.14, 0.3]} />
          </mesh>
          {[-0.5, -0.25, 0, 0.25, 0.5].map((fx) => (
            <mesh key={fx} position={[fx, 0.24, -2.24]} material={assets.carbonMat}>
              <boxGeometry args={[0.024, 0.12, 0.18]} />
            </mesh>
          ))}
          <mesh position={[0, 0.28, -2.29]}>
            <boxGeometry args={[0.09, 0.048, 0.02]} />
            <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.6} />
          </mesh>

          {/* Quad Titanium Exhaust Tailpipes with Heat-Blued Inner Tips */}
          {[-0.58, -0.42, 0.42, 0.58].map((ex) => (
            <group key={ex} position={[ex, 0.27, -2.23]} rotation={[Math.PI / 2, 0, 0]}>
              <mesh material={assets.chromeMat}>
                <cylinderGeometry args={[0.05, 0.055, 0.15, 22]} />
              </mesh>
              <mesh position={[0, -0.072, 0]} material={assets.burntBlueMat}>
                <torusGeometry args={[0.046, 0.008, 10, 22]} />
              </mesh>
              <mesh position={[0, -0.068, 0]}>
                <circleGeometry args={[0.042, 16]} />
                <meshBasicMaterial color="#05070c" side={THREE.DoubleSide} />
              </mesh>
            </group>
          ))}

          {/* Sculpted Airfoil Swan-Neck Carbon GT Wing + Endplates */}
          <mesh position={[0, 1.2, -2.02]} rotation={[0.08, 0, 0]} geometry={assets.wingGeo} material={assets.carbonMat} castShadow />
          {[-0.89, 0.89].map((ex) => (
            <mesh key={ex} position={[ex, 1.19, -2.02]} rotation={[0.08, 0, 0]} material={assets.carbonMat} castShadow>
              <boxGeometry args={[0.026, 0.18, 0.36]} />
            </mesh>
          ))}
          {[-0.44, 0.44].map((wx) => (
            <mesh key={wx} position={[wx, 1.03, -1.96]} rotation={[-0.24, 0, 0]} material={assets.carbonMat} castShadow>
              <boxGeometry args={[0.036, 0.32, 0.14]} />
            </mesh>
          ))}

          {/* Floorpan & Sculpted Carbon Side Aero Rocker Skirts */}
          <mesh position={[0, 0.24, -0.04]} material={assets.carbonMat} receiveShadow castShadow>
            <boxGeometry args={[1.82, 0.08, 2.34]} />
          </mesh>
          {[-0.93, 0.93].map((sx) => (
            <mesh key={sx} position={[sx, 0.24, -0.02]} material={assets.carbonMat} castShadow>
              <boxGeometry args={[0.1, 0.045, 2.12]} />
            </mesh>
          ))}

          {/* Passenger Right Sculpted Door (X = -0.86, flipped outward along -X) */}
          <group position={[-0.86, 0.56, -0.05]}>
            <mesh rotation={[0, Math.PI, 0]} geometry={assets.doorGeo} material={assets.paintMat} castShadow receiveShadow />
            <mesh position={[-0.068, 0.16, -0.32]}>
              <boxGeometry args={[0.018, 0.032, 0.19]} />
              <meshStandardMaterial color="#0f172a" metalness={0.88} roughness={0.22} />
            </mesh>
          </group>
          <mesh position={[-0.76, 1.09, -0.14]} rotation={[0, 0, -0.26]} material={assets.glassMat}>
            <boxGeometry args={[0.022, 0.52, 0.98]} />
          </mesh>

          {/* Driver Left Hinged Sculpted Door (Pivot at A-pillar [0.86, 0.56, 0.57]) */}
          <group ref={doorPivotRef} position={[0.86, 0.56, 0.57]}>
            <mesh position={[0, 0, -0.62]} geometry={assets.doorGeo} material={assets.paintMat} castShadow receiveShadow />
            <mesh position={[0.068, 0.16, -0.92]}>
              <boxGeometry args={[0.018, 0.032, 0.19]} />
              <meshStandardMaterial color="#0f172a" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh position={[-0.048, 0.01, -0.62]}>
              <boxGeometry args={[0.03, 0.44, 1.12]} />
              <meshStandardMaterial color="#111827" roughness={0.68} />
            </mesh>
            <mesh position={[-0.065, 0.12, -0.62]}>
              <boxGeometry args={[0.015, 0.015, 0.9]} />
              <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.2} />
            </mesh>
            <mesh position={[-0.1, 0.53, -0.71]} rotation={[0, 0, 0.26]} material={assets.glassMat}>
              <boxGeometry args={[0.022, 0.52, 0.98]} />
            </mesh>
          </group>

          {/* Machined Billet Fuel Filler Cap */}
          <mesh position={[0.93, 0.89, -1.06]} rotation={[0, 0, Math.PI / 2]} material={assets.chromeMat}>
            <cylinderGeometry args={[0.072, 0.072, 0.024, 20]} />
          </mesh>

          {/* Aerodynamic Carbon Wing Mirrors with Real Reflective Glass */}
          {[1, -1].map((side) => (
            <group key={side} position={[side * 0.98, 0.87, 0.48]}>
              <mesh position={[side * -0.06, -0.03, 0]} rotation={[0, 0, side * 0.55]} material={assets.carbonMat}>
                <boxGeometry args={[0.14, 0.03, 0.06]} />
              </mesh>
              <mesh rotation={[0, side * -0.16, 0]} material={assets.carbonMat} castShadow>
                <boxGeometry args={[0.21, 0.088, 0.12]} />
              </mesh>
              <mesh position={[0, 0, -0.063]} material={assets.mirrorMat}>
                <planeGeometry args={[0.16, 0.064]} />
              </mesh>
            </group>
          ))}

          {/* Double-Bubble Roof Canopy + Shark-Fin Antenna + Pillars + Panoramic Glass */}
          <mesh geometry={assets.roofGeo} material={assets.paintMat} castShadow receiveShadow />
          <mesh position={[0, 1.52, -0.5]} rotation={[-0.35, 0, 0]} material={assets.carbonMat} castShadow>
            <boxGeometry args={[0.03, 0.11, 0.19]} />
          </mesh>
          {[0.69, -0.69].map((px) => (
            <mesh key={px} position={[px, 1.12, 0.56]} rotation={[-0.76, 0, px > 0 ? 0.24 : -0.24]} castShadow>
              <boxGeometry args={[0.072, 0.84, 0.072]} />
              <meshStandardMaterial color="#0b1120" roughness={0.22} metalness={0.76} />
            </mesh>
          ))}
          {[0.69, -0.69].map((px) => (
            <mesh key={px} position={[px, 1.17, -0.94]} rotation={[0.8, 0, px > 0 ? 0.22 : -0.22]} castShadow>
              <boxGeometry args={[0.078, 0.65, 0.072]} />
              <meshStandardMaterial color="#0b1120" roughness={0.22} metalness={0.76} />
            </mesh>
          ))}
          <mesh position={[0, 1.12, 0.56]} rotation={[-0.76, 0, 0]} material={assets.glassMat}>
            <planeGeometry args={[1.38, 0.8]} />
          </mesh>
          <mesh position={[0, 1.18, -0.96]} rotation={[0.85, 0, 0]} material={assets.glassMat}>
            <planeGeometry args={[1.26, 0.64]} />
          </mesh>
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
            <meshStandardMaterial color="#082f49" emissive="#0284c7" emissiveIntensity={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.44, -0.12]} material={assets.carbonMat}>
            <boxGeometry args={[0.26, 0.34, 1.06]} />
          </mesh>
          <mesh position={[0, 0.64, 0.04]} rotation={[0.18, 0, 0]} material={assets.chromeMat}>
            <cylinderGeometry args={[0.022, 0.032, 0.12, 12]} />
          </mesh>

          <group position={[0.42, 0.8, 0.16]} rotation={[-0.24, 0, 0]}>
            <group ref={steeringWheelRef}>
              <mesh>
                <torusGeometry args={[0.155, 0.022, 12, 32]} />
                <meshStandardMaterial color="#1f2937" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.155, 0]}>
                <boxGeometry args={[0.024, 0.03, 0.048]} />
                <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.75} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} material={assets.carbonMat}>
                <cylinderGeometry args={[0.055, 0.055, 0.04, 16]} />
              </mesh>
              <mesh position={[-0.08, -0.01, 0]} material={assets.alloyRimMat}>
                <boxGeometry args={[0.15, 0.032, 0.022]} />
              </mesh>
              <mesh position={[0.08, -0.01, 0]} material={assets.alloyRimMat}>
                <boxGeometry args={[0.15, 0.032, 0.022]} />
              </mesh>
              <mesh position={[0, -0.08, 0]} material={assets.alloyRimMat}>
                <boxGeometry args={[0.034, 0.15, 0.022]} />
              </mesh>
            </group>
          </group>

          {[0.42, -0.42].map((sx) => (
            <group key={sx} position={[sx, 0.29, -0.2]}>
              <mesh position={[0, 0.06, 0.08]}>
                <boxGeometry args={[0.46, 0.11, 0.48]} />
                <meshStandardMaterial color="#1e293b" roughness={0.62} />
              </mesh>
              <mesh position={[0, 0.37, -0.14]} rotation={[-0.22, 0, 0]}>
                <boxGeometry args={[0.44, 0.58, 0.11]} />
                <meshStandardMaterial color="#1e293b" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.69, -0.21]} rotation={[-0.1, 0, 0]}>
                <boxGeometry args={[0.24, 0.15, 0.1]} />
                <meshStandardMaterial color="#0f172a" roughness={0.48} />
              </mesh>
            </group>
          ))}

          <mesh position={[0, 1.35, 0.28]}>
            <boxGeometry args={[0.22, 0.06, 0.035]} />
            <meshStandardMaterial color="#0f172a" roughness={0.3} />
          </mesh>

          {/* ==================== LASER MATRIX HEADLIGHTS, OLED TAILBAR, PLATES ==================== */}
          {[-0.58, 0.58].map((hx, idx) => (
            <group key={hx} position={[hx, 0.52, 2.13]} rotation={[0.16, hx > 0 ? -0.34 : 0.34, 0]}>
              <mesh>
                <boxGeometry args={[0.32, 0.08, 0.06]} />
                <meshStandardMaterial color="#0b1120" roughness={0.22} metalness={0.68} />
              </mesh>
              <mesh position={[0, -0.018, 0.032]}>
                <boxGeometry args={[0.28, 0.02, 0.014]} />
                <meshStandardMaterial
                  ref={(el) => {
                    headlightMatRefs.current[idx] = el;
                  }}
                  color="#e0f2fe"
                  emissive="#bae6fd"
                  emissiveIntensity={1.6}
                />
              </mesh>
              {[-0.075, 0.075].map((px) => (
                <mesh key={px} position={[px, 0.014, 0.032]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.024, 0.024, 0.02, 16]} />
                  <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={2.1} />
                </mesh>
              ))}
              {/* Flush polycarbonate lens cover catching world reflections */}
              <mesh position={[0, 0, 0.038]} material={assets.glassMat}>
                <planeGeometry args={[0.32, 0.08]} />
              </mesh>
            </group>
          ))}
          <primitive object={headTargetL} />
          <primitive object={headTargetR} />
          <spotLight
            ref={headSpotLRef}
            position={[0.65, 0.56, 2.3]}
            target={headTargetL}
            angle={0.48}
            penumbra={0.65}
            distance={65}
            color="#e0f2fe"
            intensity={0}
          />
          <spotLight
            ref={headSpotRRef}
            position={[-0.65, 0.56, 2.3]}
            target={headTargetR}
            angle={0.48}
            penumbra={0.65}
            distance={65}
            color="#e0f2fe"
            intensity={0}
          />

          <mesh position={[0, 0.74, -2.2]}>
            <boxGeometry args={[1.58, 0.06, 0.045]} />
            <meshStandardMaterial
              ref={brakeLightMatRef}
              color="#ef4444"
              emissive="#dc2626"
              emissiveIntensity={1.15}
            />
          </mesh>
          {[-0.58, 0.58].map((rx, idx) => (
            <mesh key={rx} position={[rx, 0.64, -2.2]}>
              <boxGeometry args={[0.16, 0.032, 0.03]} />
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

          <mesh position={[0, 0.34, 2.34]}>
            <planeGeometry args={[0.42, 0.105]} />
            <meshStandardMaterial map={assets.plateTex} roughness={0.32} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.49, -2.26]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.44, 0.11]} />
            <meshStandardMaterial map={assets.plateTex} roughness={0.32} metalness={0.35} />
          </mesh>

          <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.05, 5.65]} />
            <meshBasicMaterial map={assets.shadowTex} transparent opacity={0.82} depthWrite={false} />
          </mesh>
        </group>

        {/* ==================== 4 FORGED CONCAVE SPLIT-Y WHEELS WITH BREMBO CALIPERS ==================== */}
        {WHEEL_POSITIONS.map((w, idx) => (
          <group
            key={w.key}
            ref={idx === 0 ? flSteerRef : idx === 1 ? frSteerRef : undefined}
            position={[w.x, 0.36, w.z]}
          >
            {/* 6-Piston Anodized Red Brembo Brake Caliper */}
            <mesh position={[w.side * -0.015, 0.085, -0.115]}>
              <boxGeometry args={[0.1, 0.16, 0.1]} />
              <meshStandardMaterial color="#dc2626" metalness={0.65} roughness={0.22} />
            </mesh>

            <group
              ref={(el) => {
                spinRefs.current[idx] = el;
              }}
            >
              {/* Michelin-style rounded shoulder performance tire */}
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.358, 0.358, w.front ? 0.23 : 0.26, 36]} />
                <meshStandardMaterial color="#12161e" roughness={0.82} metalness={0.08} />
              </mesh>
              {[-1, 1].map((sw) => (
                <mesh key={sw} position={[sw * (w.front ? 0.098 : 0.112), 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[0.298, 0.056, 12, 34]} />
                  <meshStandardMaterial color="#151922" roughness={0.78} metalness={0.08} />
                </mesh>
              ))}
              {/* Forged Dark Gunmetal Barrel + Reflective Machined Outer Lip */}
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.242, 0.242, w.front ? 0.22 : 0.25, 32]} />
                <meshStandardMaterial color="#1f2937" metalness={0.75} roughness={0.32} />
              </mesh>
              <mesh
                position={[w.side * (w.front ? 0.116 : 0.13), 0, 0]}
                rotation={[0, Math.PI / 2, 0]}
                material={assets.chromeMat}
              >
                <torusGeometry args={[0.244, 0.017, 12, 36]} />
              </mesh>
              {/* Cross-Drilled Carbon-Ceramic Brake Rotor */}
              <mesh position={[w.side * 0.04, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.2, 0.2, 0.036, 28]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.3} />
              </mesh>
              {/* Concave Forged Split-Y 10 Spokes */}
              {SPOKE_ANGLES.map((ang) => (
                <group key={ang}>
                  <mesh
                    position={[w.side * 0.125, Math.cos(ang) * 0.118, Math.sin(ang) * 0.118]}
                    rotation={[ang + 0.11, 0, 0]}
                    material={assets.alloyRimMat}
                  >
                    <boxGeometry args={[0.022, 0.22, 0.022]} />
                  </mesh>
                  <mesh
                    position={[w.side * 0.125, Math.cos(ang) * 0.118, Math.sin(ang) * 0.118]}
                    rotation={[ang - 0.11, 0, 0]}
                    material={assets.alloyRimMat}
                  >
                    <boxGeometry args={[0.022, 0.22, 0.022]} />
                  </mesh>
                </group>
              ))}
              <mesh position={[w.side * 0.135, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.044, 0.044, 0.028, 20]} />
                <meshStandardMaterial color="#0284c7" metalness={0.92} roughness={0.16} />
              </mesh>
            </group>
          </group>
        ))}
      </GltfModelSlot>
    </group>
  );
}
