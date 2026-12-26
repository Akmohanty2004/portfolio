import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sampleDayTerrainY } from "./realisticAssets";

const BENCHES = [
  { x: 5.05, z: -15, rotY: -Math.PI / 2 },
  { x: -5.05, z: -40, rotY: Math.PI / 2 },
  { x: 5.05, z: -66, rotY: -Math.PI / 2 },
  { x: 5.05, z: -90, rotY: -Math.PI / 2 },
  { x: -5.05, z: -116, rotY: Math.PI / 2 },
  { x: -5.05, z: -168, rotY: Math.PI / 2 },
];

const PARK_LAMPS = [
  { x: -4.2, z: -12 },
  { x: 4.2, z: -12 },
  { x: 4.2, z: -36 },
  { x: -4.2, z: -64 },
  { x: 4.2, z: -88 },
  { x: -4.2, z: -118 },
  { x: 4.2, z: -146 },
  { x: -4.2, z: -170 },
  { x: 4.2, z: -196 },
];

const SHRUB_CLUSTERS = [
  [-6.8, -10, 0.9],
  [7.0, -24, 1.05],
  [-8.2, -39, 1.15],
  [-12.5, -42, 0.95],
  [7.2, -64, 0.95],
  [-7.2, -92, 1.0],
  [7.4, -120, 1.1],
  [-7.5, -148, 0.92],
  [7.1, -175, 1.0],
  [-7.2, -198, 0.96],
];

/**
 * Reusable articulated 3D person mesh for natural outdoor park activities (soccer, badminton,
 * kite flying, jogging, sitting) with solid Z-buffer fade compatibility.
 */
function ParkPerson({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  shirtColor = "#2563eb",
  shortsColor = "#0f172a",
  skinColor = "#c88a64",
  hairColor = "#111827",
  racketSide = null,
  bodyRef = null,
  leftArmRef = null,
  rightArmRef = null,
  leftLegRef = null,
  rightLegRef = null,
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group ref={bodyRef}>
        {/* Torso Shirt */}
        <mesh position={[0, 1.08, 0]} userData={{ isOpaqueSolid: true }} castShadow>
          <capsuleGeometry args={[0.17, 0.34, 6, 12]} />
          <meshStandardMaterial color={shirtColor} roughness={0.72} />
        </mesh>

        {/* Neck joining torso cleanly to head */}
        <mesh position={[0, 1.35, 0]} userData={{ isOpaqueSolid: true }}>
          <cylinderGeometry args={[0.048, 0.056, 0.1, 10]} />
          <meshStandardMaterial color={skinColor} roughness={0.62} />
        </mesh>

        {/* Head & Hair */}
        <group position={[0, 1.5, 0]}>
          <mesh userData={{ isOpaqueSolid: true }} castShadow>
            <sphereGeometry args={[0.14, 14, 14]} />
            <meshStandardMaterial color={skinColor} roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.05, -0.02]} userData={{ isOpaqueSolid: true }}>
            <sphereGeometry args={[0.146, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color={hairColor} roughness={0.82} />
          </mesh>
        </group>

        {/* Left & Right Arms */}
        <group ref={leftArmRef} position={[-0.23, 1.24, 0]}>
          <mesh position={[0, -0.18, 0]} userData={{ isOpaqueSolid: true }} castShadow>
            <capsuleGeometry args={[0.052, 0.28, 5, 8]} />
            <meshStandardMaterial color={skinColor} roughness={0.65} />
          </mesh>
          {racketSide === "left" && <BadmintonRacket />}
        </group>

        <group ref={rightArmRef} position={[0.23, 1.24, 0]}>
          <mesh position={[0, -0.18, 0]} userData={{ isOpaqueSolid: true }} castShadow>
            <capsuleGeometry args={[0.052, 0.28, 5, 8]} />
            <meshStandardMaterial color={skinColor} roughness={0.65} />
          </mesh>
          {racketSide === "right" && <BadmintonRacket />}
        </group>

        {/* Left & Right Legs + Sneakers (soles flush at y=0) */}
        <group ref={leftLegRef} position={[-0.095, 0.675, 0]}>
          <mesh position={[0, -0.19, 0]} userData={{ isOpaqueSolid: true }} castShadow>
            <capsuleGeometry args={[0.068, 0.3, 5, 8]} />
            <meshStandardMaterial color={shortsColor} roughness={0.78} />
          </mesh>
          <mesh position={[0, -0.45, 0]} userData={{ isOpaqueSolid: true }}>
            <capsuleGeometry args={[0.055, 0.24, 5, 8]} />
            <meshStandardMaterial color={skinColor} roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.64, 0.04]} userData={{ isOpaqueSolid: true }} castShadow>
            <boxGeometry args={[0.1, 0.07, 0.19]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} />
          </mesh>
        </group>

        <group ref={rightLegRef} position={[0.095, 0.675, 0]}>
          <mesh position={[0, -0.19, 0]} userData={{ isOpaqueSolid: true }} castShadow>
            <capsuleGeometry args={[0.068, 0.3, 5, 8]} />
            <meshStandardMaterial color={shortsColor} roughness={0.78} />
          </mesh>
          <mesh position={[0, -0.45, 0]} userData={{ isOpaqueSolid: true }}>
            <capsuleGeometry args={[0.055, 0.24, 5, 8]} />
            <meshStandardMaterial color={skinColor} roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.64, 0.04]} userData={{ isOpaqueSolid: true }} castShadow>
            <boxGeometry args={[0.1, 0.07, 0.19]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function BadmintonRacket() {
  return (
    <group position={[0, -0.34, 0.08]} rotation={[0.9, 0, 0]}>
      <mesh position={[0, -0.16, 0]} userData={{ isOpaqueSolid: true }}>
        <cylinderGeometry args={[0.015, 0.015, 0.34, 8]} />
        <meshStandardMaterial color="#38bdf8" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.42, 0]} userData={{ isOpaqueSolid: true }}>
        <torusGeometry args={[0.12, 0.015, 8, 20]} />
        <meshStandardMaterial color="#facc15" metalness={0.4} roughness={0.4} />
      </mesh>
    </group>
  );
}

/**
 * Brings the daytime natural valley to life with animated people playing football, badminton,
 * flying a kite in the breeze, jogging, picnicking beside the shore, sailing on the lake,
 * plus charming park benches, garden bushes, and timber walkways lamps.
 */
export function DayWorldLife3D() {
  const lifeRootRef = useRef(null);

  // Soccer players & bouncing football refs
  const soccerBallRef = useRef(null);
  const s1BodyRef = useRef(null);
  const s1RightLegRef = useRef(null);
  const s2BodyRef = useRef(null);
  const s2LeftLegRef = useRef(null);

  // Badminton players & shuttlecock refs
  const shuttleRef = useRef(null);
  const b1BodyRef = useRef(null);
  const b1ArmRef = useRef(null);
  const b2BodyRef = useRef(null);
  const b2ArmRef = useRef(null);

  // Kite runner + soaring kite + dynamic string + sailboat + jogger refs
  const kiteRef = useRef(null);
  const kiteLineRef = useRef(null);
  const kiteBodyRef = useRef(null);
  const boatRef = useRef(null);
  const joggerGroupRef = useRef(null);
  const jogLeftLegRef = useRef(null);
  const jogRightLegRef = useRef(null);
  const jogLeftArmRef = useRef(null);
  const jogRightArmRef = useRef(null);

  const kiteLineGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([0.18, 0.96, 0, 0.9, 5.4, -0.5], 3));
    return geo;
  }, []);

  useEffect(() => () => kiteLineGeo.dispose(), [kiteLineGeo]);

  const ground = useMemo(
    () => ({
      soccerCenterY: sampleDayTerrainY(-12.5, -14),
      badmintonCenterY: sampleDayTerrainY(13.2, -35),
      kiteY: sampleDayTerrainY(12.2, -66),
      picnicY: sampleDayTerrainY(-12.2, -120),
      jogY: sampleDayTerrainY(10.8, -88),
      benches: BENCHES.map((b) => ({ ...b, y: sampleDayTerrainY(b.x, b.z) })),
      lamps: PARK_LAMPS.map((l) => ({ ...l, y: sampleDayTerrainY(l.x, l.z) })),
      shrubs: SHRUB_CLUSTERS.map(([x, z, s]) => ({
        x,
        y: sampleDayTerrainY(x, z),
        z,
        s,
      })),
    }),
    []
  );

  useFrame((state) => {
    if (!lifeRootRef.current?.parent?.visible) return;
    const t = state.clock.elapsedTime;

    // 1. Animated Soccer Pass & Rolling Ball Arc
    const passCycle = (t * 0.65) % 2;
    const kickForward = passCycle < 1 ? passCycle : 2 - passCycle;
    const easedPass = kickForward * kickForward * (3 - 2 * kickForward);
    if (soccerBallRef.current) {
      const bz = -1.9 + easedPass * 3.8;
      const bounceY = 0.2 + Math.abs(Math.sin(kickForward * Math.PI)) * 0.55;
      soccerBallRef.current.position.set(Math.sin(t * 1.4) * 0.14, bounceY, bz);
      soccerBallRef.current.rotation.x = t * 5.2;
      soccerBallRef.current.rotation.z = t * 3.1;
    }
    const p1Kick = passCycle < 0.35 ? Math.sin((passCycle / 0.35) * Math.PI) : 0;
    const p2Kick =
      passCycle >= 1 && passCycle < 1.35 ? Math.sin(((passCycle - 1) / 0.35) * Math.PI) : 0;
    if (s1RightLegRef.current) s1RightLegRef.current.rotation.x = -p1Kick * 0.85;
    if (s2LeftLegRef.current) s2LeftLegRef.current.rotation.x = -p2Kick * 0.85;
    if (s1BodyRef.current) s1BodyRef.current.position.y = Math.abs(Math.sin(t * 3.6)) * 0.05;
    if (s2BodyRef.current) s2BodyRef.current.position.y = Math.abs(Math.cos(t * 3.6)) * 0.05;

    // 2. Animated Badminton Rally
    const rally = (t * 0.9) % 2;
    const rallySide = rally < 1 ? rally : 2 - rally;
    if (shuttleRef.current) {
      const sz = -2.1 + rallySide * 4.2;
      const arcY = 1.4 + Math.sin(rallySide * Math.PI) * 1.75;
      shuttleRef.current.position.set(0, arcY, sz);
      shuttleRef.current.rotation.x = rally < 1 ? 0.55 : -0.55;
    }
    const swing1 = rally < 0.28 ? Math.sin((rally / 0.28) * Math.PI) : 0;
    const swing2 = rally >= 1 && rally < 1.28 ? Math.sin(((rally - 1) / 0.28) * Math.PI) : 0;
    if (b1ArmRef.current) {
      b1ArmRef.current.rotation.x = -0.35 - swing1 * 1.35;
      b1ArmRef.current.rotation.z = -0.22;
    }
    if (b2ArmRef.current) {
      b2ArmRef.current.rotation.x = -0.35 - swing2 * 1.35;
      b2ArmRef.current.rotation.z = 0.22;
    }
    if (b1BodyRef.current) b1BodyRef.current.position.y = swing1 * 0.22 + Math.sin(t * 3) * 0.03;
    if (b2BodyRef.current) b2BodyRef.current.position.y = swing2 * 0.22 + Math.cos(t * 3) * 0.03;

    // 3. Kite Floating & Dynamic Tether String
    if (kiteRef.current) {
      const kx = 0.9 + Math.sin(t * 1.1) * 0.65;
      const ky = 5.4 + Math.cos(t * 1.6) * 0.45;
      kiteRef.current.position.x = kx;
      kiteRef.current.position.y = ky;
      kiteRef.current.rotation.z = -0.22 + Math.sin(t * 1.8) * 0.14;
      kiteRef.current.rotation.y = Math.cos(t * 0.9) * 0.25;
      const lPos = kiteLineRef.current?.geometry?.attributes?.position;
      if (lPos) {
        lPos.setXYZ(1, kx, ky, -0.5);
        lPos.needsUpdate = true;
      }
    }
    if (kiteBodyRef.current) {
      kiteBodyRef.current.position.y = Math.abs(Math.sin(t * 2.8)) * 0.04;
    }

    // 4. Sailboat Gently Crossing Alpine Lake (-15, -52)
    if (boatRef.current) {
      boatRef.current.position.x = -15 + Math.cos(t * 0.22) * 4.2;
      boatRef.current.position.z = -52 + Math.sin(t * 0.22) * 3.8;
      boatRef.current.position.y = 0.07 + Math.sin(t * 2.1) * 0.03;
      boatRef.current.rotation.y = -t * 0.22;
      boatRef.current.rotation.z = Math.sin(t * 1.7) * 0.045;
    }

    // 5. Park Jogger Along Sunny East Path
    if (joggerGroupRef.current) {
      const loopZ = Math.sin(t * 0.35) * 6.5;
      const stride = t * 7.2;
      const facing = Math.cos(t * 0.35) >= 0 ? 0 : Math.PI;
      joggerGroupRef.current.position.z = loopZ;
      joggerGroupRef.current.position.y =
        sampleDayTerrainY(10.8, -88 + loopZ) + Math.abs(Math.cos(stride)) * 0.06;
      joggerGroupRef.current.rotation.y = facing;
      if (jogLeftLegRef.current) jogLeftLegRef.current.rotation.x = Math.sin(stride) * 0.65;
      if (jogRightLegRef.current) jogRightLegRef.current.rotation.x = -Math.sin(stride) * 0.65;
      if (jogLeftArmRef.current) jogLeftArmRef.current.rotation.x = -Math.sin(stride) * 0.55;
      if (jogRightArmRef.current) jogRightArmRef.current.rotation.x = Math.sin(stride) * 0.55;
    }
  });

  return (
    <group ref={lifeRootRef}>
      {/* ================= 1. SOCCER / FOOTBALL PLAYERS ON SUNNY WEST MEADOW ================= */}
      <group position={[-12.5, ground.soccerCenterY, -14]}>
        <ParkPerson
          position={[0, 0, -2.35]}
          rotation={[0, 0, 0]}
          shirtColor="#f97316"
          shortsColor="#1e293b"
          bodyRef={s1BodyRef}
          rightLegRef={s1RightLegRef}
        />
        <ParkPerson
          position={[0, 0, 2.35]}
          rotation={[0, Math.PI, 0]}
          shirtColor="#2563eb"
          shortsColor="#0f172a"
          bodyRef={s2BodyRef}
          leftLegRef={s2LeftLegRef}
        />
        {/* Soccer Ball */}
        <mesh ref={soccerBallRef} position={[0, 0.22, 0]} userData={{ isOpaqueSolid: true }} castShadow>
          <icosahedronGeometry args={[0.21, 1]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.45} />
        </mesh>
      </group>

      {/* ================= 2. BADMINTON RALLY NEAR EAST OBSERVATORY MEADOW ================= */}
      <group position={[13.2, ground.badmintonCenterY, -35]}>
        <ParkPerson
          position={[0, 0, -2.4]}
          rotation={[0, 0, 0]}
          shirtColor="#10b981"
          shortsColor="#1e293b"
          racketSide="right"
          bodyRef={b1BodyRef}
          rightArmRef={b1ArmRef}
        />
        <ParkPerson
          position={[0, 0, 2.4]}
          rotation={[0, Math.PI, 0]}
          shirtColor="#eab308"
          shortsColor="#334155"
          racketSide="right"
          bodyRef={b2BodyRef}
          rightArmRef={b2ArmRef}
        />
        <mesh ref={shuttleRef} position={[0, 2.2, 0]} userData={{ isOpaqueSolid: true }} castShadow>
          <coneGeometry args={[0.09, 0.22, 10]} />
          <meshStandardMaterial color="#fef08a" roughness={0.35} />
        </mesh>
      </group>

      {/* ================= 3. FLYING A COLORFUL KITE IN THE BREEZE ================= */}
      <group position={[12.2, ground.kiteY, -66]}>
        <ParkPerson
          position={[0, 0, 0]}
          rotation={[0, -0.5, 0]}
          scale={0.9}
          shirtColor="#ec4899"
          shortsColor="#1e293b"
          bodyRef={kiteBodyRef}
        />
        <lineSegments ref={kiteLineRef} geometry={kiteLineGeo} userData={{ isCustomShader: true }}>
          <lineBasicMaterial color="#e2e8f0" transparent opacity={0.62} />
        </lineSegments>
        <group ref={kiteRef} position={[0.9, 5.4, -0.5]}>
          <mesh rotation={[0.1, 0, Math.PI / 4]} userData={{ isOpaqueSolid: true }} castShadow>
            <boxGeometry args={[0.72, 0.72, 0.04]} />
            <meshStandardMaterial color="#f43f5e" roughness={0.5} />
          </mesh>
          <mesh
            position={[0.04, 0.04, 0.025]}
            rotation={[0.1, 0, Math.PI / 4]}
            userData={{ isOpaqueSolid: true }}
          >
            <boxGeometry args={[0.4, 0.4, 0.03]} />
            <meshStandardMaterial color="#facc15" roughness={0.45} />
          </mesh>
          <mesh position={[-0.2, -0.7, 0]} rotation={[0, 0, -0.25]} userData={{ isOpaqueSolid: true }}>
            <boxGeometry args={[0.06, 0.65, 0.02]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.5} />
          </mesh>
        </group>
      </group>

      {/* ================= 4. PARK JOGGER ON SUNNY TRAIL ================= */}
      <group position={[10.8, 0, -88]}>
        <group ref={joggerGroupRef} position={[0, ground.jogY, 0]}>
          <ParkPerson
            shirtColor="#0ea5e9"
            shortsColor="#0f172a"
            leftArmRef={jogLeftArmRef}
            rightArmRef={jogRightArmRef}
            leftLegRef={jogLeftLegRef}
            rightLegRef={jogRightLegRef}
          />
        </group>
      </group>

      {/* ================= 5. SHADED PICNIC BLANKET & BASKET CORNER ================= */}
      <group position={[-12.2, ground.picnicY, -120]}>
        <mesh position={[0, 0.04, 0]} userData={{ isOpaqueSolid: true }} receiveShadow>
          <boxGeometry args={[2.6, 0.04, 2.0]} />
          <meshStandardMaterial color="#ef4444" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.065, 0]} userData={{ isOpaqueSolid: true }} receiveShadow>
          <boxGeometry args={[2.0, 0.02, 1.4]} />
          <meshStandardMaterial color="#fef2f2" roughness={0.9} />
        </mesh>
        {/* Picnic Basket */}
        <mesh position={[0.4, 0.24, -0.2]} userData={{ isOpaqueSolid: true }} castShadow>
          <boxGeometry args={[0.56, 0.34, 0.4]} />
          <meshStandardMaterial color="#b45309" roughness={0.85} />
        </mesh>
        <ParkPerson
          position={[-0.65, -0.15, 0.2]}
          rotation={[0, 0.85, 0]}
          scale={0.92}
          shirtColor="#a855f7"
          shortsColor="#1e293b"
        />
      </group>

      {/* ================= 6. GLIDING SAILBOAT ON ALPINE LAKE ================= */}
      <group ref={boatRef} position={[-15, 0.07, -52]}>
        {/* Wooden Hull */}
        <mesh position={[0, 0.14, 0]} userData={{ isOpaqueSolid: true }} castShadow>
          <boxGeometry args={[0.72, 0.26, 1.65]} />
          <meshStandardMaterial color="#78350f" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.28, 0]} userData={{ isOpaqueSolid: true }}>
          <boxGeometry args={[0.6, 0.06, 1.4]} />
          <meshStandardMaterial color="#d97706" roughness={0.7} />
        </mesh>
        {/* Mast & White Triangle Sail */}
        <mesh position={[0, 1.05, 0]} userData={{ isOpaqueSolid: true }} castShadow>
          <cylinderGeometry args={[0.025, 0.03, 1.6, 8]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.12, 0.28]} rotation={[0, Math.PI / 2, 0]} userData={{ isOpaqueSolid: true }} castShadow>
          <coneGeometry args={[0.52, 1.25, 3]} />
          <meshStandardMaterial color="#ffffff" roughness={0.55} />
        </mesh>
      </group>

      {/* ================= 7. WOODEN PARK BENCHES & CLASSIC PATHWAY LAMPS ================= */}
      {ground.benches.map((b, idx) => (
        <group key={idx} position={[b.x, b.y, b.z]} rotation={[0, b.rotY, 0]}>
          {/* Bench Slats & Backrest */}
          <mesh position={[0, 0.44, 0]} userData={{ isOpaqueSolid: true }} castShadow receiveShadow>
            <boxGeometry args={[1.6, 0.08, 0.56]} />
            <meshStandardMaterial color="#92400e" roughness={0.82} />
          </mesh>
          <mesh
            position={[0, 0.82, -0.24]}
            rotation={[0.14, 0, 0]}
            userData={{ isOpaqueSolid: true }}
            castShadow
          >
            <boxGeometry args={[1.6, 0.42, 0.07]} />
            <meshStandardMaterial color="#78350f" roughness={0.82} />
          </mesh>
          {[-0.64, 0.64].map((lx) => (
            <mesh key={lx} position={[lx, 0.22, 0]} userData={{ isOpaqueSolid: true }} castShadow>
              <boxGeometry args={[0.1, 0.44, 0.5]} />
              <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.45} />
            </mesh>
          ))}
        </group>
      ))}

      {ground.lamps.map((lp, idx) => (
        <group key={idx} position={[lp.x, lp.y, lp.z]}>
          <mesh position={[0, 1.65, 0]} userData={{ isOpaqueSolid: true }} castShadow>
            <cylinderGeometry args={[0.045, 0.08, 3.3, 10]} />
            <meshStandardMaterial color="#1e293b" metalness={0.68} roughness={0.32} />
          </mesh>
          <mesh position={[0, 3.38, 0]} userData={{ isOpaqueSolid: true }}>
            <sphereGeometry args={[0.17, 14, 12]} />
            <meshStandardMaterial
              color="#fef9c3"
              emissive="#fbbf24"
              emissiveIntensity={0.08}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 3.55, 0]} userData={{ isOpaqueSolid: true }}>
            <coneGeometry args={[0.26, 0.16, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.28} />
          </mesh>
        </group>
      ))}

      {/* ================= 8. NATURAL GARDEN BUSH CLUSTERS & SHORE STONES ================= */}
      {ground.shrubs.map((sh, idx) => (
        <group key={idx} position={[sh.x, sh.y, sh.z]} scale={sh.s}>
          <mesh position={[0, 0.32, 0]} userData={{ isOpaqueSolid: true }} castShadow receiveShadow>
            <dodecahedronGeometry args={[0.52, 1]} />
            <meshStandardMaterial color="#15803d" roughness={0.9} />
          </mesh>
          <mesh position={[0.42, 0.22, 0.18]} userData={{ isOpaqueSolid: true }} castShadow>
            <dodecahedronGeometry args={[0.36, 1]} />
            <meshStandardMaterial color="#22c55e" roughness={0.88} />
          </mesh>
          <mesh position={[-0.38, 0.2, -0.14]} userData={{ isOpaqueSolid: true }} castShadow>
            <dodecahedronGeometry args={[0.32, 1]} />
            <meshStandardMaterial color="#166534" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
