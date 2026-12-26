import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HOME_GARAGE, WORLD_DESTINATIONS } from "../../../constants/drivingWorldData";
import { createFoliageCanopyTexture } from "../realisticAssets";
import {
  createBannerSignTexture,
  createFacadeGlassTexture,
  createGarageDoorSlatTexture,
  createPlazaPaverPbrMaps,
  createStuccoPbrMaps,
  createWoodPbrMaps,
} from "./drivingTextures";
import { applySeasonalShader } from "./seasonalMaterial";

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
          <meshStandardMaterial color={dest.accent} emissive={dest.accent} emissiveIntensity={1.9} />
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
 * Upgraded with bump-mapped PBR materials, rooftop solar array, timber pergola terrace,
 * driveway garden bollards, interior garage rails, painted bay lines & seasonal snow shaders.
 */
export function HomeGarage3D({ collectedKeys = [], garageOpenProgressRef }) {
  const doorRef = useRef(null);
  const parkRingRef = useRef(null);
  const garageUnlocked = collectedKeys.length >= WORLD_DESTINATIONS.length;

  const assets = useMemo(() => {
    const glass = createFacadeGlassTexture("#132a47", true);
    const stucco = createStuccoPbrMaps("#e8e4dc", 3);
    const slate = createStuccoPbrMaps("#2f3844", 3);
    const wood = createWoodPbrMaps(3, 2);
    const paver = createPlazaPaverPbrMaps(5);
    const garageDoor = createGarageDoorSlatTexture();

    const stuccoMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: stucco.map,
        bumpMap: stucco.bumpMap,
        bumpScale: 0.03,
        roughness: 0.65,
      }),
      { kind: "architecture", snowStrength: 0.95, wetStrength: 0.55 }
    );
    const stuccoWhiteMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: stucco.map,
        bumpMap: stucco.bumpMap,
        bumpScale: 0.025,
        color: "#f4f3ef",
        roughness: 0.58,
      }),
      { kind: "architecture", snowStrength: 0.98, wetStrength: 0.55 }
    );
    const slateMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: slate.map,
        bumpMap: slate.bumpMap,
        bumpScale: 0.035,
        roughness: 0.52,
        metalness: 0.25,
      }),
      { kind: "roof", snowStrength: 1.0, wetStrength: 0.72 }
    );
    const woodMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: wood.map,
        bumpMap: wood.bumpMap,
        bumpScale: 0.04,
        roughness: 0.72,
      }),
      { kind: "architecture", snowStrength: 0.85, wetStrength: 0.7 }
    );
    const paverMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: paver.map,
        bumpMap: paver.bumpMap,
        bumpScale: 0.035,
        roughness: 0.75,
      }),
      { kind: "architecture", snowStrength: 0.88, wetStrength: 0.72 }
    );
    const hedgeTex = createFoliageCanopyTexture("#1c4d27", "#2e7a36", "#64b247", { opaque: true });
    const hedgeMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({ map: hedgeTex, roughness: 0.88 }),
      { kind: "foliage", snowStrength: 0.92, wetStrength: 0.6 }
    );
    const solarMat = applySeasonalShader(
      new THREE.MeshPhysicalMaterial({
        color: "#0b1930",
        metalness: 0.82,
        roughness: 0.14,
        clearcoat: 1,
      }),
      { kind: "roof", snowStrength: 0.55, wetStrength: 0.75 }
    );

    return {
      glass,
      stucco,
      slate,
      wood,
      paver,
      garageDoor,
      hedgeTex,
      stuccoMat,
      stuccoWhiteMat,
      slateMat,
      woodMat,
      paverMat,
      hedgeMat,
      solarMat,
    };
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
    () => createBannerSignTexture("RESIDENCE · AKM-01", "ASHIS'S SMART HOME", "#38bdf8"),
    []
  );

  useEffect(() => {
    return () => {
      assets.glass.dispose();
      assets.stucco.map.dispose();
      assets.stucco.bumpMap.dispose();
      assets.slate.map.dispose();
      assets.slate.bumpMap.dispose();
      assets.wood.map.dispose();
      assets.wood.bumpMap.dispose();
      assets.paver.map.dispose();
      assets.paver.bumpMap.dispose();
      assets.garageDoor.dispose();
      assets.hedgeTex.dispose();
      assets.stuccoMat.dispose();
      assets.stuccoWhiteMat.dispose();
      assets.slateMat.dispose();
      assets.woodMat.dispose();
      assets.paverMat.dispose();
      assets.hedgeMat.dispose();
      assets.solarMat.dispose();
    };
  }, [assets]);

  useEffect(() => () => statusBannerTex.dispose(), [statusBannerTex]);
  useEffect(() => () => homeSignTex.dispose(), [homeSignTex]);

  useFrame((state) => {
    const openAmt = THREE.MathUtils.clamp(garageOpenProgressRef?.current ?? 0, 0, 1);

    if (doorRef.current) {
      // Slide sectional garage door smoothly upward into ceiling pocket without squishing slats/windows
      doorRef.current.position.y = THREE.MathUtils.lerp(1.9, 5.25, openAmt);
      doorRef.current.visible = openAmt < 0.96;
    }

    if (parkRingRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 3.2) * 0.035;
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

      {/* Interlocking Ashlar Stone Driveway Apron, Rolled Curbs & Garden Bollard Lights (stops cleanly at North Blvd edge!) */}
      <mesh position={[gx, 0.022, -153.5]} material={assets.paverMat} receiveShadow>
        <boxGeometry args={[11.2, 0.042, 16.5]} />
      </mesh>
      {[-5.75, 5.75].map((cx) => (
        <group key={cx}>
          <mesh position={[gx + cx, 0.08, -154.0]} material={assets.stuccoMat} receiveShadow>
            <boxGeometry args={[0.32, 0.1, 15.2]} />
          </mesh>
          {[-148.5, -153, -157.5].map((bz) => (
            <group key={bz} position={[gx + cx * 1.07, 0, bz]}>
              <mesh position={[0, 0.42, 0]} castShadow>
                <cylinderGeometry args={[0.075, 0.09, 0.84, 10]} />
                <meshStandardMaterial color="#1f2937" metalness={0.82} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.72, 0]}>
                <cylinderGeometry args={[0.068, 0.068, 0.16, 10]} />
                <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.65} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Subtle Driveway Pre-Check Ring & Illuminated Inner Garage Parking Bay */}
      <mesh position={[gx, 0.068, HOME_GARAGE.drivewayPos[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.8, 3.3, 42]} />
        <meshBasicMaterial
          color={garageUnlocked ? "#10b981" : "#f59e0b"}
          transparent
          opacity={0.72}
        />
      </mesh>
      <mesh
        ref={parkRingRef}
        position={[gx, 0.092, HOME_GARAGE.garageParkPos[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[2.3, 2.85, 42]} />
        <meshBasicMaterial
          color={garageUnlocked ? "#34d399" : "#ef4444"}
          transparent
          opacity={0.86}
        />
      </mesh>

      {/* ==================== 2-STORY CONTEMPORARY ARCHITECTURAL VILLA ==================== */}
      <group position={[-47.2, 0, -169.5]}>
        {/* Limestone Base Plinth & Teak Wood Porch Deck + Front Entry Steps */}
        <mesh position={[0, 0.35, 0]} material={assets.slateMat} receiveShadow castShadow>
          <boxGeometry args={[14.8, 0.7, 13.6]} />
        </mesh>
        <mesh position={[0.4, 0.73, 5.6]} material={assets.woodMat} receiveShadow>
          <boxGeometry args={[11.2, 0.08, 3.2]} />
        </mesh>
        {[0, 1].map((st) => (
          <mesh
            key={st}
            position={[1.2, 0.42 - st * 0.22, 7.35 + st * 0.45]}
            material={assets.stuccoMat}
            receiveShadow
          >
            <boxGeometry args={[4.4, 0.22, 0.5]} />
          </mesh>
        ))}

        {/* Outdoor Lounge Chairs & Cedar Timber Entry Pergola */}
        {[-2.2, -0.7].map((lx) => (
          <group key={lx} position={[lx, 0.78, 5.5]}>
            <mesh position={[0, 0.22, 0]} castShadow>
              <boxGeometry args={[0.72, 0.42, 0.72]} />
              <meshStandardMaterial color="#e7e5e4" roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.5, -0.28]} castShadow>
              <boxGeometry args={[0.72, 0.42, 0.14]} />
              <meshStandardMaterial color="#d6d3d1" roughness={0.78} />
            </mesh>
          </group>
        ))}
        {[-3.4, -0.2, 3.0].map((px) => (
          <mesh key={px} position={[px, 2.3, 6.7]} material={assets.woodMat} castShadow>
            <boxGeometry args={[0.16, 3.1, 0.16]} />
          </mesh>
        ))}
        {[0, 1, 2, 3, 4].map((rx) => (
          <mesh key={rx} position={[-0.2, 3.9, 5.4 + rx * 0.42]} material={assets.woodMat} castShadow>
            <boxGeometry args={[6.8, 0.14, 0.1]} />
          </mesh>
        ))}

        {/* Ground Floor Volume: Stucco + Cedar Feature Wall + Deep Recessed Curtain Glazing */}
        <mesh position={[0, 3.15, 0]} material={assets.stuccoMat} castShadow receiveShadow>
          <boxGeometry args={[12.6, 5.0, 10.6]} />
        </mesh>
        <mesh position={[-3.6, 3.15, 5.33]} material={assets.woodMat} castShadow>
          <boxGeometry args={[4.2, 4.9, 0.12]} />
        </mesh>
        <mesh position={[2.2, 3.15, 5.34]}>
          <planeGeometry args={[6.8, 4.2]} />
          <meshPhysicalMaterial
            map={assets.glass}
            roughness={0.1}
            metalness={0.38}
            clearcoat={0.9}
          />
        </mesh>
        {[-1.2, 0.5, 2.2, 3.9, 5.6].map((mx) => (
          <mesh key={mx} position={[mx, 3.15, 5.39]}>
            <boxGeometry args={[0.1, 4.3, 0.1]} />
            <meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.22} />
          </mesh>
        ))}

        {/* First-Floor Roof Slab & Cedar Timber Soffit Overhang */}
        <mesh position={[1.0, 5.75, 0.8]} material={assets.slateMat} castShadow receiveShadow>
          <boxGeometry args={[15.0, 0.35, 12.2]} />
        </mesh>
        <mesh position={[1.0, 5.56, 6.2]} material={assets.woodMat}>
          <boxGeometry args={[14.6, 0.06, 1.4]} />
        </mesh>

        {/* Upper Master Suite Cantilevered Wing + Tempered Glass Terrace Railings */}
        <mesh position={[1.2, 7.25, 0.0]} material={assets.stuccoWhiteMat} castShadow receiveShadow>
          <boxGeometry args={[13.6, 2.8, 9.2]} />
        </mesh>
        <mesh position={[1.2, 7.25, 4.64]}>
          <planeGeometry args={[11.4, 2.3]} />
          <meshPhysicalMaterial map={assets.glass} roughness={0.08} metalness={0.4} clearcoat={0.92} />
        </mesh>
        {[-4.4, -1.6, 1.2, 4.0, 6.8].map((mx) => (
          <mesh key={mx} position={[mx, 7.25, 4.68]}>
            <boxGeometry args={[0.09, 2.36, 0.09]} />
            <meshStandardMaterial color="#18181b" metalness={0.84} roughness={0.22} />
          </mesh>
        ))}
        <mesh position={[1.0, 6.4, 6.65]}>
          <boxGeometry args={[14.4, 0.9, 0.06]} />
          <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.34} roughness={0.05} metalness={0.2} />
        </mesh>
        <mesh position={[1.0, 6.87, 6.65]}>
          <boxGeometry args={[14.5, 0.07, 0.09]} />
          <meshStandardMaterial color="#27272a" metalness={0.85} roughness={0.2} />
        </mesh>

        {/* Overhanging Architectural Roof Eaves, Warm Soffit Downlight Bar & Solar Panel Array */}
        <mesh position={[1.2, 8.8, 0.4]} material={assets.slateMat} castShadow>
          <boxGeometry args={[14.8, 0.34, 10.6]} />
        </mesh>
        <mesh position={[1.2, 8.62, 5.1]} material={assets.woodMat}>
          <boxGeometry args={[14.2, 0.06, 1.1]} />
        </mesh>
        <mesh position={[1.2, 8.62, 5.62]}>
          <boxGeometry args={[13.6, 0.07, 0.09]} />
          <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={1.2} />
        </mesh>
        {/* Rooftop Solar PV Panel Array */}
        {[-3.2, -0.4, 2.4, 5.2].map((sx) => (
          <mesh
            key={sx}
            position={[sx, 9.22, -0.8]}
            rotation={[0.28, 0, 0]}
            material={assets.solarMat}
            castShadow
          >
            <boxGeometry args={[2.35, 0.06, 3.6]} />
          </mesh>
        ))}

        {/* Landscaped Stone Shrub Planters + Multi-Lobe Foliage + Residence Sign */}
        {[-5.2, 5.6].map((px) => (
          <group key={px} position={[px, 0.9, 6.2]}>
            <mesh material={assets.stuccoMat} castShadow receiveShadow>
              <boxGeometry args={[2.6, 0.5, 1.3]} />
            </mesh>
            {[-0.65, 0, 0.65].map((sx, idx) => (
              <mesh key={idx} position={[sx, 0.45, 0]} material={assets.hedgeMat} castShadow>
                <dodecahedronGeometry args={[0.42, 1]} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[-5.2, 2.35, 6.8]} castShadow>
          <boxGeometry args={[3.4, 1.15, 0.18]} />
          <meshStandardMaterial color="#0f172a" metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[-5.2, 2.35, 6.91]}>
          <planeGeometry args={[3.2, 0.98]} />
          <meshBasicMaterial map={homeSignTex} />
        </mesh>
      </group>

      {/* ==================== SMART UNLOCKABLE 2-CAR GARAGE ==================== */}
      <group position={[gx, 0, -163.5]}>
        <mesh position={[0, 0.052, -0.5]} material={assets.slateMat} receiveShadow>
          <boxGeometry args={[10.4, 0.06, 9.6]} />
        </mesh>
        {/* Painted Epoxy Bay Lines & Wheel Stop Chocks */}
        {[-2.2, 2.2].map((bx) => (
          <mesh key={bx} position={[bx, 0.088, -0.6]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.1, 6.8]} />
            <meshBasicMaterial color="#e2e8f0" transparent opacity={0.55} />
          </mesh>
        ))}
        {[-0.85, 0.85].map((wx) => (
          <mesh key={wx} position={[wx, 0.14, -2.1]} castShadow>
            <boxGeometry args={[0.45, 0.12, 0.24]} />
            <meshStandardMaterial color="#eab308" roughness={0.55} />
          </mesh>
        ))}

        {/* Stucco & Stone Pillars + Architectural Wall Sconce Lanterns */}
        {[-5.4, 5.4].map((px) => (
          <group key={px} position={[px, 0, 0]}>
            <mesh position={[0, 2.25, 0]} material={assets.stuccoMat} castShadow receiveShadow>
              <boxGeometry args={[1.45, 4.5, 9.6]} />
            </mesh>
            <mesh position={[0, 0.45, 0]} material={assets.slateMat} castShadow receiveShadow>
              <boxGeometry args={[1.6, 0.9, 9.8]} />
            </mesh>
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

        {/* Back Garage Wall, EV Charger Cabinet, Workbench & Overhead Steel Tracks */}
        <mesh position={[0, 2.25, -5.2]} material={assets.slateMat} castShadow receiveShadow>
          <boxGeometry args={[12.2, 4.5, 1.4]} />
        </mesh>
        <mesh position={[-3.2, 1.05, -4.15]} castShadow>
          <boxGeometry args={[2.6, 0.95, 0.72]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[3.3, 1.75, -4.38]} castShadow>
          <boxGeometry args={[0.68, 1.1, 0.25]} />
          <meshStandardMaterial color="#0284c7" emissive="#0ea5e9" emissiveIntensity={0.85} metalness={0.5} />
        </mesh>
        {[-4.4, 4.4].map((rx) => (
          <mesh key={rx} position={[rx, 4.02, 0.6]}>
            <boxGeometry args={[0.08, 0.08, 7.2]} />
            <meshStandardMaterial color="#64748b" metalness={0.88} roughness={0.28} />
          </mesh>
        ))}
        {[-2.4, 2.4].map((lx) => (
          <mesh key={lx} position={[lx, 4.24, -0.4]}>
            <boxGeometry args={[0.22, 0.06, 6.2]} />
            <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={1.8} />
          </mesh>
        ))}

        {/* Cedar Lintel Fascia + Overhanging Dark Standing-Seam Garage Canopy */}
        <mesh position={[0, 4.35, 4.55]} material={assets.woodMat} castShadow>
          <boxGeometry args={[11.2, 0.44, 0.55]} />
        </mesh>
        <mesh position={[0, 4.86, 0.1]} material={assets.slateMat} castShadow receiveShadow>
          <boxGeometry args={[12.8, 0.42, 10.6]} />
        </mesh>
        <mesh position={[0, 5.22, 0]} material={assets.slateMat} castShadow>
          <boxGeometry args={[12.0, 0.32, 9.6]} />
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

        {/* Animated Insulated Sectional Smart Garage Door */}
        <mesh ref={doorRef} position={[0, 1.9, 4.4]} castShadow>
          <boxGeometry args={[9.4, 3.8, 0.24]} />
          <meshStandardMaterial map={assets.garageDoor} metalness={0.55} roughness={0.34} />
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
