import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sampleOpenWorldTerrainY } from "../../../constants/drivingWorldData";

const WALKING_ROUTES = [
  { ax: -28, az: -124, bx: 12, bz: -124, speed: 1.75, shirt: "#2563eb", hair: "#1f2937", scale: 0.94 },
  { ax: 82, az: -102, bx: 108, bz: -82, speed: 1.55, shirt: "#b91c1c", hair: "#451a03", scale: 0.92 },
  { ax: 132, az: -50, bx: 136, bz: -8, speed: 1.65, shirt: "#0f766e", hair: "#111827", scale: 0.95 },
  { ax: 120, az: 48, bx: 104, bz: 86, speed: 1.5, shirt: "#4c1d95", hair: "#292524", scale: 0.9 },
  { ax: 52, az: 118, bx: 16, bz: 132, speed: 1.7, shirt: "#c2410c", hair: "#0f172a", scale: 0.93 },
  { ax: -48, az: 132, bx: -88, bz: 112, speed: 1.6, shirt: "#0369a1", hair: "#3f2e21", scale: 0.92 },
  { ax: -138, az: 52, bx: -136, bz: 4, speed: 1.65, shirt: "#9d174d", hair: "#111827", scale: 0.94 },
  { ax: -46, az: -26, bx: -52, bz: 26, speed: 1.45, shirt: "#15803d", hair: "#1e293b", scale: 0.94 },
];

const DOG_WALKER_ROUTES = [
  { ax: -42, az: -120, bx: -14, bz: -116, speed: 1.5, ownerShirt: "#0369a1", dogColor: "#c27c2c", breed: "Golden Retriever" },
  { ax: 118, az: -76, bx: 132, bz: -44, speed: 1.4, ownerShirt: "#b45309", dogColor: "#1f2937", breed: "Labrador" },
  { ax: -6, az: 134, bx: -42, bz: 134, speed: 1.55, ownerShirt: "#be185d", dogColor: "#92400e", breed: "Beagle" },
  { ax: -124, az: -12, bx: -112, bz: -52, speed: 1.45, ownerShirt: "#047857", dogColor: "#d6d3d1", breed: "Terrier" },
];

/**
 * Reusable Articulated Pedestrian / Child figure with neck, rounded proportions,
 * and automatic rain umbrella during Monsoon Rain season!
 */
function ArticulatedPerson({
  scale = 0.94,
  shirtColor = "#2563eb",
  pantsColor = "#1e293b",
  skinColor = "#c88d68",
  hairColor = "#111827",
  walkPhaseRef,
  rootRef,
  sitAngle = 0,
  seasonStateRef,
  allowUmbrella = false,
}) {
  const leftLeg = useRef(null);
  const rightLeg = useRef(null);
  const leftArm = useRef(null);
  const rightArm = useRef(null);
  const umbrellaRef = useRef(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const rain = seasonStateRef?.current?.rain || 0;
    const umbrellaOpen = allowUmbrella && rain > 0.25;
    if (umbrellaRef.current) {
      umbrellaRef.current.visible = umbrellaOpen;
    }

    if (walkPhaseRef && typeof walkPhaseRef.current === "number") {
      walkPhaseRef.current += dt * 6.0;
      const p = walkPhaseRef.current;
      const legSwing = sitAngle ? sitAngle : Math.sin(p) * 0.54;
      const armSwing = sitAngle ? -0.35 : Math.sin(p) * 0.42;
      if (leftLeg.current) leftLeg.current.rotation.x = legSwing;
      if (rightLeg.current) rightLeg.current.rotation.x = sitAngle ? sitAngle : -legSwing;
      if (leftArm.current) leftArm.current.rotation.x = -armSwing;
      if (rightArm.current) {
        rightArm.current.rotation.x = umbrellaOpen ? -1.1 : sitAngle ? -0.35 : armSwing;
      }
    }
  });

  return (
    <group ref={rootRef} scale={scale}>
      <mesh position={[0, 1.15, 0]} castShadow>
        <capsuleGeometry args={[0.165, 0.36, 6, 14]} />
        <meshStandardMaterial color={shirtColor} roughness={0.68} />
      </mesh>
      <mesh position={[0, 1.42, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.06, 0.1, 10]} />
        <meshStandardMaterial color={skinColor} roughness={0.62} />
      </mesh>
      <group position={[0, 1.56, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.135, 16, 14]} />
          <meshStandardMaterial color={skinColor} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.045, -0.02]}>
          <sphereGeometry args={[0.142, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshStandardMaterial color={hairColor} roughness={0.8} />
        </mesh>
      </group>
      {/* Dynamic Rain Umbrella parented to raised right hand */}
      <group ref={rightArm} position={[-0.21, 1.32, 0]}>
        <mesh position={[0, -0.19, 0]} castShadow>
          <capsuleGeometry args={[0.053, 0.3, 5, 10]} />
          <meshStandardMaterial color={shirtColor} roughness={0.68} />
        </mesh>
        <mesh position={[0, -0.38, 0]}>
          <sphereGeometry args={[0.046, 10, 10]} />
          <meshStandardMaterial color={skinColor} roughness={0.6} />
        </mesh>
        {allowUmbrella && (
          <group ref={umbrellaRef} visible={false} position={[0, -0.36, 0.04]} rotation={[1.1, 0, 0]}>
            <mesh position={[0, 0.42, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.88, 6]} />
              <meshStandardMaterial color="#1f2937" metalness={0.75} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.86, 0]} castShadow>
              <coneGeometry args={[0.72, 0.28, 14]} />
              <meshStandardMaterial color="#1e293b" roughness={0.55} side={THREE.DoubleSide} />
            </mesh>
          </group>
        )}
      </group>
      <group ref={leftLeg} position={[0.085, 0.785, 0]}>
        <mesh position={[0, -0.36, 0]} castShadow>
          <capsuleGeometry args={[0.066, 0.54, 5, 12]} />
          <meshStandardMaterial color={pantsColor} roughness={0.72} />
        </mesh>
        <mesh position={[0, -0.72, 0.03]} castShadow>
          <boxGeometry args={[0.095, 0.07, 0.18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.38} />
        </mesh>
      </group>
      <group ref={rightLeg} position={[-0.085, 0.785, 0]}>
        <mesh position={[0, -0.36, 0]} castShadow>
          <capsuleGeometry args={[0.066, 0.54, 5, 12]} />
          <meshStandardMaterial color={pantsColor} roughness={0.72} />
        </mesh>
        <mesh position={[0, -0.72, 0.03]} castShadow>
          <boxGeometry args={[0.095, 0.07, 0.18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.38} />
        </mesh>
      </group>
    </group>
  );
}

function StrollingPedestrian({ route, index, seasonStateRef }) {
  const walkerRef = useRef(null);
  const phaseRef = useRef(index * 1.4);

  useFrame((state) => {
    const t = state.clock.elapsedTime * 0.14 * route.speed + index * 0.37;
    const pingPong = 0.5 - 0.5 * Math.cos(t);
    const dirForward = Math.sin(t) >= 0;

    const x = THREE.MathUtils.lerp(route.ax, route.bx, pingPong);
    const z = THREE.MathUtils.lerp(route.az, route.bz, pingPong);
    const y = sampleOpenWorldTerrainY(x, z);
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
      seasonStateRef={seasonStateRef}
      allowUmbrella
    />
  );
}

function DogWalkerPair({ route, index, seasonStateRef }) {
  const pairRef = useRef(null);
  const personPhaseRef = useRef(index * 1.1);
  const tailRef = useRef(null);
  const flRef = useRef(null);
  const frRef = useRef(null);
  const blRef = useRef(null);
  const brRef = useRef(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const u = t * 0.13 * route.speed + index * 0.5;
    const pingPong = 0.5 - 0.5 * Math.cos(u);
    const dirForward = Math.sin(u) >= 0;

    const x = THREE.MathUtils.lerp(route.ax, route.bx, pingPong);
    const z = THREE.MathUtils.lerp(route.az, route.bz, pingPong);
    const y = sampleOpenWorldTerrainY(x, z);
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
      <ArticulatedPerson
        walkPhaseRef={personPhaseRef}
        scale={0.94}
        shirtColor={route.ownerShirt}
        seasonStateRef={seasonStateRef}
        allowUmbrella
      />

      <mesh position={[0.19, 0.72, 0.72]} rotation={[-1.18, 0.02, 0]}>
        <cylinderGeometry args={[0.011, 0.011, 1.48, 6]} />
        <meshStandardMaterial color="#b45309" roughness={0.55} />
      </mesh>

      <group position={[0.2, 0, 1.25]}>
        <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <capsuleGeometry args={[0.16, 0.42, 6, 14]} />
          <meshStandardMaterial color={route.dogColor} roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.48, 0.24]} rotation={[Math.PI / 4, 0, 0]}>
          <torusGeometry args={[0.14, 0.025, 6, 16]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.42} />
        </mesh>
        <group position={[0, 0.62, 0.34]}>
          <mesh castShadow>
            <sphereGeometry args={[0.14, 14, 12]} />
            <meshStandardMaterial color={route.dogColor} roughness={0.78} />
          </mesh>
          <mesh position={[0, -0.04, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.075, 0.14, 12]} />
            <meshStandardMaterial color={route.dogColor} roughness={0.74} />
          </mesh>
          <mesh position={[0, -0.02, 0.21]}>
            <sphereGeometry args={[0.03, 10, 10]} />
            <meshStandardMaterial color="#0f172a" roughness={0.3} />
          </mesh>
          {[-0.12, 0.12].map((ex) => (
            <mesh key={ex} position={[ex, 0.02, -0.02]} rotation={[0.2, 0, ex > 0 ? -0.35 : 0.35]}>
              <boxGeometry args={[0.05, 0.14, 0.09]} />
              <meshStandardMaterial color={route.dogColor} roughness={0.82} />
            </mesh>
          ))}
        </group>
        <group ref={tailRef} position={[0, 0.5, -0.26]}>
          <mesh position={[0, 0.14, -0.08]} rotation={[-0.65, 0, 0]}>
            <capsuleGeometry args={[0.032, 0.22, 5, 8]} />
            <meshStandardMaterial color={route.dogColor} roughness={0.78} />
          </mesh>
        </group>
        {[
          { r: flRef, pos: [0.09, 0.34, 0.18] },
          { r: frRef, pos: [-0.09, 0.34, 0.18] },
          { r: blRef, pos: [0.09, 0.34, -0.18] },
          { r: brRef, pos: [-0.09, 0.34, -0.18] },
        ].map((leg, lIdx) => (
          <group key={lIdx} ref={leg.r} position={leg.pos}>
            <mesh position={[0, -0.16, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.032, 0.32, 10]} />
              <meshStandardMaterial color={route.dogColor} roughness={0.8} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function ChildrenSoccerGame() {
  const originX = -32;
  const originZ = -114;
  const groundY = useMemo(() => sampleOpenWorldTerrainY(originX, originZ), [originX, originZ]);
  const ballRef = useRef(null);
  const k1Phase = useRef(0.3);
  const k2Phase = useRef(2.4);
  const k3Phase = useRef(4.1);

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
        <ArticulatedPerson walkPhaseRef={k1Phase} scale={0.72} shirtColor="#0284c7" pantsColor="#0f172a" />
      </group>
      <group position={[3.8, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <ArticulatedPerson walkPhaseRef={k2Phase} scale={0.7} shirtColor="#ea580c" pantsColor="#1e293b" />
      </group>
      <group position={[0.4, 0, -2.5]} rotation={[0, Math.PI, 0]}>
        <ArticulatedPerson walkPhaseRef={k3Phase} scale={0.68} shirtColor="#ca8a04" pantsColor="#0f172a" />
      </group>
      <mesh ref={ballRef} position={[0, 0.22, 0]} castShadow>
        <sphereGeometry args={[0.22, 16, 14]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.48} />
      </mesh>
      {[-5.2, 5.2].map((gx) => (
        <group key={gx} position={[gx, 0.75, 0]} rotation={[0, gx > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <mesh position={[-1.1, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 1.5, 10]} /><meshStandardMaterial color="#f8fafc" /></mesh>
          <mesh position={[1.1, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 1.5, 10]} /><meshStandardMaterial color="#f8fafc" /></mesh>
          <mesh position={[0, 0.75, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, 2.2, 10]} /><meshStandardMaterial color="#f8fafc" /></mesh>
          {/* Subtle goal net plane */}
          <mesh position={[0, 0, -0.35]}>
            <planeGeometry args={[2.18, 1.48]} />
            <meshBasicMaterial color="#e2e8f0" wireframe transparent opacity={0.38} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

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
      swingPivotRef.current.rotation.x = Math.sin(t * 2.2) * 0.56;
    }
    if (hoopKidRef.current) {
      hoopKidRef.current.position.y = Math.abs(Math.sin(t * 4.5)) * 0.34;
    }
  });

  return (
    <group position={[originX, groundY, originZ]} rotation={[0, 0.35, 0]}>
      <mesh position={[0, 3.2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 4.4, 10]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.42} metalness={0.35} />
      </mesh>
      {[-2.1, 2.1].map((px) => (
        <group key={px} position={[px, 1.6, 0]}>
          <mesh position={[0, 0, 0.8]} rotation={[-0.25, 0, 0]} castShadow><cylinderGeometry args={[0.07, 0.08, 3.4, 10]} /><meshStandardMaterial color="#1d4ed8" /></mesh>
          <mesh position={[0, 0, -0.8]} rotation={[0.25, 0, 0]} castShadow><cylinderGeometry args={[0.07, 0.08, 3.4, 10]} /><meshStandardMaterial color="#1d4ed8" /></mesh>
        </group>
      ))}
      <group ref={swingPivotRef} position={[0, 3.2, 0]}>
        <mesh position={[-0.35, -1.1, 0]}><cylinderGeometry args={[0.015, 0.015, 2.2, 6]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
        <mesh position={[0.35, -1.1, 0]}><cylinderGeometry args={[0.015, 0.015, 2.2, 6]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
        <mesh position={[0, -2.2, 0]}><boxGeometry args={[0.85, 0.08, 0.38]} /><meshStandardMaterial color="#b45309" /></mesh>
        <group position={[0, -2.74, -0.05]}>
          <ArticulatedPerson walkPhaseRef={idlePhase} sitAngle={-1.18} scale={0.68} shirtColor="#7e22ce" />
        </group>
      </group>

      <group position={[4.5, 0, 0.5]}>
        <mesh position={[0, 1.3, -1]} castShadow><boxGeometry args={[1.2, 2.6, 1.2]} /><meshStandardMaterial color="#d97706" roughness={0.48} /></mesh>
        <mesh position={[0, 1.25, 0.7]} rotation={[0.58, 0, 0]} castShadow><boxGeometry args={[0.9, 0.14, 3.0]} /><meshStandardMaterial color="#047857" roughness={0.28} /></mesh>
      </group>

      <group ref={hoopKidRef} position={[-3.4, 0, 1.2]}>
        <ArticulatedPerson walkPhaseRef={idlePhase} scale={0.66} shirtColor="#be185d" />
      </group>
    </group>
  );
}

function KiteWithString({
  hx = 0,
  hy = 0.9,
  hz = 0,
  kx = 1.2,
  kyBase = 7.5,
  kz = -2.5,
  color = "#f43f5e",
  phaseOffset = 0,
}) {
  const kiteRef = useRef(null);
  const lineRef = useRef(null);
  const lineGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([hx, hy, hz, kx, kyBase, kz], 3)
    );
    return geo;
  }, [hx, hy, hz, kx, kyBase, kz]);

  useEffect(() => () => lineGeo.dispose(), [lineGeo]);

  useFrame((state) => {
    const t = state.clock.elapsedTime + phaseOffset;
    const ky = kyBase + Math.sin(t * 1.8) * 0.75;
    if (kiteRef.current) {
      kiteRef.current.position.y = ky;
      kiteRef.current.rotation.z = Math.sin(t * 2.4) * 0.22;
    }
    const pos = lineRef.current?.geometry?.attributes?.position;
    if (pos) {
      pos.setXYZ(1, kx, ky, kz);
      pos.needsUpdate = true;
    }
  });

  return (
    <>
      <lineSegments ref={lineRef} geometry={lineGeo}>
        <lineBasicMaterial color="#e2e8f0" transparent opacity={0.55} />
      </lineSegments>
      <mesh ref={kiteRef} position={[kx, kyBase, kz]} rotation={[0.45, 0.2, 0]} castShadow>
        <octahedronGeometry args={[0.68, 0]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
    </>
  );
}

function LakesidePlayAndBoats() {
  const boatRef = useRef(null);
  const kiteY1 = useMemo(() => sampleOpenWorldTerrainY(-94, 72), []);
  const kiteY2 = useMemo(() => sampleOpenWorldTerrainY(-88, 76), []);
  const phase1 = useRef(0);
  const phase2 = useRef(1.9);

  const sailGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([0, 0.65, 0, 0, 3.85, 0, 0, 0.65, -1.85], 3)
    );
    g.computeVertexNormals();
    return g;
  }, []);

  const jibGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([0, 0.72, 0.1, 0, 3.3, 0.1, 0, 0.72, 1.45], 3)
    );
    g.computeVertexNormals();
    return g;
  }, []);

  useEffect(() => () => {
    sailGeo.dispose();
    jibGeo.dispose();
  }, [sailGeo, jibGeo]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (boatRef.current) {
      const ang = t * 0.08;
      boatRef.current.position.set(-10 + Math.cos(ang) * 18.5, -0.82, 5 + Math.sin(ang) * 18.5);
      boatRef.current.rotation.y = -ang;
      boatRef.current.rotation.z = Math.sin(t * 1.5) * 0.04;
    }
  });

  return (
    <group>
      {/* Lake Sailboat Gliding Gently on Water */}
      <group ref={boatRef} position={[-10, -0.82, 5]}>
        <mesh position={[0, 0.18, 0]} castShadow><boxGeometry args={[1.42, 0.48, 3.5]} /><meshStandardMaterial color="#f8fafc" roughness={0.32} /></mesh>
        <mesh position={[0, 0.44, 0]} castShadow><boxGeometry args={[1.28, 0.08, 3.2]} /><meshStandardMaterial color="#92400e" roughness={0.65} /></mesh>
        <mesh position={[0, 2.15, 0.05]} castShadow><cylinderGeometry args={[0.045, 0.06, 3.6, 10]} /><meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.25} /></mesh>
        <mesh geometry={sailGeo}><meshStandardMaterial color="#ffffff" roughness={0.55} side={THREE.DoubleSide} /></mesh>
        <mesh geometry={jibGeo}><meshStandardMaterial color="#fef3c7" roughness={0.55} side={THREE.DoubleSide} /></mesh>
      </group>

      {/* Kids Flying Tethered Kites */}
      <group position={[-94, kiteY1, 72]}>
        <ArticulatedPerson walkPhaseRef={phase1} scale={0.7} shirtColor="#0891b2" />
        <KiteWithString hx={0.15} hy={0.92} hz={0} kx={1.2} kyBase={7.5} kz={-2.5} color="#e11d48" phaseOffset={0} />
      </group>
      <group position={[-88, kiteY2, 76]}>
        <ArticulatedPerson walkPhaseRef={phase2} scale={0.68} shirtColor="#16a34a" />
        <KiteWithString hx={0.15} hy={0.9} hz={0} kx={-0.9} kyBase={8.4} kz={-2.2} color="#ca8a04" phaseOffset={1.7} />
      </group>
    </group>
  );
}

/**
 * Brings the open world alive with pedestrians (holding umbrellas in rain!), dog walkers,
 * children playing soccer/swings/kites & serene lake sailing.
 */
export function WorldLivingLife3D({ seasonStateRef }) {
  return (
    <group>
      {WALKING_ROUTES.map((route, i) => (
        <StrollingPedestrian key={i} route={route} index={i} seasonStateRef={seasonStateRef} />
      ))}
      {DOG_WALKER_ROUTES.map((route, i) => (
        <DogWalkerPair key={i} route={route} index={i} seasonStateRef={seasonStateRef} />
      ))}
      <ChildrenSoccerGame />
      <PlaygroundZone />
      <LakesidePlayAndBoats />
    </group>
  );
}
