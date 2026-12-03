import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HOME_GARAGE, WORLD_DESTINATIONS } from "../../../constants/drivingWorldData";
import {
  createArchitecturalWoodTexture,
  createBannerSignTexture,
  createConcreteStuccoTexture,
  createFacadeGlassTexture,
  createGarageDoorSlatTexture,
  createPlazaPaverTexture,
} from "./drivingTextures";

/**
 * Floating Collectible Golden Key rendered above every unvisited Destination stop ring.
 */
function GoldenSectionKey({ dest }) {
  const keyRef = useRef(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (keyRef.current) {
      keyRef.current.rotation.y = t * 1.9;
      keyRef.current.position.y = 2.15 + Math.sin(t * 2.8) * 0.25;
    }
  });

  const goldProps = {
    color: "#fbbf24",
    emissive: "#d97706",
    emissiveIntensity: 0.72,
    metalness: 0.94,
    roughness: 0.14,
  };

  return (
    <group position={[dest.stopPos[0], 0, dest.stopPos[2]]}>
      <group ref={keyRef} position={[0, 2.15, 0]}>
        <mesh position={[0, 0.52, 0]} castShadow>
          <torusGeometry args={[0.36, 0.09, 12, 28]} />
          <meshStandardMaterial {...goldProps} />
        </mesh>
        <mesh position={[0, 0.52, 0]}>
          <octahedronGeometry args={[0.16, 0]} />
          <meshStandardMaterial color={dest.accent} emissive={dest.accent} emissiveIntensity={2.0} />
        </mesh>
        <mesh position={[0, -0.08, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.075, 0.9, 12]} />
          <meshStandardMaterial {...goldProps} />
        </mesh>
        <mesh position={[0.16, -0.32, 0]} castShadow>
          <boxGeometry args={[0.24, 0.12, 0.1]} />
          <meshStandardMaterial {...goldProps} />
        </mesh>
        <mesh position={[0.14, -0.48, 0]} castShadow>
          <boxGeometry args={[0.18, 0.1, 0.1]} />
          <meshStandardMaterial {...goldProps} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Ashis's Photorealistic 2-Story Contemporary Residence & Smart 2-Car Garage at [-34, 0, -171].
 * Features ashlar stone driveway, cedar wood soffits, glass curtain mullions, insulated sectional
 * smart door, EV charger bay interior, and garden landscape lighting.
 */
export function HomeGarage3D({ collectedKeys = [], garageOpenProgressRef, nearHomeGarage }) {
  const doorRef = useRef(null);
  const parkRingRef = useRef(null);
  const garageUnlocked = collectedKeys.length >= WORLD_DESTINATIONS.length;

  const mats = useMemo(() => {
    const glass = createFacadeGlassTexture("#0f2744", true);
    const stucco = createConcreteStuccoTexture("#eae7e0", 3);
    const slate = createConcreteStuccoTexture("#2d3643", 3);
    const wood = createArchitecturalWoodTexture(3, 2);
    const paver = createPlazaPaverTexture();
    const garageDoor = createGarageDoorSlatTexture();
    return { glass, stucco, slate, wood, paver, garageDoor };
  }, []);

  const statusBannerTex = useMemo(() => {
    const title = garageUnlocked
      ? "DRIVE INSIDE TO PARK!"
      : `COLLECT KEYS: ${collectedKeys.length} / ${WORLD_DESTINATIONS.length}`;
    const badge = garageUnlocked ? "GARAGE UNLOCKED" : "HOME GARAGE LOCKED";
    const accent = garageUnlocked ? "#10b981" : "#f59e0b";
    return createBannerSignTexture(badge, title, accent);
  }, [garageUnlocked, collectedKeys.length]);

  const homeSignTex = useMemo(
    () => createBannerSignTexture("PRIVATE RESIDENCE", "ASHIS'S SMART HOME", "#38bdf8"),
    []
  );

  useEffect(() => {
    return () => {
      mats.glass.dispose();
      mats.stucco.dispose();
      mats.slate.dispose();
      mats.wood.dispose();
      mats.paver.dispose();
      mats.garageDoor.dispose();
    };
  }, [mats]);

  useEffect(() => () => statusBannerTex.dispose(), [statusBannerTex]);
  useEffect(() => () => homeSignTex.dispose(), [homeSignTex]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const shouldOpen = garageUnlocked && nearHomeGarage;
    const targetOpen = shouldOpen ? 1 : 0;
    const cur = garageOpenProgressRef?.current ?? 0;
    const next = THREE.MathUtils.lerp(cur, targetOpen, 1 - Math.exp(-3.6 * dt));
    if (garageOpenProgressRef) garageOpenProgressRef.current = next;

    if (doorRef.current) {
      doorRef.current.position.y = THREE.MathUtils.lerp(1.9, 4.75, next);
      doorRef.current.scale.y = Math.max(0.08, 1 - next * 0.85);
    }

    if (parkRingRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 3.2) * 0.04;
      parkRingRef.current.scale.set(s, s, 1);
    }
  });

  const gx = HOME_GARAGE.garageParkPos[0];

  return (
    <group>
      {/* Floating Collectible Golden Keys at Every Unvisited Destination */}
      {WORLD_DESTINATIONS.filter((d) => !collectedKeys.includes(d.id)).map((dest) => (
        <GoldenSectionKey key={dest.id} dest={dest} />
      ))}

      {/* Interlocking Ashlar Stone Driveway Apron + Concrete Borders */}
      <mesh position={[gx, 0.044, -153]} receiveShadow>
        <boxGeometry args={[11.2, 0.045, 24]} />
        <meshStandardMaterial map={mats.paver} roughness={0.74} />
      </mesh>
      {[-5.75, 5.75].map((cx) => (
        <mesh key={cx} position={[gx + cx, 0.09, -153]} receiveShadow>
          <boxGeometry args={[0.32, 0.12, 24]} />
          <meshStandardMaterial map={mats.stucco} color="#9ca3af" roughness={0.85} />
        </mesh>
      ))}

      {/* Driveway Pre-Check Ring & Illuminated Inner Garage Parking Bay */}
      <mesh position={[gx, 0.072, HOME_GARAGE.drivewayPos[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.8, 3.4, 36]} />
        <meshBasicMaterial
          color={garageUnlocked ? "#10b981" : "#f59e0b"}
          transparent
          opacity={0.78}
        />
      </mesh>
      <mesh
        ref={parkRingRef}
        position={[gx, 0.075, HOME_GARAGE.garageParkPos[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[2.3, 2.95, 36]} />
        <meshBasicMaterial
          color={garageUnlocked ? "#34d399" : "#ef4444"}
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* ==================== 2-STORY CONTEMPORARY ARCHITECTURAL VILLA (LEFT WING) ==================== */}
      <group position={[-46.5, 0, -169.5]}>
        {/* Limestone Base Plinth & Wood Deck Porch + Front Entry Steps */}
        <mesh position={[0, 0.35, 0]} receiveShadow castShadow>
          <boxGeometry args={[14.8, 0.7, 13.6]} />
          <meshStandardMaterial map={mats.slate} roughness={0.78} />
        </mesh>
        <mesh position={[0.4, 0.73, 5.6]} receiveShadow>
          <boxGeometry args={[11.2, 0.08, 3.2]} />
          <meshStandardMaterial map={mats.wood} roughness={0.72} />
        </mesh>
        {[0, 1].map((st) => (
          <mesh key={st} position={[1.2, 0.42 - st * 0.22, 7.35 + st * 0.45]} receiveShadow>
            <boxGeometry args={[4.4, 0.22, 0.5]} />
            <meshStandardMaterial map={mats.stucco} color="#d6d3d1" roughness={0.8} />
          </mesh>
        ))}

        {/* Ground Floor Architectural Volume: Stucco + Cedar Accent Cladding + Mullion Glass */}
        <mesh position={[0, 3.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[12.6, 5.0, 10.6]} />
          <meshStandardMaterial map={mats.stucco} roughness={0.62} />
        </mesh>
        <mesh position={[-3.6, 3.15, 5.33]} castShadow>
          <boxGeometry args={[4.2, 4.9, 0.12]} />
          <meshStandardMaterial map={mats.wood} roughness={0.68} />
        </mesh>
        <mesh position={[2.2, 3.15, 5.34]}>
          <planeGeometry args={[6.8, 4.2]} />
          <meshPhysicalMaterial
            map={mats.glass}
            roughness={0.12}
            metalness={0.35}
            clearcoat={0.85}
          />
        </mesh>
        {/* Dark Anodized Window Mullion Frames */}
        {[-1.2, 0.5, 2.2, 3.9, 5.6].map((mx) => (
          <mesh key={mx} position={[mx, 3.15, 5.38]}>
            <boxGeometry args={[0.1, 4.3, 0.08]} />
            <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.25} />
          </mesh>
        ))}

        {/* First-Floor Roof Slab & Cedar Timber Soffit Overhang */}
        <mesh position={[1.0, 5.75, 0.8]} castShadow receiveShadow>
          <boxGeometry args={[15.0, 0.35, 12.2]} />
          <meshStandardMaterial map={mats.slate} roughness={0.5} />
        </mesh>
        <mesh position={[1.0, 5.56, 6.2]}>
          <boxGeometry args={[14.6, 0.06, 1.4]} />
          <meshStandardMaterial map={mats.wood} roughness={0.7} />
        </mesh>

        {/* Upper Master Suite Cantilevered Wing + Tempered Glass Terrace Railings */}
        <mesh position={[1.2, 7.25, 0.0]} castShadow receiveShadow>
          <boxGeometry args={[13.6, 2.8, 9.2]} />
          <meshStandardMaterial map={mats.stucco} color="#f5f5f4" roughness={0.52} />
        </mesh>
        <mesh position={[1.2, 7.25, 4.64]}>
          <planeGeometry args={[11.4, 2.3]} />
          <meshPhysicalMaterial map={mats.glass} roughness={0.1} metalness={0.38} clearcoat={0.9} />
        </mesh>
        {/* Terrace Glass Balcony Guardrail */}
        <mesh position={[1.0, 6.4, 6.65]}>
          <boxGeometry args={[14.4, 0.9, 0.06]} />
          <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.35} roughness={0.05} metalness={0.2} />
        </mesh>
        <mesh position={[1.0, 6.87, 6.65]}>
          <boxGeometry args={[14.5, 0.07, 0.09]} />
          <meshStandardMaterial color="#27272a" metalness={0.85} roughness={0.2} />
        </mesh>

        {/* Overhanging Architectural Roof Eaves & Warm Soffit Downlight Bar */}
        <mesh position={[1.2, 8.8, 0.4]} castShadow>
          <boxGeometry args={[14.8, 0.34, 10.6]} />
          <meshStandardMaterial map={mats.slate} roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[1.2, 8.62, 5.1]}>
          <boxGeometry args={[14.2, 0.06, 1.1]} />
          <meshStandardMaterial map={mats.wood} roughness={0.68} />
        </mesh>
        <mesh position={[1.2, 8.62, 5.62]}>
          <boxGeometry args={[13.6, 0.08, 0.1]} />
          <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={1.25} />
        </mesh>

        {/* Landscaped Stone Shrub Planters + Residence Name Plaque */}
        {[-5.2, 5.6].map((px) => (
          <group key={px} position={[px, 0.9, 6.2]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[2.6, 0.5, 1.3]} />
              <meshStandardMaterial map={mats.stucco} color="#d6d3d1" roughness={0.85} />
            </mesh>
            {[-0.65, 0, 0.65].map((sx, idx) => (
              <mesh key={idx} position={[sx, 0.45, 0]} castShadow>
                <dodecahedronGeometry args={[0.42, 1]} />
                <meshStandardMaterial color={idx === 1 ? "#2b6b33" : "#1f5429"} roughness={0.88} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Entrance Residence Monument Sign */}
        <mesh position={[-5.2, 2.35, 6.8]} castShadow>
          <boxGeometry args={[3.4, 1.15, 0.18]} />
          <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh position={[-5.2, 2.35, 6.91]}>
          <planeGeometry args={[3.2, 0.98]} />
          <meshBasicMaterial map={homeSignTex} />
        </mesh>
      </group>

      {/* ==================== SMART UNLOCKABLE 2-CAR GARAGE ==================== */}
      <group position={[gx, 0, -163.5]}>
        {/* Polished Epoxy speckled Interior Floor Deck + Wheel Stop Chocks */}
        <mesh position={[0, 0.052, -0.5]} receiveShadow>
          <boxGeometry args={[10.4, 0.06, 9.6]} />
          <meshStandardMaterial map={mats.slate} roughness={0.32} metalness={0.28} />
        </mesh>
        {[-0.85, 0.85].map((wx) => (
          <mesh key={wx} position={[wx, 0.14, -2.1]} castShadow>
            <boxGeometry args={[0.45, 0.12, 0.24]} />
            <meshStandardMaterial color="#eab308" roughness={0.55} />
          </mesh>
        ))}

        {/* Solid Stucco & Stone Brushed Pillars + Architectural Wall Sconce Lanterns */}
        {[-5.4, 5.4].map((px) => (
          <group key={px} position={[px, 0, 0]}>
            <mesh position={[0, 2.25, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.45, 4.5, 9.6]} />
              <meshStandardMaterial map={mats.stucco} color="#d6d3d1" roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.6, 0.9, 9.8]} />
              <meshStandardMaterial map={mats.slate} roughness={0.72} />
            </mesh>
            {/* Front Column Wall Sconce */}
            <mesh position={[0, 2.55, 4.92]} castShadow>
              <boxGeometry args={[0.26, 0.46, 0.22]} />
              <meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.25} />
            </mesh>
            <mesh position={[0, 2.52, 5.04]}>
              <boxGeometry args={[0.18, 0.34, 0.04]} />
              <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.65} />
            </mesh>
          </group>
        ))}

        {/* Back Garage Wall + Interior EV Charger Cabinet & Workbench */}
        <mesh position={[0, 2.25, -5.2]} castShadow receiveShadow>
          <boxGeometry args={[12.2, 4.5, 1.4]} />
          <meshStandardMaterial map={mats.slate} roughness={0.65} />
        </mesh>
        <mesh position={[-3.2, 1.05, -4.15]} castShadow>
          <boxGeometry args={[2.6, 0.95, 0.72]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[3.3, 1.75, -4.38]} castShadow>
          <boxGeometry args={[0.68, 1.1, 0.25]} />
          <meshStandardMaterial color="#0284c7" emissive="#0ea5e9" emissiveIntensity={0.9} metalness={0.5} />
        </mesh>
        {/* Warm Interior Overhead LED ceiling strips */}
        {[-2.4, 2.4].map((lx) => (
          <mesh key={lx} position={[lx, 4.24, -0.4]}>
            <boxGeometry args={[0.22, 0.06, 6.2]} />
            <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={1.8} />
          </mesh>
        ))}

        {/* Cedar Lintel Fascia + Overhanging Dark Standing-Seam Garage Canopy */}
        <mesh position={[0, 4.35, 4.55]} castShadow>
          <boxGeometry args={[11.2, 0.48, 0.55]} />
          <meshStandardMaterial map={mats.wood} roughness={0.68} />
        </mesh>
        <mesh position={[0, 4.78, 0.1]} castShadow receiveShadow>
          <boxGeometry args={[12.8, 0.45, 10.6]} />
          <meshStandardMaterial map={mats.slate} roughness={0.38} metalness={0.42} />
        </mesh>
        <mesh position={[0, 5.15, 0]} castShadow>
          <boxGeometry args={[12.0, 0.35, 9.6]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.3} />
        </mesh>

        {/* Glowing Interior Parking Backboard */}
        <mesh position={[0, 2.35, -4.44]}>
          <planeGeometry args={[5.4, 1.9]} />
          <meshStandardMaterial
            color="#052e16"
            emissive={garageUnlocked ? "#10b981" : "#f59e0b"}
            emissiveIntensity={0.6}
          />
        </mesh>

        {/* Animated Insulated Sectional Smart Garage Door with Frosted Transom Glass */}
        <mesh ref={doorRef} position={[0, 1.9, 4.4]} castShadow>
          <boxGeometry args={[9.4, 3.8, 0.24]} />
          <meshStandardMaterial
            map={mats.garageDoor}
            metalness={0.55}
            roughness={0.34}
          />
        </mesh>

        {/* Dynamic Status Signboard Mounted Above Garage Lintel */}
        <mesh position={[0, 5.8, 4.88]}>
          <boxGeometry args={[7.6, 2.24, 0.16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, 5.8, 4.98]}>
          <planeGeometry args={[7.35, 2.02]} />
          <meshBasicMaterial map={statusBannerTex} />
        </mesh>
        {/* Smart Access LED Bar */}
        <mesh position={[0, 4.62, 5.45]}>
          <boxGeometry args={[10.2, 0.12, 0.12]} />
          <meshStandardMaterial
            color={garageUnlocked ? "#10b981" : "#f59e0b"}
            emissive={garageUnlocked ? "#10b981" : "#f59e0b"}
            emissiveIntensity={2.0}
          />
        </mesh>
      </group>
    </group>
  );
}
