import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sampleOpenWorldTerrainY } from "../../../constants/drivingWorldData";

// Pedestrian paths safely tucked inside green lawns & lakeside promenades (well clear of asphalt lanes)
const WALKING_ROUTES = [
  { ax: -28, az: -124, bx: 12, bz: -124, speed: 1.75, shirt: "#2563eb", hair: "#1f2937", scale: 0.94 },
  { ax: 82, az: -102, bx: 108, bz: -82, speed: 1.55, shirt: "#e11d48", hair: "#451a03", scale: 0.92 },
  { ax: 132, az: -50, bx: 136, bz: -8, speed: 1.65, shirt: "#0d9488", hair: "#111827", scale: 0.95 },
  { ax: 120, az: 48, bx: 104, bz: 86, speed: 1.5, shirt: "#7c3aed", hair: "#292524", scale: 0.9 },
  { ax: 52, az: 118, bx: 16, bz: 132, speed: 1.7, shirt: "#ea580c", hair: "#0f172a", scale: 0.93 },
  { ax: -48, az: 132, bx: -88, bz: 112, speed: 1.6, shirt: "#0284c7", hair: "#3f2e21", scale: 0.92 },
  { ax: -138, az: 52, bx: -136, bz: 4, speed: 1.65, shirt: "#db2777", hair: "#111827", scale: 0.94 },
  { ax: -46, az: -26, bx: -52, bz: 26, speed: 1.45, shirt: "#16a34a", hair: "#1e293b", scale: 0.94 },
];

const DOG_WALKER_ROUTES = [
  { ax: -42, az: -120, bx: -14, bz: -116, speed: 1.5, ownerShirt: "#0284c7", dogColor: "#d97706", breed: "Golden Retriever" },
  { ax: 118, az: -76, bx: 132, bz: -44, speed: 1.4, ownerShirt: "#f59e0b", dogColor: "#1f2937", breed: "Labrador" },
  { ax: -6, az: 134, bx: -42, bz: 134, speed: 1.55, ownerShirt: "#ec4899", dogColor: "#b45309", breed: "Beagle" },
  { ax: -124, az: -12, bx: -112, bz: -52, speed: 1.45, ownerShirt: "#10b981", dogColor: "#e2e8f0", breed: "Terrier" },
];

/**
 * Reusable Articulated Pedestrian / Child figure.
 */
function ArticulatedPerson({
  scale = 0.94,
  shirtColor = "#2563eb",
  pantsColor = "#1e293b",
  skinColor = "#c88a64",
  hairColor = "#111827",
  walkPhaseRef,
  rootRef,
  sitAngle = 0,
}) {
  const leftLeg = useRef(null);
  const rightLeg = useRef(null);
  const leftArm = useRef(null);
  const rightArm = useRef(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (walkPhaseRef && typeof walkPhaseRef.current === "number") {
      walkPhaseRef.current += dt * 6.2;
      const p = walkPhaseRef.current;
      const legSwing = sitAngle ? sitAngle : Math.sin(p) * 0.56;
      const armSwing = sitAngle ? -0.35 : Math.sin(p) * 0.45;
      if (leftLeg.current) leftLeg.current.rotation.x = legSwing;
      if (rightLeg.current) rightLeg.current.rotation.x = sitAngle ? sitAngle : -legSwing;
      if (leftArm.current) leftArm.current.rotation.x = -armSwing;
      if (rightArm.current) rightArm.current.rotation.x = sitAngle ? -0.35 : armSwing;
    }
  });

  return (
    <group ref={rootRef} scale={scale}>
      {/* Torso */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <capsuleGeometry args={[0.17, 0.36, 6, 12]} />
        <meshStandardMaterial color={shirtColor} roughness={0.62} />
      </mesh>
      {/* Head + Hair */}
      <group position={[0, 1.56, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.14, 14, 14]} />
          <meshStandardMaterial color={skinColor} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.05, -0.02]}>
          <sphereGeometry args={[0.146, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshStandardMaterial color={hairColor} roughness={0.78} />
        </mesh>
      </group>
      {/* Arms */}
      <group ref={leftArm} position={[0.21, 1.32, 0]}>
        <mesh position={[0, -0.19, 0]} castShadow>
          <capsuleGeometry args={[0.055, 0.3, 5, 8]} />
          <meshStandardMaterial color={shirtColor} roughness={0.65} />
        </mesh>
        <mesh position={[0, -0.38, 0]}>
          <sphereGeometry args={[0.048, 8, 8]} />
          <meshStandardMaterial color={skinColor} roughness={0.55} />
        </mesh>
      </group>
      <group ref={rightArm} position={[-0.21, 1.32, 0]}>
        <mesh position={[0, -0.19, 0]} castShadow>
          <capsuleGeometry args={[0.055, 0.3, 5, 8]} />
          <meshStandardMaterial color={shirtColor} roughness={0.65} />
        </mesh>
        <mesh position={[0, -0.38, 0]}>
          <sphereGeometry args={[0.048, 8, 8]} />
          <meshStandardMaterial color={skinColor} roughness={0.55} />
        </mesh>
      </group>
      {/* Legs */}
      <group ref={leftLeg} position={[0.085, 0.84, 0]}>
        <mesh position={[0, -0.36, 0]} castShadow>
          <capsuleGeometry args={[0.068, 0.54, 5, 10]} />
          <meshStandardMaterial color={pantsColor} roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.72, 0.03]} castShadow>
          <boxGeometry args={[0.095, 0.07, 0.18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} />
        </mesh>
      </group>
      <group ref={rightLeg} position={[-0.085, 0.84, 0]}>
        <mesh position={[0, -0.36, 0]} castShadow>
          <capsuleGeometry args={[0.068, 0.54, 5, 10]} />
          <meshStandardMaterial color={pantsColor} roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.72, 0.03]} castShadow>
          <boxGeometry args={[0.095, 0.07, 0.18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Strolling Pedestrian moving smoothly back & forth along a landscaped walkway.
 */
function StrollingPedestrian({ route, index }) {
  const walkerRef = useRef(null);
  const phaseRef = useRef(index * 1.4);

  const groundY = useMemo(() => {
    const mx = (route.ax + route.bx) * 0.5;
    const mz = (route.az + route.bz) * 0.5;
    return { aY: sampleOpenWorldTerrainY(route.ax, route.az), bY: sampleOpenWorldTerrainY(route.bx, route.bz), mx, mz };
  }, [route]);

  useFrame((state) => {
    const t = state.clock.elapsedTime * 0.14 * route.speed + index * 0.37;
    const pingPong = 0.5 - 0.5 * Math.cos(t);
    const dirForward = Math.sin(t) >= 0;

    const x = THREE.MathUtils.lerp(route.ax, route.bx, pingPong);
    const z = THREE.MathUtils.lerp(route.az, route.bz, pingPong);
    const y = THREE.MathUtils.lerp(groundY.aY, groundY.bY, pingPong);
    const yaw = Math.atan2(route.bx - route.ax, route.bz - route.az) + (dirForward ? 0 : Math.PI);

    if (walkerRef.current) {
      walkerRef.current.position.set(x, y, z);
      walkerRef.current.rotation.y = yaw;
    }
  });

  return (
    <ArticulatedPerson
      rootRef={walkerRef}
      walkPhaseRef={phaseRef}
      scale={route.scale}
      shirtColor={route.shirt}
      hairColor={route.hair}
    />
  );
}

/**
 * Person walking an animated Dog on a Leash!
 */
function DogWalkerPair({ route, index }) {
  const pairRef = useRef(null);
  const personPhaseRef = useRef(index * 1.1);
  const tailRef = useRef(null);
  const flRef = useRef(null);
  const frRef = useRef(null);
  const blRef = useRef(null);
  const brRef = useRef(null);

  const endpoints = useMemo(
    () => ({
      yA: sampleOpenWorldTerrainY(route.ax, route.az),
      yB: sampleOpenWorldTerrainY(route.bx, route.bz),
    }),
    [route]
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const u = t * 0.13 * route.speed + index * 0.5;
    const pingPong = 0.5 - 0.5 * Math.cos(u);
    const dirForward = Math.sin(u) >= 0;

    const x = THREE.MathUtils.lerp(route.ax, route.bx, pingPong);
    const z = THREE.MathUtils.lerp(route.az, route.bz, pingPong);
    const y = THREE.MathUtils.lerp(endpoints.yA, endpoints.yB, pingPong);
    const yaw = Math.atan2(route.bx - route.ax, route.bz - route.az) + (dirForward ? 0 : Math.PI);

    if (pairRef.current) {
      pairRef.current.position.set(x, y, z);
      pairRef.current.rotation.y = yaw;
    }

    if (tailRef.current) tailRef.current.rotation.z = Math.sin(t * 14 + index) * 0.48;
    const trot = t * 9.5 + index;
    if (flRef.current) flRef.current.rotation.x = Math.sin(trot) * 0.55;
    if (brRef.current) brRef.current.rotation.x = Math.sin(trot) * 0.55;
    if (frRef.current) frRef.current.rotation.x = -Math.sin(trot) * 0.55;
    if (blRef.current) blRef.current.rotation.x = -Math.sin(trot) * 0.55;
  });

  return (
    <group ref={pairRef}>
      {/* Person holding leash */}
      <ArticulatedPerson
        walkPhaseRef={personPhaseRef}
        scale={0.94}
        shirtColor={route.ownerShirt}
      />

      {/* Leash spanning cleanly from right hand to Dog collar */}
      <mesh position={[-0.08, 0.72, 0.65]} rotation={[-0.58, 0.22, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.38, 6]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.5} />
      </mesh>

      {/* Articulated Walking Dog 1.25m ahead (+Z) */}
      <group position={[0.2, 0, 1.25]}>
        {/* Dog Body */}
        <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <capsuleGeometry args={[0.16, 0.42, 6, 12]} />
          <meshStandardMaterial color={route.dogColor} roughness={0.75} />
        </mesh>
        {/* Collar */}
        <mesh position={[0, 0.48, 0.24]} rotation={[Math.PI / 4, 0, 0]}>
          <torusGeometry args={[0.14, 0.025, 6, 16]} />
          <meshStandardMaterial color="#ef4444" roughness={0.4} />
        </mesh>
        {/* Head + Muzzle + Floppy Ears */}
        <group position={[0, 0.62, 0.34]}>
          <mesh castShadow>
            <sphereGeometry args={[0.14, 12, 12]} />
            <meshStandardMaterial color={route.dogColor} roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.04, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.075, 0.14, 10]} />
            <meshStandardMaterial color={route.dogColor} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.02, 0.21]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshStandardMaterial color="#0f172a" roughness={0.3} />
          </mesh>
          {[-0.12, 0.12].map((ex) => (
            <mesh key={ex} position={[ex, 0.02, -0.02]} rotation={[0.2, 0, ex > 0 ? -0.35 : 0.35]}>
              <boxGeometry args={[0.05, 0.14, 0.09]} />
              <meshStandardMaterial color={route.dogColor} roughness={0.8} />
            </mesh>
          ))}
        </group>
        {/* Wagging Tail */}
        <group ref={tailRef} position={[0, 0.5, -0.26]}>
          <mesh position={[0, 0.14, -0.08]} rotation={[-0.65, 0, 0]}>
            <capsuleGeometry args={[0.032, 0.22, 5, 8]} />
            <meshStandardMaterial color={route.dogColor} roughness={0.75} />
          </mesh>
        </group>
        {/* 4 Trotting Legs */}
        {[
          { r: flRef, pos: [0.09, 0.34, 0.18] },
          { r: frRef, pos: [-0.09, 0.34, 0.18] },
          { r: blRef, pos: [0.09, 0.34, -0.18] },
          { r: brRef, pos: [-0.09, 0.34, -0.18] },
        ].map((leg, lIdx) => (
          <group key={lIdx} ref={leg.r} position={leg.pos}>
            <mesh position={[0, -0.16, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.032, 0.32, 8]} />
              <meshStandardMaterial color={route.dogColor} roughness={0.78} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Children Playing Zone A: Animated Youth Soccer Pass on Sunlit Valley Pitch (visible right along main highway!)
 */
function ChildrenSoccerGame() {
  const originX = -32;
  const originZ = -114;
  const groundY = useMemo(() => sampleOpenWorldTerrainY(originX, originZ), [originX, originZ]);
  const ballRef = useRef(null);
  const k1Phase = useRef(0.3);
  const k2Phase = useRef(2.4);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ballRef.current) {
      const cycle = Math.sin(t * 2.1);
      ballRef.current.position.set(cycle * 3.2, 0.2 + Math.abs(Math.cos(t * 2.1)) * 0.28, 0);
      ballRef.current.rotation.z = -t * 5;
    }
  });

  return (
    <group position={[originX, groundY, originZ]}>
      <group position={[-3.8, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <ArticulatedPerson walkPhaseRef={k1Phase} scale={0.72} shirtColor="#38bdf8" pantsColor="#0f172a" />
      </group>
      <group position={[3.8, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <ArticulatedPerson walkPhaseRef={k2Phase} scale={0.7} shirtColor="#f97316" pantsColor="#1e293b" />
      </group>
      <group position={[0.4, 0, -2.5]} rotation={[0, Math.PI, 0]}>
        <ArticulatedPerson walkPhaseRef={k1Phase} scale={0.68} shirtColor="#eab308" pantsColor="#0f172a" />
      </group>
      {/* Rolling & arcing soccer ball */}
      <mesh ref={ballRef} position={[0, 0.22, 0]} castShadow>
        <sphereGeometry args={[0.22, 14, 14]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.45} />
      </mesh>
      {/* Mini Soccer Goal Frames */}
      {[-5.2, 5.2].map((gx) => (
        <group key={gx} position={[gx, 0.75, 0]} rotation={[0, gx > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <mesh position={[-1.1, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 1.5, 8]} /><meshStandardMaterial color="#ffffff" /></mesh>
          <mesh position={[1.1, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 1.5, 8]} /><meshStandardMaterial color="#ffffff" /></mesh>
          <mesh position={[0, 0.75, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, 2.2, 8]} /><meshStandardMaterial color="#ffffff" /></mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Children Playing Zone B: Park Playground with Animated Swing Set, Colorful Slide & Hopping Kid!
 */
function PlaygroundZone() {
  const originX = 78;
  const originZ = -104;
  const groundY = useMemo(() => sampleOpenWorldTerrainY(originX, originZ), [originX, originZ]);
  const swingPivotRef = useRef(null);
  const hoopKidRef = useRef(null);
  const idlePhase = useRef(0);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (swingPivotRef.current) {
      swingPivotRef.current.rotation.x = Math.sin(t * 2.2) * 0.58;
    }
    if (hoopKidRef.current) {
      hoopKidRef.current.position.y = Math.abs(Math.sin(t * 4.5)) * 0.36;
    }
  });

  return (
    <group position={[originX, groundY, originZ]} rotation={[0, 0.35, 0]}>
      {/* Swing Set A-Frame */}
      <mesh position={[0, 3.2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 4.4, 8]} />
        <meshStandardMaterial color="#ef4444" roughness={0.4} metalness={0.3} />
      </mesh>
      {[-2.1, 2.1].map((px) => (
        <group key={px} position={[px, 1.6, 0]}>
          <mesh position={[0, 0, 0.8]} rotation={[-0.25, 0, 0]} castShadow><cylinderGeometry args={[0.07, 0.08, 3.4, 8]} /><meshStandardMaterial color="#3b82f6" /></mesh>
          <mesh position={[0, 0, -0.8]} rotation={[0.25, 0, 0]} castShadow><cylinderGeometry args={[0.07, 0.08, 3.4, 8]} /><meshStandardMaterial color="#3b82f6" /></mesh>
        </group>
      ))}
      {/* Swinging Child */}
      <group ref={swingPivotRef} position={[0, 3.2, 0]}>
        <mesh position={[-0.35, -1.1, 0]}><cylinderGeometry args={[0.015, 0.015, 2.2, 6]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
        <mesh position={[0.35, -1.1, 0]}><cylinderGeometry args={[0.015, 0.015, 2.2, 6]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
        <mesh position={[0, -2.2, 0]}><boxGeometry args={[0.85, 0.08, 0.38]} /><meshStandardMaterial color="#f59e0b" /></mesh>
        <group position={[0, -2.6, 0]}>
          <ArticulatedPerson walkPhaseRef={idlePhase} sitAngle={-1.1} scale={0.68} shirtColor="#a855f7" />
        </group>
      </group>

      {/* Playground Slide */}
      <group position={[4.5, 0, 0.5]}>
        <mesh position={[0, 1.3, -1]} castShadow><boxGeometry args={[1.2, 2.6, 1.2]} /><meshStandardMaterial color="#f59e0b" roughness={0.45} /></mesh>
        <mesh position={[0, 1.25, 0.7]} rotation={[0.58, 0, 0]} castShadow><boxGeometry args={[0.9, 0.14, 3.0]} /><meshStandardMaterial color="#10b981" roughness={0.25} /></mesh>
      </group>

      {/* Jumping / Playing Kid Beside Playground */}
      <group ref={hoopKidRef} position={[-3.4, 0, 1.2]}>
        <ArticulatedPerson walkPhaseRef={idlePhase} scale={0.66} shirtColor="#ec4899" />
      </group>
    </group>
  );
}

/**
 * Children Playing Zone C: Kids Flying Colorful Kites Along the Central Alpine Meadow + Lake Sailboat!
 */
function LakesidePlayAndBoats() {
  const boatRef = useRef(null);
  const kite1Ref = useRef(null);
  const kite2Ref = useRef(null);
  const kiteY1 = useMemo(() => sampleOpenWorldTerrainY(-94, 72), []);
  const kiteY2 = useMemo(() => sampleOpenWorldTerrainY(-88, 76), []);
  const phase = useRef(0);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (boatRef.current) {
      const ang = t * 0.09;
      boatRef.current.position.set(-10 + Math.cos(ang) * 19, -0.74, 5 + Math.sin(ang) * 19);
      boatRef.current.rotation.y = -ang;
    }
    if (kite1Ref.current) {
      kite1Ref.current.position.y = 7.5 + Math.sin(t * 1.9) * 0.8;
      kite1Ref.current.rotation.z = Math.sin(t * 2.5) * 0.25;
    }
    if (kite2Ref.current) {
      kite2Ref.current.position.y = 8.4 + Math.cos(t * 1.7) * 0.7;
      kite2Ref.current.rotation.z = Math.cos(t * 2.3) * 0.22;
    }
  });

  return (
    <group>
      {/* Lake Sailboat Gliding on Water */}
      <group ref={boatRef} position={[-10, -0.74, 5]}>
        <mesh position={[0, 0.25, 0]} castShadow><boxGeometry args={[1.5, 0.55, 3.6]} /><meshStandardMaterial color="#78350f" roughness={0.6} /></mesh>
        <mesh position={[0, 2.1, 0]} castShadow><cylinderGeometry args={[0.05, 0.06, 3.6, 8]} /><meshStandardMaterial color="#f8fafc" /></mesh>
        <mesh position={[0, 2.3, 0.5]} rotation={[0, Math.PI / 2, 0]}><coneGeometry args={[1.25, 2.8, 3]} /><meshStandardMaterial color="#e0f2fe" roughness={0.5} side={THREE.DoubleSide} /></mesh>
      </group>

      {/* Two Kids Flying Diamond Kites */}
      <group position={[-94, kiteY1, 72]}>
        <ArticulatedPerson walkPhaseRef={phase} scale={0.7} shirtColor="#06b6d4" />
        <mesh ref={kite1Ref} position={[1.2, 7.5, -2.5]} rotation={[0.45, 0.2, 0]} castShadow>
          <octahedronGeometry args={[0.72, 0]} />
          <meshStandardMaterial color="#f43f5e" emissive="#f43f5e" emissiveIntensity={0.25} />
        </mesh>
      </group>
      <group position={[-88, kiteY2, 76]}>
        <ArticulatedPerson walkPhaseRef={phase} scale={0.68} shirtColor="#22c55e" />
        <mesh ref={kite2Ref} position={[-0.9, 8.4, -2.2]} rotation={[0.4, -0.2, 0]} castShadow>
          <octahedronGeometry args={[0.72, 0]} />
          <meshStandardMaterial color="#eab308" emissive="#eab308" emissiveIntensity={0.25} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Brings the open world alive with pedestrians, dog walkers, children playing & serene lake life.
 */
export function WorldLivingLife3D() {
  return (
    <group>
      {WALKING_ROUTES.map((route, i) => (
        <StrollingPedestrian key={i} route={route} index={i} />
      ))}
      {DOG_WALKER_ROUTES.map((route, i) => (
        <DogWalkerPair key={i} route={route} index={i} />
      ))}
      <ChildrenSoccerGame />
      <PlaygroundZone />
      <LakesidePlayAndBoats />
    </group>
  );
}
